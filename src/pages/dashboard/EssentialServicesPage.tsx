import { useEffect, useMemo, useState } from 'react'
import { BriefcaseMedical, Search, ShieldAlert } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { GuideCard } from '@/components/services/GuideCard'
import { GuideDetailModal } from '@/components/services/GuideDetailModal'
import { useAuth } from '@/hooks/useAuth'
import { GUIDE_CATEGORY_LABELS } from '@/lib/essentialsLabels'
import { PHASE2_LANGUAGES } from '@/lib/essentialsSeed'
import { essentialsService } from '@/services/essentialsService'
import type { GuideCategory, ResourceGuide, SavedBookmark } from '@/types'
import { cn } from '@/utils/cn'

const SERVICE_CATEGORIES: Array<{ value: 'all' | GuideCategory; label: string }> = [
  { value: 'all', label: 'All Services' },
  { value: 'banking', label: GUIDE_CATEGORY_LABELS.banking },
  { value: 'sim_cards', label: GUIDE_CATEGORY_LABELS.sim_cards },
  { value: 'transportation', label: GUIDE_CATEGORY_LABELS.transportation },
  { value: 'accommodation', label: GUIDE_CATEGORY_LABELS.accommodation },
  { value: 'documentation', label: GUIDE_CATEGORY_LABELS.documentation },
  { value: 'healthcare', label: GUIDE_CATEGORY_LABELS.healthcare },
  { value: 'local_services', label: GUIDE_CATEGORY_LABELS.local_services },
  { value: 'emergency_contacts', label: GUIDE_CATEGORY_LABELS.emergency_contacts },
]

