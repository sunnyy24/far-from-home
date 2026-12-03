import { BookOpen, CalendarDays, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/common/Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import {
  SAMPLE_COMMUNITY_SUGGESTIONS,
  SAMPLE_RECOMMENDED_GUIDES,
  SAMPLE_UPCOMING_EVENTS,
} from '@/lib/constants'

export function DashboardInsightsRow({
  destinationName,
  universityName,
}: {
  destinationName: string
  universityName: string
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Recommended Guides */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-4 w-4 text-[#202B38]" aria-hidden="true" />
              Recommended Guides
            </CardTitle>
            <Link to="/essential-services">
              <Badge variant="sage">Explore All</Badge>
            </Link>
          </div>
          <CardDescription>
            Curated starting reads for {destinationName || 'your destination'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {SAMPLE_RECOMMENDED_GUIDES.map((guide) => (
            <div
              key={guide.id}
              className="rounded-xl border border-[#202B38]/8 bg-[#F7F5F0]/50 p-3.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#202B38]/65">
                <span>{guide.category}</span>
                <span>{guide.readTime}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#202B38]">{guide.title}</p>
              <p className="mt-1 text-xs text-[#202B38]/70">{guide.summary}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Upcoming Events */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-4 w-4 text-[#202B38]" aria-hidden="true" />
              Upcoming Events
            </CardTitle>
            <Badge variant="sand">Sample Content</Badge>
          </div>
          <CardDescription>
            Illustrative orientation gatherings near {universityName || 'campus'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {SAMPLE_UPCOMING_EVENTS.map((evt) => (
            <div
              key={evt.id}
              className="rounded-xl border border-[#202B38]/8 bg-[#F7F5F0]/50 p-3.5"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#202B38]/60">
                {evt.dateLabel}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#202B38]">{evt.title}</p>
              <p className="mt-1 text-xs text-[#202B38]/70">
                {evt.location} · {evt.attendeesCount} students interested
              </p>
            </div>
          ))}
          <Link
            to="/community"
            className="inline-block text-xs font-semibold text-[#202B38] underline underline-offset-4"
          >
            Browse &amp; RSVP to events →
          </Link>
        </CardContent>
      </Card>

      {/* Community Suggestions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-4 w-4 text-[#202B38]" aria-hidden="true" />
              Community Suggestions
            </CardTitle>
            <Badge variant="sage">Sample Groups</Badge>
          </div>
          <CardDescription>
            Peer circles matched to your university &amp; interests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {SAMPLE_COMMUNITY_SUGGESTIONS.map((group) => (
            <div
              key={group.id}
              className="rounded-xl border border-[#202B38]/8 bg-[#F7F5F0]/50 p-3.5"
            >
              <p className="text-sm font-semibold text-[#202B38]">{group.name}</p>
              <p className="mt-0.5 text-xs font-medium text-[#202B38]/65">{group.membersLabel}</p>
              <p className="mt-1 text-xs text-[#202B38]/70">{group.matchReason}</p>
            </div>
          ))}
          <Link
            to="/community"
            className="inline-block text-xs font-semibold text-[#202B38] underline underline-offset-4"
          >
            Explore Community Connect →
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

