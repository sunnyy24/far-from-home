import { Globe2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="bg-[#202B38] text-[#F7F5F0]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Logo to="/" showTagline inverted />
            <p className="max-w-md text-sm leading-relaxed text-white/75">
              A digital companion helping international students settle confidently into a new
              country and university — from pre-departure checklists to campus community.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-4 w-4 text-[#D7B995]" aria-hidden="true" />
                India · UK · Canada · Germany · Worldwide
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#A7B8A0]" aria-hidden="true" />
                Privacy-first student network
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#D7B995]">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <a href="#problem" className="hover:text-white transition-colors">
                  Student Challenges
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-white transition-colors">
                  Core Modules
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-white transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#D7B995]">
              Student Access
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Student Login
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-white transition-colors">
                  Reset Password
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition-colors">
                  Student Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} Far From Home. INT335 – Problem Statement P11.</p>
          <p>Phase 1 Foundation · Built for global international student transitions.</p>
        </div>
      </div>
    </footer>
  )
}
