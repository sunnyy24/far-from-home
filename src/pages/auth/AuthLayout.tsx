import type { ReactNode } from 'react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { PreviewModeBanner } from '@/components/common/PreviewModeBanner'
import { APP_TAGLINE } from '@/lib/constants'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#202B38]">
      <PreviewModeBanner />

      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Editorial Panel */}
        <div className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:rounded-3xl lg:bg-[#202B38] lg:p-8 lg:text-white lg:min-h-[620px]">
          <div className="space-y-6">
            <Logo to="/" showTagline inverted />
            <div className="space-y-3 pt-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D7B995]">
                {APP_TAGLINE}
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-snug text-white">
                A new country. A new beginning. Never alone.
              </h2>
              <p className="text-sm leading-relaxed text-white/75">
                Personalized arrival checklists, local essentials, cultural clarity, and safe
                student connections tailored to your campus.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-white/10">
              <img
                src="/images/campus-welcome.jpg"
                alt="International student warmly welcomed on campus"
                className="h-44 w-full object-cover"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-white/70">
              <ShieldCheck className="h-4 w-4 text-[#A7B8A0]" aria-hidden="true" />
              <span>Protected routes &amp; privacy-first student accounts</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="mx-auto w-full max-w-md lg:col-span-7">
          <div className="mb-6 flex items-center justify-between">
            <div className="lg:hidden">
              <Logo to="/" />
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#202B38]/70 hover:text-[#202B38]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to home
            </Link>
          </div>

          <div className="rounded-3xl border border-[#202B38]/10 bg-white p-6 shadow-[0_14px_40px_-16px_rgba(32,43,56,0.12)] sm:p-8">
            <div className="mb-6 space-y-1.5">
              <h1 className="font-serif text-2xl font-semibold text-[#202B38] sm:text-3xl">
                {title}
              </h1>
              <p className="text-sm text-[#202B38]/70">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

