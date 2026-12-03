import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Flag, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Button } from '@/components/common/Button'
import { Textarea } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import type { ReportTargetType } from '@/types'
import { contentReportSchema, type ContentReportFormValues } from '@/utils/validation'

interface ReportModalProps {
  target: { type: ReportTargetType; id: string; label: string } | null
  onSubmitReport: (values: ContentReportFormValues) => Promise<void>
  onClose: () => void
}

export function ReportModal({ target, onSubmitReport, onClose }: ReportModalProps) {
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContentReportFormValues>({
    resolver: zodResolver(contentReportSchema),
    defaultValues: { reason: '', details: '' },
  })

  if (!target) return null

  const submit = async (values: ContentReportFormValues) => {
    setError(null)
    try {
      await onSubmitReport(values)
      reset()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B38]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#202B38]/12 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-rose-700" aria-hidden="true" />
            <h2 id="report-modal-title" className="font-serif text-xl font-semibold text-[#202B38]">
              Report {target.type}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="rounded-full p-1.5 text-[#202B38]/65 hover:bg-[#F7F5F0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-[#202B38]/70">
          Reporting: <strong>{target.label}</strong>. Your identity as the reporter is strictly
          confidential and never shown to the reported user.
        </p>

        <form onSubmit={handleSubmit(submit)} className="mt-4 space-y-4" noValidate>
          {error && <Alert variant="error">{error}</Alert>}

          <Select
            label="Reason"
            placeholder="Select a safety reason"
            options={[
              { value: 'Spam or solicitation', label: 'Spam or commercial solicitation' },
              { value: 'Harassment or disrespect', label: 'Harassment or disrespectful behavior' },
              { value: 'Misleading information', label: 'Misleading or unsafe information' },
              { value: 'Impersonation', label: 'Suspected impersonation' },
              { value: 'Other', label: 'Other safety concern' },
            ]}
            error={errors.reason?.message}
            {...register('reason')}
          />

          <Textarea
            label="Additional details (optional)"
            placeholder="Share context for our moderation review..."
            error={errors.details?.message}
            {...register('details')}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm" isLoading={isSubmitting}>
              Submit Confidential Report
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

