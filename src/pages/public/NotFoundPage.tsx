import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F5F0] px-4 text-center text-[#202B38]">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#202B38] text-[#D7B995]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="font-serif text-4xl font-semibold">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#202B38]/70">
        We couldn&apos;t find the page you were looking for. Let&apos;s bring you back home.
      </p>
      <Link to="/" className="mt-6">
        <Button>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Far From Home
        </Button>
      </Link>
    </div>
  )
}

