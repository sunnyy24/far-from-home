import { useEffect, useState } from 'react'
import { EyeOff, Flag, ShieldCheck } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent } from '@/components/common/Card'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { AdminReportItem, ModerationStatus } from '@/types'

export function AdminModerationPage() {
  const { profile } = useAuth()
  const [reports, setReports] = useState<AdminReportItem[]>([])
  const [reasonNotes, setReasonNotes] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const list = await adminService.getModerationQueue(profile)
        if (active) setReports(list)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load moderation queue.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [profile])

  const handleAction = async (
    report: AdminReportItem,
    status: ModerationStatus,
    hideTargetContent = false,
  ) => {
    if (!profile) return
    setError(null)
    setFeedback(null)
    try {
      await adminService.moderateReport({
        actor: profile,
        reportId: report.id,
        status,
        moderationReason:
          reasonNotes[report.id] || `Moderation decision: ${status}`,
        hideTargetContent,
      })
      const updated = await adminService.getModerationQueue(profile)
      setReports(updated)
      setFeedback(
        hideTargetContent
          ? 'Content hidden and report marked Action Taken.'
          : `Report updated to ${status}.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process moderation action.')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
            Community Moderation
          </h1>
          <p className="mt-1 text-sm text-[#202B38]/70">
            Review reported profiles, posts, and comments. Reporter identities remain strictly
            confidential.
          </p>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        {isLoading ? (
          <LoadingState label="Loading moderation queue..." />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Moderation queue is clear"
            description="Submitted reports from Community Connect will appear here for staff review."
          />
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <Card key={report.id}>
                <CardContent className="space-y-4 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="sand">{report.status}</Badge>
                      <Badge variant="ivory">
                        <Flag className="h-3 w-3" aria-hidden="true" />
                        {report.targetType}
                      </Badge>
                      <span className="text-xs text-[#202B38]/60">
                        Submitted{' '}
                        {new Date(report.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#202B38]">
                      Reason: {report.reason}
                    </p>
                    <p className="rounded-xl bg-[#F7F5F0] p-3 text-xs text-[#202B38]/85">
                      Reported item: {report.targetPreview}
                    </p>
                    {report.details && (
                      <p className="text-xs text-[#202B38]/70">Details: {report.details}</p>
                    )}
                  </div>

                  <input
                    type="text"
                    aria-label={`Moderation note for report ${report.id}`}
                    value={reasonNotes[report.id] ?? report.moderationReason}
                    onChange={(e) =>
                      setReasonNotes((prev) => ({ ...prev, [report.id]: e.target.value }))
                    }
                    placeholder="Optional moderation decision note..."
                    className="h-10 w-full rounded-xl border border-[#202B38]/15 px-3 text-xs text-[#202B38]"
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAction(report, 'Under Review', false)}
                    >
                      Mark Under Review
                    </Button>
                    {(report.targetType === 'post' || report.targetType === 'comment') && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleAction(report, 'Action Taken', true)}
                      >
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Hide Content
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAction(report, 'Dismissed', false)}
                    >
                      Dismiss Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}

