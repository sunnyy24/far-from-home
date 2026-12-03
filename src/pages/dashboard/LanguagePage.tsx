import { useEffect, useMemo, useState } from 'react'
import { Bookmark, Check, Copy, Languages, MessageSquareText, Search } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent } from '@/components/common/Card'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { PracticeModeCard } from '@/components/language/PracticeModeCard'
import { TranslationAssistantCard } from '@/components/language/TranslationAssistantCard'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { useAuth } from '@/hooks/useAuth'
import { PHASE2_LANGUAGES } from '@/lib/essentialsSeed'
import { PHRASE_CATEGORIES } from '@/lib/phase3Seed'
import { languageService } from '@/services/languageService'
import type {
  LanguageConversation,
  LanguagePhrase,
  LanguagePreferences,
  PhraseCategory,
  PracticeProgress,
  SupportedContentLanguage,
} from '@/types'
import { cn } from '@/utils/cn'

export function LanguagePage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<
    'phrases' | 'conversations' | 'translate' | 'practice'
  >('phrases')

  const [prefs, setPrefs] = useState<LanguagePreferences>({
    nativeLanguage: 'English',
    learningLanguage: 'Hindi',
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | PhraseCategory>('all')
  const [languageFilter, setLanguageFilter] = useState<'all' | SupportedContentLanguage>('all')
  const [savedOnly, setSavedOnly] = useState(false)

  const [phrases, setPhrases] = useState<LanguagePhrase[]>([])
  const [conversations, setConversations] = useState<LanguageConversation[]>([])
  const [savedPhraseIds, setSavedPhraseIds] = useState<string[]>([])
  const [practiceProgress, setPracticeProgress] = useState<PracticeProgress>({
    attempted: 0,
    correct: 0,
    completedPhraseIds: [],
  })
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [prefMessage, setPrefMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function load() {
      if (!user) return
      setIsLoading(true)
      setError(null)
      try {
        const [loadedPhrases, loadedConvs, loadedSaved] = await Promise.all([
          languageService.getPhrases(),
          languageService.getConversations(),
          languageService.getSavedPhraseIds(user.id),
        ])
        if (!active) return
        setPhrases(loadedPhrases)
        setConversations(loadedConvs)
        setSavedPhraseIds(loadedSaved)
        setPrefs(languageService.getLanguagePreferences(user.id))
        setPracticeProgress(languageService.getPracticeProgress(user.id))
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load Language tools.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [user])

  const handleSavePrefs = (next: LanguagePreferences) => {
    if (!user) return
    setPrefs(languageService.saveLanguagePreferences(user.id, next))
    setPrefMessage(
      `Preferences updated: Native ${next.nativeLanguage} · Learning ${next.learningLanguage}.`,
    )
  }

  const handleToggleSavePhrase = async (phraseId: string) => {
    if (!user) return
    try {
      const next = await languageService.toggleSavedPhrase(user.id, phraseId)
      setSavedPhraseIds(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save phrase.')
    }
  }

  const handleCopyPhrase = async (phrase: LanguagePhrase) => {
    await navigator.clipboard?.writeText(phrase.translatedText)
    setCopiedId(phrase.id)
    setTimeout(() => setCopiedId((prev) => (prev === phrase.id ? null : prev)), 1500)
  }

  const savedSet = useMemo(() => new Set(savedPhraseIds), [savedPhraseIds])

  const filteredPhrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return phrases.filter((p) => {
      const matchesCat = categoryFilter === 'all' || p.category === categoryFilter
      const matchesLang = languageFilter === 'all' || p.targetLanguage === languageFilter
      const matchesSaved = !savedOnly || savedSet.has(p.id)
      const matchesQuery =
        !q ||
        p.originalText.toLowerCase().includes(q) ||
        p.translatedText.toLowerCase().includes(q) ||
        (p.pronunciation ?? '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      return matchesCat && matchesLang && matchesSaved && matchesQuery
    })
  }, [phrases, categoryFilter, languageFilter, savedOnly, savedSet, searchQuery])

  const practicePool = useMemo(() => {
    const preferred = phrases.filter((p) => p.targetLanguage === prefs.learningLanguage)
    return preferred.length >= 2 ? preferred : phrases
  }, [phrases, prefs.learningLanguage])

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header + Language Preferences */}
        <section className="rounded-3xl bg-[#202B38] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Badge variant="sand">
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                Language &amp; Communication
              </Badge>
              <h1 className="font-serif text-3xl font-semibold text-white">
                Speak with confidence on campus &amp; around town
              </h1>
              <p className="max-w-2xl text-sm text-white/80">
                Reviewed everyday phrases, realistic student dialogues, quick practice quizzes, and
                a translation assistant across English, Hindi, French, and German.
              </p>
            </div>

            <div className="grid gap-3 rounded-2xl bg-white/10 p-4 sm:grid-cols-2 lg:w-96">
              <div>
                <label
                  htmlFor="native-lang-select"
                  className="block text-[11px] font-medium uppercase tracking-wider text-white/75"
                >
                  Native Language
                </label>
                <select
                  id="native-lang-select"
                  value={prefs.nativeLanguage}
                  onChange={(e) =>
                    handleSavePrefs({
                      ...prefs,
                      nativeLanguage: e.target.value as SupportedContentLanguage,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-xl bg-white px-3 text-xs font-medium text-[#202B38]"
                >
                  {PHASE2_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="learning-lang-select"
                  className="block text-[11px] font-medium uppercase tracking-wider text-white/75"
                >
                  Learning Language
                </label>
                <select
                  id="learning-lang-select"
                  value={prefs.learningLanguage}
                  onChange={(e) =>
                    handleSavePrefs({
                      ...prefs,
                      learningLanguage: e.target.value as SupportedContentLanguage,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-xl bg-white px-3 text-xs font-medium text-[#202B38]"
                >
                  {PHASE2_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        {prefMessage && <Alert variant="success">{prefMessage}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#202B38]/10 bg-white p-1.5">
          {[
            { id: 'phrases' as const, label: `Phrase Library (${phrases.length})` },
            { id: 'conversations' as const, label: `Everyday Conversations (${conversations.length})` },
            { id: 'translate' as const, label: 'Translation Assistant' },
            { id: 'practice' as const, label: 'Practice Mode' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
                activeTab === tab.id
                  ? 'bg-[#202B38] text-white'
                  : 'text-[#202B38]/75 hover:bg-[#F7F5F0]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <LoadingState label="Loading language library..." />
        ) : activeTab === 'phrases' ? (
          <div className="space-y-5">
            <div className="space-y-3 rounded-2xl border border-[#202B38]/10 bg-white p-4">
              <div className="grid gap-3 md:grid-cols-4">
                <div className="relative md:col-span-2">
                  <label htmlFor="phrase-search" className="sr-only">
                    Search phrases
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
                    aria-hidden="true"
                  />
                  <input
                    id="phrase-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search library, spicy, hostel, bus, namaste..."
                    className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38] focus:border-[#202B38] focus:outline-none"
                  />
                </div>

                <Select
                  aria-label="Filter phrases by language"
                  value={languageFilter}
                  onChange={(e) =>
                    setLanguageFilter(e.target.value as 'all' | SupportedContentLanguage)
                  }
                  options={[
                    { value: 'all', label: 'All Languages' },
                    ...PHASE2_LANGUAGES.map((l) => ({ value: l, label: l })),
                  ]}
                />

                <Select
                  aria-label="Filter phrases by category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'all' | PhraseCategory)
                  }
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...PHRASE_CATEGORIES.map((c) => ({ value: c, label: c })),
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#202B38]/65">
                  Showing {filteredPhrases.length} reviewed phrases · Saved ({savedPhraseIds.length})
                </p>
                <button
                  type="button"
                  onClick={() => setSavedOnly((prev) => !prev)}
                  aria-pressed={savedOnly}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer',
                    savedOnly
                      ? 'border-[#202B38] bg-[#D7B995]/40 text-[#202B38]'
                      : 'border-[#202B38]/15 bg-white text-[#202B38]/75',
                  )}
                >
                  {savedOnly ? 'Showing Saved Phrases' : 'Saved Phrases Only'}
                </button>
              </div>
            </div>

            {filteredPhrases.length === 0 ? (
              <EmptyState
                icon={<Languages className="h-5 w-5" />}
                title="No phrases match your filters"
                description="Try clearing your search or switching category/language filters."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('')
                      setCategoryFilter('all')
                      setLanguageFilter('all')
                      setSavedOnly(false)
                    }}
                  >
                    Reset filters
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredPhrases.map((phrase) => {
                  const isSaved = savedSet.has(phrase.id)
                  const isCopied = copiedId === phrase.id
                  return (
                    <Card key={phrase.id}>
                      <CardContent className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="sand">{phrase.targetLanguage}</Badge>
                            <Badge variant="ivory">{phrase.category}</Badge>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyPhrase(phrase)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#202B38]/15 bg-white px-2.5 py-1 text-xs font-medium text-[#202B38] hover:bg-[#F7F5F0] cursor-pointer"
                              aria-label={`Copy translation: ${phrase.originalText}`}
                            >
                              {isCopied ? (
                                <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              )}
                              {isCopied ? 'Copied' : 'Copy'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSavePhrase(phrase.id)}
                              aria-pressed={isSaved}
                              aria-label={
                                isSaved
                                  ? `Remove saved phrase: ${phrase.originalText}`
                                  : `Save phrase: ${phrase.originalText}`
                              }
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer',
                                isSaved
                                  ? 'border-[#202B38] bg-[#202B38] text-white'
                                  : 'border-[#202B38]/15 bg-white text-[#202B38] hover:bg-[#F7F5F0]',
                              )}
                            >
                              <Bookmark
                                className={cn('h-3 w-3', isSaved && 'fill-current')}
                                aria-hidden="true"
                              />
                              {isSaved ? 'Saved' : 'Save'}
                            </button>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-[#202B38]/60">
                            {phrase.sourceLanguage}
                          </p>
                          <p className="text-sm font-medium text-[#202B38]">{phrase.originalText}</p>
                        </div>

                        <div className="rounded-xl bg-[#F7F5F0]/80 p-3">
                          <p className="text-xs font-medium text-[#202B38]/60">
                            {phrase.targetLanguage}
                          </p>
                          <p className="mt-0.5 text-base font-semibold text-[#202B38]">
                            {phrase.translatedText}
                          </p>
                          {phrase.pronunciation && (
                            <p className="mt-1 text-xs italic text-[#202B38]/70">
                              Pronunciation: {phrase.pronunciation}
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'conversations' ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {conversations.map((conv) => (
              <Card key={conv.id}>
                <CardContent className="space-y-4 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#202B38]">
                      <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                      {conv.title}
                    </h3>
                    <Badge variant="sand">
                      {conv.sourceLanguage} → {conv.targetLanguage}
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    {conv.lines.map((line, index) => (
                      <div
                        key={`${conv.id}-${index}`}
                        className="rounded-2xl border border-[#202B38]/8 bg-[#F7F5F0]/60 p-3.5 text-sm"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
                          {line.speaker}
                        </p>
                        <p className="mt-1 font-medium text-[#202B38]">{line.originalText}</p>
                        <p className="mt-1 font-semibold text-[#202B38]">{line.translatedText}</p>
                        {line.pronunciation && (
                          <p className="mt-0.5 text-xs italic text-[#202B38]/70">
                            {line.pronunciation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : activeTab === 'translate' ? (
          <TranslationAssistantCard
            defaultSourceLanguage={prefs.nativeLanguage}
            defaultTargetLanguage={prefs.learningLanguage}
          />
        ) : (
          <PracticeModeCard
            phrases={practicePool}
            progress={practiceProgress}
            onRecordAttempt={(phraseId, isCorrect) => {
              if (!user) return
              setPracticeProgress(
                languageService.recordPracticeAttempt(user.id, phraseId, isCorrect),
              )
            }}
            onResetProgress={() => {
              if (!user) return
              setPracticeProgress(languageService.resetPracticeProgress(user.id))
            }}
          />
        )}
      </div>
    </DashboardShell>
  )
}

