import { CheckCircle2, Circle, ClipboardCheck } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { EmptyState } from '@/components/common/LoadingState'
import type { ArrivalChecklistItem, ChecklistCategory } from '@/types'
import { cn } from '@/utils/cn'

const categoryLabels: Record<ChecklistCategory, string> = {
  before_arrival: 'Before Arrival',
  first_day: 'First Day',
  first_week: 'First Week',
  documentation: 'Documentation',
  accommodation: 'Accommodation',
  transportation: 'Transportation',
}

interface ArrivalChecklistCardProps {
  items: ArrivalChecklistItem[]
  destinationName: string
  togglingId: string | null
  onToggle: (item: ArrivalChecklistItem) => void
}

export function ArrivalChecklistCard({
  items,
  destinationName,
  togglingId,
  onToggle,
}: ArrivalChecklistCardProps) {
  const completedCount = items.filter((item) => item.isCompleted).length
  const totalCount = items.length
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle>Arrival Checklist</CardTitle>
            <Badge variant="sage">
              {completedCount}/{totalCount} done
            </Badge>
          </div>
          <CardDescription>
            Essential arrival milestones tailored for {destinationName || 'your destination'}.
          </CardDescription>
        </div>

        <div className="w-full sm:w-44">
          <div className="mb-1 flex justify-between text-xs font-medium text-[#202B38]/75">
            <span>Progress</span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#F7F5F0]">
            <div
              className="h-full rounded-full bg-[#202B38] transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-5 w-5" />}
            title="No checklist items yet"
            description="Complete onboarding with your destination country to generate personalized arrival tasks."
          />
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => {
              const isBusy = togglingId === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggle(item)}
                    aria-pressed={item.isCompleted}
                    className={cn(
                      'flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer disabled:opacity-60',
                      item.isCompleted
                        ? 'border-[#A7B8A0]/50 bg-[#A7B8A0]/15'
                        : 'border-[#202B38]/10 bg-[#F7F5F0]/50 hover:border-[#202B38]/25 hover:bg-white',
                    )}
                  >
                    <span className="flex items-start gap-3">
                      {item.isCompleted ? (
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="mt-0.5 h-5 w-5 shrink-0 text-[#202B38]/40"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={cn(
                          'text-sm font-medium leading-snug',
                          item.isCompleted
                            ? 'text-[#202B38]/65 line-through'
                            : 'text-[#202B38]',
                        )}
                      >
                        {item.title}
                      </span>
                    </span>

                    <Badge variant="ivory" className="shrink-0 text-[11px]">
                      {categoryLabels[item.category]}
                    </Badge>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

