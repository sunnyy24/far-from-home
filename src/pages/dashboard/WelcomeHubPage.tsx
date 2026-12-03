import { useEffect, useMemo, useState } from 'react'
import { Bookmark, CheckCircle2, Circle, Compass, Search } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { GuideCard } from '@/components/services/GuideCard'
import { GuideDetailModal } from '@/components/services/GuideDetailModal'
import { useAuth } from '@/hooks/useAuth'
import { PHASE2_LANGUAGES } from '@/lib/essentialsSeed'
import { dashboardService } from '@/services/dashboardService'
import { essentialsService } from '@/services/essentialsService'
import type {
  ArrivalChecklistItem,
  ChecklistCategory,
  CulturalGuide,
  FoodItem,
  ResourceGuide,
  SavedBookmark,
} from '@/types'
import { cn } from '@/utils/cn'

const STAGE_OPTIONS: Array<{ value: 'all' | ChecklistCategory; label: string }> = [
  { value: 'all', label: 'All Stages' },
  { value: 'before_arrival', label: 'Before Arrival' },
  { value: 'first_day', label: 'First Day' },
  { value: 'first_week', label: 'First Week' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'accommodation', label: 'Accommodation' },
  { value: 'transportation', label: 'Transportation' },
]

export function WelcomeHubPage() {
  const { user, profile, countries, universities } = useAuth()
  const [activeTab, setActiveTab] = useState<'checklists' | 'guides' | 'saved'>('checklists')
  const [stageFilter, setStageFilter] = useState<'all' | ChecklistCategory>('all')
  const [countryFilter, setCountryFilter] = useState<string>('all')
  const [languageFilter, setLanguageFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [checklist, setChecklist] = useState<ArrivalChecklistItem[]>([])
  const [guides, setGuides] = useState<ResourceGuide[]>([])
  const [allGuides, setAllGuides] = useState<ResourceGuide[]>([])
  const [foodItems, setFoodItems] = useState<FoodItem[]>([])
  const [culturalGuides, setCulturalGuides] = useState<CulturalGuide[]>([])
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([])
  const [selectedGuide, setSelectedGuide] = useState<ResourceGuide | null>(null)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [togglingChecklistId, setTogglingChecklistId] = useState<string | null>(null)
  const [togglingBookmarkId, setTogglingBookmarkId] = useState<string | null>(null)

  const destinationCountry = countries.find((c) => c.id === profile?.destinationCountryId)
  const university = universities.find((u) => u.id === profile?.universityId)
  const universityName = university?.name || profile?.customUniversityName || 'Your University'

  useEffect(() => {
    let active = true

    async function load() {
      if (!user) return
      setIsLoading(true)
      setError(null)
      try {
        const [starter, loadedGuides, loadedFoods, loadedCulture, loadedBookmarks] =
          await Promise.all([
            dashboardService.ensureStarterData({
              userId: user.id,
              studentName: profile?.fullName || user.fullName || 'Student',
              destinationCode: destinationCountry?.code,
              destinationName: destinationCountry?.name,
              universityName,
            }),
            essentialsService.getGuides(),
            essentialsService.getFoodItems(),
            essentialsService.getCulturalGuides(),
            essentialsService.getBookmarks(user.id),
          ])

        if (!active) return
        setChecklist(starter.checklist)
        setAllGuides(loadedGuides)
        setGuides(loadedGuides.filter((g) => g.module === 'welcome_hub'))
        setFoodItems(loadedFoods)
        setCulturalGuides(loadedCulture)
        setBookmarks(loadedBookmarks)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load Welcome Hub.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [user, profile?.fullName, destinationCountry?.code, destinationCountry?.name, universityName])

  const getCountryName = (countryId: string | null) =>
    countries.find((c) => c.id === countryId)?.name ?? 'Global'

  const isGuideBookmarked = (guideId: string) =>
    bookmarks.some((b) => b.itemType === 'guide' && b.itemId === guideId)

  const handleToggleChecklist = async (item: ArrivalChecklistItem) => {
    if (!user) return
    setTogglingChecklistId(item.id)
    try {
      const updated = await dashboardService.toggleChecklistItem(
        user.id,
        item.id,
        !item.isCompleted,
      )
      setChecklist((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update checklist progress.')
    } finally {
      setTogglingChecklistId(null)
    }
  }

  const handleToggleGuideBookmark = async (guideId: string) => {
    if (!user) return
    setTogglingBookmarkId(guideId)
    try {
      const res = await essentialsService.toggleBookmark(user.id, 'guide', guideId)
      setBookmarks(res.bookmarks)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update bookmark.')
    } finally {
      setTogglingBookmarkId(null)
    }
  }

  const filteredChecklist = useMemo(() => {
    return checklist.filter((item) => {
      const matchesStage = stageFilter === 'all' || item.category === stageFilter
      const matchesSearch =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
      return matchesStage && matchesSearch
    })
  }, [checklist, stageFilter, searchQuery])

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return guides.filter((g) => {
      const matchesCountry = countryFilter === 'all' || g.countryId === countryFilter
      const matchesLang = languageFilter === 'all' || g.language === languageFilter
      const matchesQuery =
        !q || g.title.toLowerCase().includes(q) || g.description.toLowerCase().includes(q)
      return matchesCountry && matchesLang && matchesQuery
    })
  }, [guides, countryFilter, languageFilter, searchQuery])

  const savedEntries = useMemo(() => {
    return bookmarks.map((bm) => {
      if (bm.itemType === 'guide') {
        const g = allGuides.find((item) => item.id === bm.itemId)
        return g ? { id: bm.id, type: 'Guide', title: g.title, subtitle: g.description, guide: g } : null
      }
      if (bm.itemType === 'food_item') {
        const f = foodItems.find((item) => item.id === bm.itemId)
        return f ? { id: bm.id, type: 'Food', title: f.name, subtitle: f.description, itemType: 'food_item' as const, itemId: f.id } : null
      }
      const c = culturalGuides.find((item) => item.id === bm.itemId)
      return c ? { id: bm.id, type: 'Culture', title: c.title, subtitle: c.summary, itemType: 'cultural_guide' as const, itemId: c.id } : null
    }).filter((entry): entry is NonNullable<typeof entry> => entry !== null)
  }, [bookmarks, allGuides, foodItems, culturalGuides])

  const completedCount = checklist.filter((c) => c.isCompleted).length
  const totalCount = checklist.length
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <section className="rounded-3xl bg-[#202B38] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2.5">
              <Badge variant="sand">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Welcome Hub
              </Badge>
              <h1 className="font-serif text-3xl font-semibold text-white">
                Prepare &amp; settle into {destinationCountry?.name || 'your new campus'}
              </h1>
              <p className="max-w-2xl text-sm text-white/80">
                Track before-arrival, first-day, first-week, documentation, accommodation, and
                transportation steps alongside university life guides for {universityName}.
              </p>
            </div>

            <div className="w-full rounded-2xl bg-white/10 p-4 lg:w-64">
              <div className="flex items-center justify-between text-xs font-medium text-white/85">
                <span>Overall Readiness</span>
                <span>
                  {completedCount}/{totalCount} ({completionPct}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#D7B995] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {error && <Alert variant="error">{error}</Alert>}

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap gap-2 rounded-2xl border border-[#202B38]/10 bg-white p-1.5">
            {[
              { id: 'checklists' as const, label: `Checklists (${completedCount}/${totalCount})` },
              { id: 'guides' as const, label: `University & Prep Guides (${guides.length})` },
              { id: 'saved' as const, label: `Saved Resources (${savedEntries.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
                  activeTab === tab.id
                    ? 'bg-[#202B38] text-white'
                    : 'text-[#202B38]/75 hover:bg-[#F7F5F0]',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab !== 'saved' && (
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search checklists or guides..."
                aria-label="Search checklists or guides"
                className="h-10 w-full rounded-full border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38] placeholder:text-[#202B38]/45 focus:border-[#202B38] focus:outline-none"
              />
            </div>
          )}
        </div>

        {isLoading ? (
          <LoadingState label="Loading Welcome Hub checklists and guides..." />
        ) : activeTab === 'checklists' ? (
          <Card>
            <CardHeader>
              <CardTitle>Arrival &amp; Preparation Checklists</CardTitle>
              <CardDescription>
                Filter by transition stage and check off tasks as you complete them.
              </CardDescription>
              <div className="flex flex-wrap gap-2 pt-2">
                {STAGE_OPTIONS.map((stage) => (
                  <button
                    key={stage.value}
                    type="button"
                    onClick={() => setStageFilter(stage.value)}
                    aria-pressed={stageFilter === stage.value}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      stageFilter === stage.value
                        ? 'border-[#202B38] bg-[#202B38] text-white'
                        : 'border-[#202B38]/15 bg-[#F7F5F0]/70 text-[#202B38] hover:bg-[#F7F5F0]',
                    )}
                  >
                    {stage.label}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {filteredChecklist.length === 0 ? (
                <EmptyState
                  icon={<Compass className="h-5 w-5" />}
                  title="No checklist tasks match your filter"
                  description="Try clearing your search or selecting All Stages."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setStageFilter('all')
                        setSearchQuery('')
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              ) : (
                <ul className="space-y-2.5">
                  {filteredChecklist.map((item) => {
                    const stageLabel =
                      STAGE_OPTIONS.find((s) => s.value === item.category)?.label ?? item.category
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          disabled={togglingChecklistId === item.id}
                          onClick={() => handleToggleChecklist(item)}
                          aria-pressed={item.isCompleted}
                          className={cn(
                            'flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-60',
                            item.isCompleted
                              ? 'border-[#A7B8A0]/50 bg-[#A7B8A0]/15'
                              : 'border-[#202B38]/10 bg-[#F7F5F0]/50 hover:border-[#202B38]/25 hover:bg-white',
                          )}
                        >
                          <span className="flex items-start gap-3">
                            {item.isCompleted ? (
                              <CheckCircle2
                                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="mt-0.5 h-5 w-5 shrink-0 text-[#202B38]/40"
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={cn(
                                'text-sm font-medium',
                                item.isCompleted
                                  ? 'text-[#202B38]/65 line-through'
                                  : 'text-[#202B38]',
                              )}
                            >
                              {item.title}
                            </span>
                          </span>
                          <Badge variant="ivory" className="shrink-0">
                            {stageLabel}
                          </Badge>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        ) : activeTab === 'guides' ? (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-2xl border border-[#202B38]/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
              <Select
                label="Country"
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
                label="Language"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Languages' },
                  ...PHASE2_LANGUAGES.map((lang) => ({ value: lang, label: lang })),
                ]}
              />
              <div className="flex items-end">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setCountryFilter(destinationCountry?.id || 'all')
                    setLanguageFilter('all')
                    setSearchQuery('')
                  }}
                >
                  Filter by My Destination
                </Button>
              </div>
            </div>

            {filteredGuides.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-5 w-5" />}
                title="No Welcome Hub guides found"
                description="Try switching countries, languages, or clearing your search."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCountryFilter('all')
                      setLanguageFilter('all')
                      setSearchQuery('')
                    }}
                  >
                    Show all guides
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {filteredGuides.map((guide) => (
                  <GuideCard
                    key={guide.id}
                    guide={guide}
                    countryName={getCountryName(guide.countryId)}
                    isBookmarked={isGuideBookmarked(guide.id)}
                    isTogglingBookmark={togglingBookmarkId === guide.id}
                    onToggleBookmark={() => handleToggleGuideBookmark(guide.id)}
                    onSelect={() => setSelectedGuide(guide)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Saved Resources &amp; Bookmarks</CardTitle>
              <CardDescription>
                Guides, dishes, and cultural notes you saved across Phase 2 modules.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {savedEntries.length === 0 ? (
                <EmptyState
                  icon={<Bookmark className="h-5 w-5" />}
                  title="No saved resources yet"
                  description="Tap Save on any Welcome Hub guide, Food & Culture card, or Essential Service guide to keep it handy here."
                />
              ) : (
                <div className="space-y-3">
                  {savedEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[#202B38]/10 bg-[#F7F5F0]/60 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <Badge variant="sand">{entry.type}</Badge>
                        <p className="font-serif text-base font-semibold text-[#202B38]">
                          {entry.title}
                        </p>
                        <p className="text-xs text-[#202B38]/75">{entry.subtitle}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {'guide' in entry && entry.guide ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedGuide(entry.guide)}
                          >
                            Open Guide
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            if (!user) return
                            const targetType =
                              'guide' in entry && entry.guide ? 'guide' : entry.itemType!
                            const targetId =
                              'guide' in entry && entry.guide ? entry.guide.id : entry.itemId!
                            const res = await essentialsService.toggleBookmark(
                              user.id,
                              targetType,
                              targetId,
                            )
                            setBookmarks(res.bookmarks)
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <GuideDetailModal
        guide={selectedGuide}
        countryName={selectedGuide ? getCountryName(selectedGuide.countryId) : ''}
        isBookmarked={selectedGuide ? isGuideBookmarked(selectedGuide.id) : false}
        isTogglingBookmark={selectedGuide ? togglingBookmarkId === selectedGuide.id : false}
        onToggleBookmark={() => selectedGuide && handleToggleGuideBookmark(selectedGuide.id)}
        onClose={() => setSelectedGuide(null)}
      />
    </DashboardShell>
  )
}

