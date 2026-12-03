import { useState } from 'react'
import {
  ArrowRight,
  BriefcaseMedical,
  Building2,
  CheckCircle2,
  ChevronDown,
  Compass,
  HeartHandshake,
  Languages,
  LifeBuoy,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent } from '@/components/common/Card'
import { PreviewModeBanner } from '@/components/common/PreviewModeBanner'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { useAuth } from '@/hooks/useAuth'
import {
  APP_TAGLINE,
  LANDING_FAQS,
  SAMPLE_COMMUNITY_SUGGESTIONS,
  SAMPLE_TESTIMONIALS,
} from '@/lib/constants'
import { cn } from '@/utils/cn'

const challenges = [
  'Language barriers in daily life',
  'Food & dietary restrictions (Halal, Vegan, Veg)',
  'Cultural adjustment & unspoken etiquette',
  'Opening student bank accounts & local SIM cards',
  'Navigating accommodation & local transport',
  'University & immigration documentation',
  'Difficulty making friends on a new campus',
  'Social isolation & homesickness',
  'Lack of reliable, verified local information',
  'Difficulty finding the right student support',
]

const featureCards = [
  {
    title: 'Welcome Hub',
    description:
      'Before-arrival, first-day, and first-week checklists tailored to your destination country and campus.',
    icon: Compass,
    accent: 'bg-[#A7B8A0]/25',
  },
  {
    title: 'Food & Culture',
    description:
      'Discover meals matching Halal, vegetarian, or vegan diets alongside practical local cultural etiquette.',
    icon: UtensilsCrossed,
    accent: 'bg-[#D7B995]/30',
  },
  {
    title: 'Essential Services',
    description:
      'Step-by-step guidance for student banking, SIM cards, accommodation, transit, healthcare, and documentation.',
    icon: BriefcaseMedical,
    accent: 'bg-[#202B38]/8',
  },
  {
    title: 'Community Connect',
    description:
      'Find international peers, match with arrival buddies, join student circles, and explore campus events.',
    icon: Users,
    accent: 'bg-[#A7B8A0]/25',
  },
  {
    title: 'Language & Communication',
    description:
      'Searchable campus, shopping, transport, and emergency phrasebooks with clear pronunciation guides.',
    icon: Languages,
    accent: 'bg-[#D7B995]/30',
  },
  {
    title: 'Help & Support',
    description:
      'Searchable answers, structured support tickets, feedback channels, and location-specific emergency resources.',
    icon: LifeBuoy,
    accent: 'bg-[#202B38]/8',
  },
]

const steps = [
  {
    number: '01',
    title: 'Create your student profile',
    description:
      'Register in minutes and share your home country, destination country, university, course, language, and dietary needs.',
  },
  {
    number: '02',
    title: 'Receive a tailored dashboard',
    description:
      'Get an arrival checklist and campus readiness view personalized to your exact journey — like Nigeria to Lovely Professional University in India.',
  },
  {
    number: '03',
    title: 'Navigate daily essentials',
    description:
      'Keep checklists, local essentials, food guidance, and cultural context organized in one calm companion.',
  },
  {
    number: '04',
    title: 'Connect & feel at home',
    description:
      'Control your privacy settings, meet peers who understand the transition, and build lasting friendships worldwide.',
  },
]