export function EssentialServicesPage() {
  const { user, profile, countries } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [countryFilter, setCountryFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | GuideCategory>('all')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [savedOnly, setSavedOnly] = useState(false)

  const [guides, setGuides] = useState<ResourceGuide[]>([])
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([])
  const [selectedGuide, setSelectedGuide] = useState<ResourceGuide | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyBookmarkId, setBusyBookmarkId] = useState<string | null>(null)

  const destinationCountry = countries.find((c) => c.id === profile?.destinationCountryId)

  useEffect(() => {
    let active = true

    async function load() {
      if (!user) return
      setIsLoading(true)
      setError(null)
      try {
        const [loadedGuides, loadedBookmarks] = await Promise.all([
          essentialsService.getGuides('essential_services'),
          essentialsService.getBookmarks(user.id),
        ])
        if (!active) return
        setGuides(loadedGuides)
        setBookmarks(loadedBookmarks)
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load Essential Services directory.',
          )
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [user])

  const getCountryName = (countryId: string | null) =>
    countries.find((c) => c.id === countryId)?.name ?? 'Global'

  const bookmarkedGuideIds = useMemo(
    () =>
      new Set(
        bookmarks.filter((b) => b.itemType === 'guide').map((b) => b.itemId),
      ),
    [bookmarks],
  )

  const isBookmarked = (guideId: string) => bookmarkedGuideIds.has(guideId)

  const handleToggleBookmark = async (guideId: string) => {
    if (!user) return
    setBusyBookmarkId(guideId)
    try {
      const res = await essentialsService.toggleBookmark(user.id, 'guide', guideId)
      setBookmarks(res.bookmarks)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update bookmark.')
    } finally {
      setBusyBookmarkId(null)
    }
  }

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return guides.filter((guide) => {
      const matchesCountry = countryFilter === 'all' || guide.countryId === countryFilter
      const matchesCat = categoryFilter === 'all' || guide.category === categoryFilter
      const matchesLang = languageFilter === 'all' || guide.language === languageFilter
      const matchesSaved = !savedOnly || bookmarkedGuideIds.has(guide.id)
      const matchesQuery =
        !q ||
        guide.title.toLowerCase().includes(q) ||
        guide.description.toLowerCase().includes(q) ||
        guide.steps.some((step) => step.toLowerCase().includes(q))

      return matchesCountry && matchesCat && matchesLang && matchesSaved && matchesQuery
    })
  }, [
    guides,
    countryFilter,
    categoryFilter,
    languageFilter,
    savedOnly,
    bookmarkedGuideIds,
    searchQuery,
  ])

  const resetFilters = () => {
    setSearchQuery('')
    setCountryFilter('all')
    setCategoryFilter('all')
    setLanguageFilter('all')
    setSavedOnly(false)
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <section className="rounded-3xl bg-[#202B38] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Badge variant="sand">
                <BriefcaseMedical className="h-3.5 w-3.5" aria-hidden="true" />
                Essential Services
              </Badge>
              <h1 className="font-serif text-3xl font-semibold text-white">
                Step-by-step banking, SIM, housing, healthcare &amp; emergency guides
              </h1>
              <p className="max-w-2xl text-sm text-white/80">
                Practical survival guides covering India, Nigeria, the United Kingdom, Canada, and
                Germany in English, Hindi, French, and German.
              </p>
            </div>

            {destinationCountry && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setCountryFilter(
                    countryFilter === destinationCountry.id ? 'all' : destinationCountry.id,
                  )
                }
              >
                {countryFilter === destinationCountry.id
                  ? 'Showing All Countries'
                  : `Focus on ${destinationCountry.name}`}
              </Button>
            )}
          </div>
        </section>

        <Alert variant="info">
          <span className="inline-flex items-center gap-1.5 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            Demo guidance disclaimer: Banking rules, visa/FRRO portals, and local emergency numbers
            must always be verified against official government websites and your university
            international office.
          </span>
        </Alert>

        {error && <Alert variant="error">{error}</Alert>}

        {/* Filter Controls */}
        <div className="space-y-4 rounded-2xl border border-[#202B38]/10 bg-white p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <label htmlFor="services-search" className="sr-only">
                Search essential services
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
                aria-hidden="true"
              />
              <input
                id="services-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search UPI, Airtel SIM, FRRO, NHS, Sperrkonto, 112..."
                className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38] placeholder:text-[#202B38]/45 focus:border-[#202B38] focus:outline-none"
              />
            </div>

            <Select
              aria-label="Filter services by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Countries' },
                ...countries
                  .filter((c) => ['IN', 'NG', 'GB', 'CA', 'DE'].includes(c.code))
                  .map((c) => ({ value: c.id, label: c.name })),
              ]}
            />

            <Select
              aria-label="Filter services by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Languages' },
                ...PHASE2_LANGUAGES.map((lang) => ({ value: lang, label: lang })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {SERVICE_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value)}
                  aria-pressed={categoryFilter === cat.value}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    categoryFilter === cat.value
                      ? 'border-[#202B38] bg-[#202B38] text-white'
                      : 'border-[#202B38]/15 bg-[#F7F5F0]/70 text-[#202B38] hover:bg-[#F7F5F0]',
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              aria-pressed={savedOnly}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer',
                savedOnly
                  ? 'border-[#202B38] bg-[#D7B995]/40 text-[#202B38]'
                  : 'border-[#202B38]/15 bg-white text-[#202B38]/75',
              )}
            >
              {savedOnly ? 'Showing Saved Only' : 'Saved Only'}
            </button>
          </div>
        </div>

        {/* Guides Grid */}
        {isLoading ? (
          <LoadingState label="Loading essential service guides..." />
        ) : filteredGuides.length === 0 ? (
          <EmptyState
            icon={<BriefcaseMedical className="h-5 w-5" />}
            title="No essential service guides found"
            description="Try clearing your search or selecting All Countries and All Services."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredGuides.map((guide) => (
              <GuideCard
                key={guide.id}
                guide={guide}
                countryName={getCountryName(guide.countryId)}
                isBookmarked={isBookmarked(guide.id)}
                isTogglingBookmark={busyBookmarkId === guide.id}
                onToggleBookmark={() => handleToggleBookmark(guide.id)}
                onSelect={() => setSelectedGuide(guide)}
              />
            ))}
          </div>
        )}
      </div>

      <GuideDetailModal
        guide={selectedGuide}
        countryName={selectedGuide ? getCountryName(selectedGuide.countryId) : ''}
        isBookmarked={selectedGuide ? isBookmarked(selectedGuide.id) : false}
        isTogglingBookmark={selectedGuide ? busyBookmarkId === selectedGuide.id : false}
        onToggleBookmark={() => selectedGuide && handleToggleBookmark(selectedGuide.id)}
        onClose={() => setSelectedGuide(null)}
      />
    </DashboardShell>
  )
}
