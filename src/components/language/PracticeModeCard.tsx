import { useMemo, useState } from 'react'
import { Award, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { EmptyState } from '@/components/common/LoadingState'
import type { LanguagePhrase, PracticeProgress } from '@/types'
import { cn } from '@/utils/cn'

interface PracticeModeCardProps {
  phrases: LanguagePhrase[]
  progress: PracticeProgress
  onRecordAttempt: (phraseId: string, isCorrect: boolean) => void
  onResetProgress: () => void
}

export function PracticeModeCard({
  phrases,
  progress,
  onRecordAttempt,
  onResetProgress,
}: PracticeModeCardProps) {
  const [questionIndex, setQuestionIndex] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)

  const playablePhrases = useMemo(
    () => phrases.filter((p) => p.originalText !== p.translatedText),
    [phrases],
  )

  const currentPhrase =
    playablePhrases.length > 0
      ? playablePhrases[questionIndex % playablePhrases.length]
      : null

  const choices = useMemo(() => {
    if (!currentPhrase) return []
    const distractors = playablePhrases
      .filter((p) => p.id !== currentPhrase.id)
      .slice(0, 3)
      .map((p) => p.translatedText)

    // Deterministic rotation by questionIndex so order varies cleanly across questions
    const allOptions = [currentPhrase.translatedText, ...distractors]
    const shift = questionIndex % allOptions.length
    return [...allOptions.slice(shift), ...allOptions.slice(0, shift)]
  }, [currentPhrase, playablePhrases, questionIndex])

  const handleChoose = (option: string) => {
    if (!currentPhrase || selectedChoice !== null) return
    setSelectedChoice(option)
    onRecordAttempt(currentPhrase.id, option === currentPhrase.translatedText)
  }

  const handleNext = () => {
    setSelectedChoice(null)
    setQuestionIndex((prev) => prev + 1)
  }

  const handleRetrySame = () => {
    setSelectedChoice(null)
  }

  const accuracy =
    progress.attempted > 0 ? Math.round((progress.correct / progress.attempted) * 100) : 0

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" aria-hidden="true" />
            Practice Mode
          </CardTitle>
          <CardDescription>
            Test yourself on everyday phrases and track your recall accuracy.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="sage">
            Score: {progress.correct}/{progress.attempted} ({accuracy}%)
          </Badge>
          {progress.attempted > 0 && (
            <Button variant="ghost" size="sm" onClick={onResetProgress}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {!currentPhrase ? (
          <EmptyState
            icon={<Award className="h-5 w-5" />}
            title="Not enough phrases for quiz mode"
            description="Select a target language with at least two translated phrases to practice."
          />
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/70 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="sand">{currentPhrase.targetLanguage}</Badge>
                <Badge variant="ivory">{currentPhrase.category}</Badge>
              </div>
              <p className="mt-3 text-xs font-medium uppercase tracking-wider text-[#202B38]/55">
                Choose the matching translation for:
              </p>
              <p className="mt-1 font-serif text-xl font-semibold text-[#202B38]">
                &ldquo;{currentPhrase.originalText}&rdquo;
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {choices.map((choice) => {
                const isSelected = selectedChoice === choice
                const isCorrectAnswer = choice === currentPhrase.translatedText
                const showResult = selectedChoice !== null

                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={showResult}
                    onClick={() => handleChoose(choice)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-2xl border p-4 text-left text-sm font-medium transition-all cursor-pointer disabled:cursor-default',
                      !showResult &&
                        'border-[#202B38]/15 bg-white hover:border-[#202B38]/40 hover:bg-[#F7F5F0]/50',
                      showResult &&
                        isCorrectAnswer &&
                        'border-emerald-500 bg-emerald-50 text-emerald-950',
                      showResult &&
                        isSelected &&
                        !isCorrectAnswer &&
                        'border-rose-400 bg-rose-50 text-rose-900',
                      showResult &&
                        !isSelected &&
                        !isCorrectAnswer &&
                        'border-[#202B38]/10 bg-white opacity-60',
                    )}
                  >
                    <span>{choice}</span>
                    {showResult && isCorrectAnswer && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                    )}
                    {showResult && isSelected && !isCorrectAnswer && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                    )}
                  </button>
                )
              })}
            </div>

            {selectedChoice !== null && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F7F5F0] px-4 py-3">
                <div className="text-xs font-medium text-[#202B38]">
                  {selectedChoice === currentPhrase.translatedText ? (
                    <span className="text-emerald-800">
                      Correct!
                      {currentPhrase.pronunciation
                        ? ` Pronunciation: ${currentPhrase.pronunciation}`
                        : ''}
                    </span>
                  ) : (
                    <span className="text-rose-800">
                      Not quite — the correct translation is &ldquo;{currentPhrase.translatedText}&rdquo;.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {selectedChoice !== currentPhrase.translatedText && (
                    <Button variant="outline" size="sm" onClick={handleRetrySame}>
                      Try Again
                    </Button>
                  )}
                  <Button variant="primary" size="sm" onClick={handleNext}>
                    Next Phrase
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