export function LandingPage() {
  const { isAuthenticated, profile } = useAuth()
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  const primaryCtaTarget = isAuthenticated
    ? profile?.onboardingCompleted
      ? '/dashboard'
      : '/onboarding'
    : '/register'

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F5F0] text-[#202B38]">
      <PreviewModeBanner />
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="relative overflow-hidden py-14 sm:py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="min-w-0 space-y-7 lg:col-span-6">
              <div className="inline-flex flex-wrap items-center gap-2">
                <Badge variant="sand">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {APP_TAGLINE}
                </Badge>
                <Badge variant="ivory">INT335 – P11 · Global Student Companion</Badge>
              </div>

              <h1 className="font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-[#202B38] sm:text-5xl lg:text-[3.4rem]">
                A new country. A new beginning. Never alone.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#202B38]/80 sm:text-lg">
                Everything international students need to feel confident, connected and at home in a
                new country.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link to={primaryCtaTarget}>
                  <Button size="lg">
                    {isAuthenticated ? 'Open Your Dashboard' : 'Start Your Journey'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="outline" size="lg">
                    See How It Works
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-[#202B38]/10 pt-6 sm:max-w-lg sm:grid-cols-3">
                <div>
                  <p className="font-serif text-2xl font-semibold text-[#202B38]">4+ Regions</p>
                  <p className="text-xs text-[#202B38]/65">India, UK, Canada, Germany &amp; more</p>
                </div>
                <div>
                  <p className="font-serif text-2xl font-semibold text-[#202B38]">6 Pillars</p>
                  <p className="text-xs text-[#202B38]/65">Checklists, Food, Services &amp; Peers</p>
                </div>
                <div>
                  <p className="font-serif text-2xl font-semibold text-[#202B38]">Privacy-First</p>
                  <p className="text-xs text-[#202B38]/65">Granular student profile controls</p>
                </div>
              </div>
            </div>

            <div className="relative min-w-0 lg:col-span-6">
              <div className="relative overflow-hidden rounded-3xl border border-[#202B38]/10 bg-white p-2.5 shadow-[0_24px_60px_-20px_rgba(32,43,56,0.22)]">
                <img
                  src="/images/hero-students.jpg"
                  alt="Diverse international university students walking together on a sunlit campus"
                  className="aspect-[16/11] w-full rounded-2xl object-cover"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F7F5F0] px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#202B38] text-white">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#202B38]">
                        Featured Journey: Nigeria → India
                      </p>
                      <p className="text-[11px] text-[#202B38]/70">
                        Lovely Professional University · Arrival &amp; Campus Companion
                      </p>
                    </div>
                  </div>
                  <Badge variant="sage">Worldwide Support</Badge>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROBLEM STATEMENT */}
        <section id="problem" className="border-y border-[#202B38]/8 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 space-y-4 lg:col-span-5">
                <Badge variant="ivory">The Problem We Solve</Badge>
                <h2 className="font-serif text-3xl font-semibold leading-tight text-[#202B38] sm:text-4xl">
                  Moving abroad for university shouldn&apos;t feel like guesswork.
                </h2>
                <p className="text-sm leading-relaxed text-[#202B38]/75 sm:text-base">
                  Every semester, thousands of international students land in an unfamiliar city
                  juggling scattered advice, unfamiliar languages, dietary uncertainty, and lonely
                  first weeks. Far From Home brings clarity and warmth to every step.
                </p>
              </div>

              <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:col-span-7">
                {challenges.map((challenge) => (
                  <div
                    key={challenge}
                    className="flex items-start gap-3 rounded-2xl border border-[#202B38]/8 bg-[#F7F5F0]/70 p-4"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#202B38]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-[#202B38]/90">{challenge}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PLATFORM INTRODUCTION */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-[#202B38]/10 bg-white p-2.5 shadow-[0_20px_50px_-20px_rgba(32,43,56,0.16)]">
                <img
                  src="/images/campus-welcome.jpg"
                  alt="An arriving international student welcomed by a smiling campus mentor"
                  className="aspect-[16/11] w-full rounded-2xl object-cover"
                />
              </div>
            </div>

            <div className="order-1 min-w-0 space-y-5 lg:order-2 lg:col-span-6">
              <Badge variant="sage">Platform Introduction</Badge>
              <h2 className="font-serif text-3xl font-semibold leading-tight text-[#202B38] sm:text-4xl">
                One trusted digital companion from pre-departure to graduation.
              </h2>
              <p className="text-base leading-relaxed text-[#202B38]/75">
                Designed around real international student transitions, Far From Home adapts to your
                home country, destination country, university, dietary preferences, and spoken
                languages — whether you are arriving in Phagwara, Manchester, Toronto, or Munich.
              </p>
              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#202B38]/8 bg-white p-4">
                  <Building2 className="h-5 w-5 text-[#202B38]" aria-hidden="true" />
                  <p className="mt-2 font-serif text-base font-semibold">University-Aware</p>
                  <p className="mt-1 text-xs text-[#202B38]/70">
                    Tailored arrival reminders and local context aligned with your host campus.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#202B38]/8 bg-white p-4">
                  <ShieldCheck className="h-5 w-5 text-[#202B38]" aria-hidden="true" />
                  <p className="mt-2 font-serif text-base font-semibold">Built With Trust</p>
                  <p className="mt-1 text-xs text-[#202B38]/70">
                    Strict privacy controls keep personal contact details safe and respected.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SIX FEATURE CARDS */}
        <section id="features" className="border-y border-[#202B38]/8 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="sand">Six Core Modules</Badge>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-[#202B38] sm:text-4xl">
                Everything you need in one calm workspace
              </h2>
              <p className="mt-3 text-sm text-[#202B38]/75 sm:text-base">
                Six thoughtfully connected pillars built to guide you through arrival, daily life,
                culture, language, community, and support.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featureCards.map((feature) => {
                const Icon = feature.icon
                return (
                  <Card
                    key={feature.title}
                    className="transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_34px_-14px_rgba(32,43,56,0.16)]"
                  >
                    <CardContent className="p-6">
                      <div
                        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${feature.accent}`}
                      >
                        <Icon className="h-5 w-5 text-[#202B38]" aria-hidden="true" />
                      </div>
                      <h3 className="font-serif text-xl font-semibold text-[#202B38]">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#202B38]/75">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <Badge variant="ivory">How It Works</Badge>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-[#202B38] sm:text-4xl">
                From your first login to feeling settled on campus
              </h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="rounded-2xl border border-[#202B38]/10 bg-white p-6 shadow-xs"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#202B38] font-serif text-sm font-semibold text-[#D7B995]">
                    {step.number}
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-semibold text-[#202B38]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#202B38]/75">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* STUDENT COMMUNITY PREVIEW */}
        <section id="community" className="border-y border-[#202B38]/8 bg-white py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="sage">Community Preview</Badge>
                <Badge variant="ivory">Sample Student Circles</Badge>
              </div>
              <h2 className="font-serif text-3xl font-semibold text-[#202B38] sm:text-4xl">
                Find peers who share your journey, language, and interests
              </h2>
              <p className="text-sm leading-relaxed text-[#202B38]/75 sm:text-base">
                Whether you&apos;re looking for someone from back home, a study group in your major,
                or a weekend cultural meetup, Far From Home helps you build real friendships safely.
              </p>

              <div className="space-y-3 pt-1">
                {SAMPLE_COMMUNITY_SUGGESTIONS.map((circle) => (
                  <div
                    key={circle.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#202B38]/8 bg-[#F7F5F0]/70 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#202B38]">{circle.name}</p>
                      <p className="text-xs text-[#202B38]/70">{circle.matchReason}</p>
                    </div>
                    <Badge variant="ivory" className="shrink-0">
                      {circle.membersLabel}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-[#202B38]/10 bg-[#F7F5F0] p-2.5 shadow-[0_20px_50px_-20px_rgba(32,43,56,0.16)]">
                <img
                  src="/images/community-study.jpg"
                  alt="International students collaborating and smiling together in a sunlit lounge"
                  className="aspect-[16/11] w-full rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS (CLEARLY LABELLED SAMPLE CONTENT) */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <Badge variant="sand">Sample Student Testimonials (Demo Content)</Badge>
                <h2 className="mt-3 font-serif text-3xl font-semibold text-[#202B38] sm:text-4xl">
                  Stories from students finding their footing
                </h2>
              </div>
              <p className="text-xs text-[#202B38]/65">
                Note: Testimonials below are illustrative sample stories for platform demonstration.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between">
                  <CardContent className="flex h-full flex-col justify-between p-6">
                    <p className="text-sm leading-relaxed text-[#202B38]/85">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="mt-6 flex items-center gap-3 border-t border-[#202B38]/8 pt-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#202B38] font-serif text-xs font-semibold text-[#D7B995]">
                        {item.initials}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#202B38]">{item.name}</p>
                        <p className="text-xs text-[#202B38]/65">
                          {item.origin} · {item.university}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-[#202B38]/8 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Badge variant="ivory">Frequently Asked Questions</Badge>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-[#202B38] sm:text-4xl">
                Common questions from arriving students
              </h2>
            </div>

            <div className="mt-10 space-y-3">
              {LANDING_FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx
                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/60"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-[#202B38] cursor-pointer"
                    >
                      <span className="text-sm sm:text-base">{faq.question}</span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-[#202B38]/60 transition-transform duration-200',
                          isOpen && 'rotate-180',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#202B38]/8 bg-white px-5 py-4 text-sm leading-relaxed text-[#202B38]/75">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-[#202B38] p-8 text-white shadow-xl sm:flex-row sm:items-center sm:p-12">
              <div className="max-w-xl space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D7B995]">
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  {APP_TAGLINE}
                </div>
                <h2 className="font-serif text-3xl font-semibold leading-tight text-white">
                  Ready to personalize your international student companion?
                </h2>
                <p className="text-sm text-white/75">
                  Create your account, set your home and destination university, and start checking
                  off your arrival milestones today.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link to={primaryCtaTarget}>
                  <Button variant="secondary" size="lg">
                    {isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
