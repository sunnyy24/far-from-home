import { useState } from 'react'
import { ArrowLeftRight, Check, Copy, Languages, Sparkles } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { Textarea } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { PHASE2_LANGUAGES } from '@/lib/essentialsSeed'
import { languageService, type TranslationResult } from '@/services/languageService'
import type { SupportedContentLanguage } from '@/types'

interface TranslationAssistantCardProps {
  defaultSourceLanguage: SupportedContentLanguage
  defaultTargetLanguage: SupportedContentLanguage
}

export function TranslationAssistantCard({
  defaultSourceLanguage,
  defaultTargetLanguage,
}: TranslationAssistantCardProps) {
  const [sourceLanguage, setSourceLanguage] =
    useState<SupportedContentLanguage>(defaultSourceLanguage)
  const [targetLanguage, setTargetLanguage] =
    useState<SupportedContentLanguage>(defaultTargetLanguage)
  const [inputText, setInputText] = useState('')
  const [result, setResult] = useState<TranslationResult | null>(null)
  const [isTranslating, setIsTranslating] = useState(false)
  const [copied, setCopied] = useState(false)

  const isConfigured = languageService.isTranslationProviderConfigured()

  const handleSwap = () => {
    setSourceLanguage(targetLanguage)
    setTargetLanguage(sourceLanguage)
    setResult(null)
  }

  const handleTranslate = async () => {
    setIsTranslating(true)
    setCopied(false)
    try {
      const res = await languageService.translateText({
        text: inputText,
        sourceLanguage,
        targetLanguage,
      })
      setResult(res)
    } finally {
      setIsTranslating(false)
    }
  }

  const handleCopyOutput = async () => {
    if (!result?.translatedText) return
    await navigator.clipboard?.writeText(result.translatedText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const languageOptions = PHASE2_LANGUAGES.map((lang) => ({ value: lang, label: lang }))

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              Translation Assistant
            </CardTitle>
            <CardDescription>
              Translate custom phrases via a secure server-side translation provider.
            </CardDescription>
          </div>
          <Badge variant={isConfigured ? 'sage' : 'sand'}>
            {isConfigured ? 'Server Provider Configured' : 'Provider Not Configured'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!isConfigured && (
          <Alert variant="info" title="Live translation requires a server-side provider">
            No browser API keys are stored here. Configure{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">
              VITE_TRANSLATION_ENDPOINT
            </code>{' '}
            or deploy the Supabase Edge Function{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">
              translate-text
            </code>{' '}
            for live AI translation.
          </Alert>
        )}

        <div className="grid items-end gap-3 sm:grid-cols-11">
          <div className="sm:col-span-5">
            <Select
              label="Source language"
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value as SupportedContentLanguage)}
              options={languageOptions}
            />
          </div>
          <div className="flex justify-center sm:col-span-1">
            <Button
              variant="outline"
              size="icon"
              onClick={handleSwap}
              aria-label="Swap languages"
              title="Swap languages"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="sm:col-span-5">
            <Select
              label="Target language"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value as SupportedContentLanguage)}
              options={languageOptions}
            />
          </div>
        </div>

        <Textarea
          label="Text to translate"
          placeholder="Type a sentence you want to translate..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
        />

        <div className="flex justify-end">
          <Button
            onClick={handleTranslate}
            isLoading={isTranslating}
            disabled={!inputText.trim()}
          >
            <Languages className="h-4 w-4" aria-hidden="true" />
            Translate
          </Button>
        </div>

        {result && result.status === 'ok' && result.translatedText && (
          <div className="rounded-2xl border border-[#A7B8A0]/60 bg-[#A7B8A0]/15 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/65">
                Translation ({targetLanguage})
              </span>
              <Button variant="ghost" size="sm" onClick={handleCopyOutput}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <p className="text-base font-medium text-[#202B38]">{result.translatedText}</p>
          </div>
        )}

        {result && result.status !== 'ok' && result.message && (
          <Alert variant={result.status === 'provider_unavailable' ? 'info' : 'error'}>
            {result.message}
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

