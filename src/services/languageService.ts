import { SEED_CONVERSATIONS, SEED_PHRASES } from '@/lib/phase3Seed'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import type {
  ConversationLine,
  LanguageConversation,
  LanguagePhrase,
  LanguagePreferences,
  PhraseCategory,
  PracticeProgress,
  SupportedContentLanguage,
} from '@/types'

const TRANSLATION_ENDPOINT = import.meta.env.VITE_TRANSLATION_ENDPOINT?.trim() ?? ''

export interface TranslationResult {
  status: 'ok' | 'provider_unavailable' | 'rate_limited' | 'error'
  translatedText?: string
  message?: string
}

interface PhraseRow {
  id: string
  slug: string
  source_language: SupportedContentLanguage
  target_language: SupportedContentLanguage
  category: PhraseCategory
  original_text: string
  translated_text: string
  pronunciation: string | null
  is_demo_content: boolean
}

interface ConversationRow {
  id: string
  slug: string
  title: string
  situation_key: string
  source_language: SupportedContentLanguage
  target_language: SupportedContentLanguage
  lines: ConversationLine[]
  is_demo_content: boolean
}

export const languageService = {
  isTranslationProviderConfigured(): boolean {
    return Boolean(TRANSLATION_ENDPOINT || (isSupabaseConfigured && supabase))
  },

  async getPhrases(): Promise<LanguagePhrase[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('language_phrases')
        .select('*')
        .order('category', { ascending: true })

      if (error) {
        throw new Error(`Failed to load language phrases: ${error.message}`)
      }

      return ((data as PhraseRow[] | null) ?? []).map((row) => ({
        id: row.id,
        slug: row.slug,
        sourceLanguage: row.source_language,
        targetLanguage: row.target_language,
        category: row.category,
        originalText: row.original_text,
        translatedText: row.translated_text,
        pronunciation: row.pronunciation,
        isDemoContent: row.is_demo_content,
      }))
    }

    return SEED_PHRASES
  },

  async getConversations(): Promise<LanguageConversation[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('language_conversations')
        .select('*')
        .order('title', { ascending: true })

      if (error) {
        throw new Error(`Failed to load language conversations: ${error.message}`)
      }

      return ((data as ConversationRow[] | null) ?? []).map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        situationKey: row.situation_key,
        sourceLanguage: row.source_language,
        targetLanguage: row.target_language,
        lines: Array.isArray(row.lines) ? row.lines : [],
        isDemoContent: row.is_demo_content,
      }))
    }

    return SEED_CONVERSATIONS
  },

  async getSavedPhraseIds(userId: string): Promise<string[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('saved_phrases')
        .select('phrase_id')
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
      return (data ?? []).map((r) => r.phrase_id as string)
    }

    return localStore.getSavedPhraseIds(userId)
  },

  async toggleSavedPhrase(userId: string, phraseId: string): Promise<string[]> {
    if (isSupabaseConfigured && supabase) {
      const { data: existing, error: findErr } = await supabase
        .from('saved_phrases')
        .select('id')
        .eq('user_id', userId)
        .eq('phrase_id', phraseId)
        .maybeSingle()

      if (findErr) throw new Error(findErr.message)

      if (existing) {
        const { error } = await supabase
          .from('saved_phrases')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', userId)
        if (error) throw new Error(error.message)
      } else {
        const { error } = await supabase
          .from('saved_phrases')
          .insert({ user_id: userId, phrase_id: phraseId })
        if (error) throw new Error(error.message)
      }
      return this.getSavedPhraseIds(userId)
    }

    const current = localStore.getSavedPhraseIds(userId)
    const next = current.includes(phraseId)
      ? current.filter((id) => id !== phraseId)
      : [phraseId, ...current]
    localStore.saveSavedPhraseIds(userId, next)
    return next
  },

  getLanguagePreferences(userId: string): LanguagePreferences {
    return localStore.getLanguagePreferences(userId)
  },

  saveLanguagePreferences(userId: string, prefs: LanguagePreferences): LanguagePreferences {
    localStore.saveLanguagePreferences(userId, prefs)
    return prefs
  },

  getPracticeProgress(userId: string): PracticeProgress {
    return localStore.getPracticeProgress(userId)
  },

  recordPracticeAttempt(
    userId: string,
    phraseId: string,
    isCorrect: boolean,
  ): PracticeProgress {
    const current = localStore.getPracticeProgress(userId)
    const completed = isCorrect && !current.completedPhraseIds.includes(phraseId)
      ? [...current.completedPhraseIds, phraseId]
      : current.completedPhraseIds

    const next: PracticeProgress = {
      attempted: current.attempted + 1,
      correct: current.correct + (isCorrect ? 1 : 0),
      completedPhraseIds: completed,
    }
    localStore.savePracticeProgress(userId, next)
    return next
  },

  resetPracticeProgress(userId: string): PracticeProgress {
    const reset: PracticeProgress = { attempted: 0, correct: 0, completedPhraseIds: [] }
    localStore.savePracticeProgress(userId, reset)
    return reset
  },

  async translateText(params: {
    text: string
    sourceLanguage: SupportedContentLanguage
    targetLanguage: SupportedContentLanguage
  }): Promise<TranslationResult> {
    const cleanText = params.text.trim()
    if (!cleanText) {
      return { status: 'error', message: 'Please enter text to translate.' }
    }

    if (params.sourceLanguage === params.targetLanguage) {
      return { status: 'ok', translatedText: cleanText }
    }

    // 1. Custom secure server-side endpoint if configured
    if (TRANSLATION_ENDPOINT) {
      try {
        const response = await fetch(TRANSLATION_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        })
        if (response.status === 429) {
          return {
            status: 'rate_limited',
            message: 'Translation usage limit reached. Please wait a moment and try again.',
          }
        }
        if (!response.ok) {
          return {
            status: 'error',
            message: 'The translation service returned an error. Please try again shortly.',
          }
        }
        const json = (await response.json()) as { translatedText?: string }
        if (json.translatedText) {
          return { status: 'ok', translatedText: json.translatedText }
        }
        return { status: 'error', message: 'Unexpected response from translation provider.' }
      } catch {
        return {
          status: 'error',
          message: 'Unable to reach the configured translation endpoint.',
        }
      }
    }

    // 2. Supabase Edge Function if Supabase is configured
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('translate-text', {
          body: params,
        })
        if (error) {
          return {
            status: 'provider_unavailable',
            message:
              'Live AI translation requires a deployed server-side translation Edge Function (`translate-text`). No API keys are stored in the browser.',
          }
        }
        const result = data as { translatedText?: string } | null
        if (result?.translatedText) {
          return { status: 'ok', translatedText: result.translatedText }
        }
      } catch {
        return {
          status: 'provider_unavailable',
          message:
            'Live AI translation provider is not configured on this environment.',
        }
      }
    }

    // Honest unconfigured state — never pretend static dictionary is AI translation
    return {
      status: 'provider_unavailable',
      message:
        'Live translation is unavailable because no server-side translation provider (VITE_TRANSLATION_ENDPOINT or Supabase Edge Function) is configured in this environment. Use the reviewed Everyday Phrase Library and Conversations below while offline or in Local Preview Mode.',
    }
  },
}

