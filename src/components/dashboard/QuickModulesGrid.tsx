import {
  ArrowRight,
  BriefcaseMedical,
  Compass,
  Languages,
  LifeBuoy,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/common/Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'

const modules = [
  {
    id: 'welcome-hub',
    title: 'Welcome Hub',
    description:
      'Before-arrival, first-day, first-week, accommodation & transit checklists + campus guides.',
    cta: 'Open Welcome Hub',
    to: '/welcome-hub',
    icon: Compass,
    tone: 'bg-[#A7B8A0]/25 text-[#202B38]',
  },
  {
    id: 'food-culture',
    title: 'Food & Culture',
    description: 'Halal, vegetarian, vegan discovery, food photos, and local customs.',
    cta: 'Open Food & Culture',
    to: '/food-culture',
    icon: UtensilsCrossed,
    tone: 'bg-[#D7B995]/30 text-[#202B38]',
  },
  {
    id: 'essential-services',
    title: 'Essential Services',
    description: 'Banking, SIM cards, accommodation, transit, healthcare & emergencies.',
    cta: 'Open Essential Services',
    to: '/essential-services',
    icon: BriefcaseMedical,
    tone: 'bg-[#202B38]/8 text-[#202B38]',
  },
  {
    id: 'community-connect',
    title: 'Community Connect',
    description: 'Buddy matching, peer discovery, campus groups, events, and safety tools.',
    cta: 'Open Community Connect',
    to: '/community',
    icon: Users,
    tone: 'bg-[#A7B8A0]/25 text-[#202B38]',
  },
  {
    id: 'language',
    title: 'Language & Communication',
    description: 'Searchable campus & daily phrases, dialogues, practice mode, and translation.',
    cta: 'Open Language Tools',
    to: '/language',
    icon: Languages,
    tone: 'bg-[#D7B995]/30 text-[#202B38]',
  },
  {
    id: 'help-support',
    title: 'Help & Support',
    description: 'Searchable FAQs, private support tickets, and destination emergency resources.',
    cta: 'Open Help & Support',
    to: '/support',
    icon: LifeBuoy,
    tone: 'bg-[#202B38]/8 text-[#202B38]',
  },
]

export function QuickModulesGrid() {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Quick Module Access</CardTitle>
            <CardDescription>
              Access every companion module from arrival checklists to campus community &amp; support.
            </CardDescription>
          </div>
          <Badge variant="sage">All 6 Modules Active</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((mod) => {
            const Icon = mod.icon
            return (
              <Link
                key={mod.id}
                to={mod.to}
                className="group flex flex-col items-start justify-between rounded-2xl border border-[#202B38]/12 bg-[#F7F5F0]/65 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#202B38]/35 hover:bg-white hover:shadow-sm"
              >
                <div>
                  <div
                    className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${mod.tone}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="font-serif text-base font-semibold text-[#202B38]">{mod.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#202B38]/70">
                    {mod.description}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#202B38] px-3 py-1 text-[11px] font-medium text-white">
                  {mod.cta}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
