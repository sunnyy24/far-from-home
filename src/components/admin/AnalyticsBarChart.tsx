import { BarChart3 } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { EmptyState } from '@/components/common/LoadingState'

interface AnalyticsBarChartProps {
  title: string
  description: string
  data: Array<{ label: string; count: number }>
  isDemoData: boolean
  barColor?: string
}

export function AnalyticsBarChart({
  title,
  description,
  data,
  isDemoData,
  barColor = 'bg-[#202B38]',
}: AnalyticsBarChartProps) {
  const max = data.reduce((acc, item) => Math.max(acc, item.count), 0)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">{title}</CardTitle>
          {isDemoData && <Badge variant="ivory">DEMO DATA</Badge>}
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No data yet"
            description="Metrics will appear once activity is recorded."
          />
        ) : (
          <div className="space-y-3">
            {data.map((item) => {
              const widthPct = max > 0 ? Math.max(6, Math.round((item.count / max) * 100)) : 0
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-[#202B38]">
                    <span className="truncate pr-2">{item.label}</span>
                    <span className="shrink-0 font-semibold">{item.count}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#F7F5F0]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

