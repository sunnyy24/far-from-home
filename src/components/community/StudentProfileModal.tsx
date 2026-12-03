import { Ban, Check, Flag, Globe2, Languages, MapPin, UserPlus, X } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Avatar } from '@/components/common/LoadingState'
import type { DiscoverableStudent } from '@/types'

interface StudentProfileModalProps {
  student: DiscoverableStudent | null
  homeCountryName: string | null
  destinationCountryName: string | null
  universityName: string | null
  sharedInterests: string[]
  connectionState: 'none' | 'pending_outgoing' | 'pending_incoming' | 'connected'
  isBusy?: boolean
  onConnect: () => void
  onCancelRequest: () => void
  onAcceptRequest: () => void
  onReport: () => void
  onBlock: () => void
  onClose: () => void
}

export function StudentProfileModal({
  student,
  homeCountryName,
  destinationCountryName,
  universityName,
  sharedInterests,
  connectionState,
  isBusy = false,
  onConnect,
  onCancelRequest,
  onAcceptRequest,
  onReport,
  onBlock,
  onClose,
}: StudentProfileModalProps) {
  if (!student) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B38]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="peer-profile-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#202B38]/12 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={student.avatarUrl} name={student.fullName} size="lg" />
            <div>
              <h2
                id="peer-profile-title"
                className="font-serif text-2xl font-semibold text-[#202B38]"
              >
                {student.fullName}
              </h2>
              <p className="text-sm text-[#202B38]/75">
                {student.course || 'International Student'}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {destinationCountryName && (
                  <Badge variant="sand">
                    <Globe2 className="h-3 w-3" aria-hidden="true" />
                    {homeCountryName ? `${homeCountryName} → ` : ''}
                    {destinationCountryName}
                  </Badge>
                )}
                {universityName && (
                  <Badge variant="ivory">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {universityName}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close student profile"
            className="rounded-full p-2 text-[#202B38]/70 hover:bg-[#F7F5F0] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-5">
          {student.bio && (
            <div className="rounded-2xl border border-[#202B38]/8 bg-[#F7F5F0]/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/55">
                Introduction
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#202B38]/85">{student.bio}</p>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-[#202B38]/80">
            <Languages className="h-4 w-4 text-[#202B38]/60" aria-hidden="true" />
            <span>
              Preferred language: <strong>{student.preferredLanguage}</strong>
            </span>
          </div>

          {sharedInterests.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
                Shared Interests
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sharedInterests.map((interest) => (
                  <Badge key={interest} variant="sage">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {student.interests.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
                All Interests
              </p>
              <div className="flex flex-wrap gap-1.5">
                {student.interests.map((interest) => (
                  <Badge key={interest} variant="ivory">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-[#202B38]/60">
            Privacy note: Personal email addresses and phone numbers are never shared publicly.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#202B38]/10 pt-5">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onReport}>
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Report
            </Button>
            <Button variant="ghost" size="sm" onClick={onBlock} className="text-rose-700 hover:bg-rose-50">
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              Block user
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {connectionState === 'connected' ? (
              <Badge variant="sage" className="px-4 py-2 text-xs">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Connected
              </Badge>
            ) : connectionState === 'pending_outgoing' ? (
              <Button variant="outline" size="sm" isLoading={isBusy} onClick={onCancelRequest}>
                Cancel Request
              </Button>
            ) : connectionState === 'pending_incoming' ? (
              <Button variant="primary" size="sm" isLoading={isBusy} onClick={onAcceptRequest}>
                Accept Request
              </Button>
            ) : student.allowBuddyRequests ? (
              <Button variant="primary" size="sm" isLoading={isBusy} onClick={onConnect}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Connect
              </Button>
            ) : (
              <Badge variant="ivory">Not accepting buddy requests</Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

