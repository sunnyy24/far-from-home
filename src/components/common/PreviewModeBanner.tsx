import { Database } from 'lucide-react'
import { isSupabaseConfigured } from '@/lib/supabase'

export function PreviewModeBanner() {
  if (isSupabaseConfigured) return null

  return (
    <div className="border-b border-[#D7B995]/50 bg-[#D7B995]/20 px-4 py-2 text-center text-xs text-[#202B38]">
      <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-1.5 gap-y-1 font-medium leading-relaxed">
        <Database className="h-3.5 w-3.5 shrink-0 text-[#202B38]/80" aria-hidden="true" />
        <span>Local Preview Mode (hashed local storage).</span>
        <span className="hidden sm:inline">
          Add{' '}
          <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">
            VITE_SUPABASE_URL
          </code>{' '}
          &amp;{' '}
          <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          in <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">.env</code>{' '}
          for live Supabase.
        </span>
      </p>
    </div>
  )
}
