import { useEffect, useMemo, useState } from 'react'
import { Search, ShieldAlert, Sparkles, UtensilsCrossed } from 'lucide-react'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { CulturalGuideCard } from '@/components/food/CulturalGuideCard'
import { FoodItemCard } from '@/components/food/FoodItemCard'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { useAuth } from '@/hooks/useAuth'
import { FOOD_CATEGORY_LABELS } from '@/lib/essentialsLabels'
import { PHASE2_LANGUAGES } from '@/lib/essentialsSeed'
import { essentialsService } from '@/services/essentialsService'
import type {
  BookmarkItemType,
  CulturalGuide,
  FoodCategory,
  FoodItem,
  SavedBookmark,
} from '@/types'
import { cn } from '@/utils/cn'

const DIETARY_FILTER_OPTIONS = [
  'All Diets',
  'Vegetarian',
  'Vegan',
  'Halal',
  'Gluten-Free',
  'No Beef',
  'No Pork',
]

const FOOD_CATEGORIES: Array<{ value: 'all' | FoodCategory; label: string }> = [
  { value: 'all', label: 'All Categories' },
  { value: 'campus_meals', label: FOOD_CATEGORY_LABELS.campus_meals },
  { value: 'staples', label: FOOD_CATEGORY_LABELS.staples },
  { value: 'street_food', label: FOOD_CATEGORY_LABELS.street_food },
  { value: 'breakfast', label: FOOD_CATEGORY_LABELS.breakfast },
  { value: 'beverages', label: FOOD_CATEGORY_LABELS.beverages },
]

export function FoodCulturePage() {
  const { user, profile, countries } = useAuth()
  const [section, setSection] = useState<'all' | 'food' | 'culture'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [countryFilter, setCountryFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | FoodCategory>('all')
  const [dietaryFilter, setDietaryFilter] = useState('All Diets')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [savedOnly, setSavedOnly] = useState(false)
  const [matchMyDiet, setMatchMyDiet] = useState(false)

  const [foodItems, setFoodItems] = useState<FoodItem[]>([])
  const [culturalGuides, setCulturalGuides] = useState<CulturalGuide[]>([])
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyBookmarkKey, setBusyBookmarkKey] = useState<string | null>(null)

  const userDietaryTags = useMemo(
    () =>
      (profile?.dietaryPreferences ?? []).filter((pref) => pref !== 'No Restrictions'),
    [profile?.dietaryPreferences],
  )

  useEffect(() => {
    let active = true

    async function load() {
      if (!user) return
      setIsLoading(true)
      setError(null)
      try {
        const [foods, culture, saved] = await Promise.all([
          essentialsService.getFoodItems(),
          essentialsService.getCulturalGuides(),
          essentialsService.getBookmarks(user.id),
        ])
        if (!active) return
        setFoodItems(foods)
        setCulturalGuides(culture)
        setBookmarks(saved)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load Food & Culture guides.')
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

  const getCountryName = (id: string) => countries.find((c) => c.id === id)?.name ?? 'Global'

  const bookmarkedFoodIds = useMemo(
    () =>
      new Set(
        bookmarks.filter((b) => b.itemType === 'food_item').map((b) => b.itemId),
      ),
    [bookmarks],
  )

  const bookmarkedCultureIds = useMemo(
    () =>
      new Set(
        bookmarks.filter((b) => b.itemType === 'cultural_guide').map((b) => b.itemId),
      ),
    [bookmarks],
  )

  const isBookmarked = (itemType: BookmarkItemType, itemId: string) =>
    itemType === 'food_item'
      ? bookmarkedFoodIds.has(itemId)
      : bookmarkedCultureIds.has(itemId)

  const handleToggleBookmark = async (itemType: BookmarkItemType, itemId: string) => {
    if (!user) return
    const key = `${itemType}:${itemId}`
    setBusyBookmarkKey(key)
    try {
      const res = await essentialsService.toggleBookmark(user.id, itemType, itemId)
      setBookmarks(res.bookmarks)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update bookmark.')
    } finally {
      setBusyBookmarkKey(null)
    }
  }

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return foodItems.filter((item) => {
      const matchesCountry = countryFilter === 'all' || item.countryId === countryFilter
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter
      const matchesLang = languageFilter === 'all' || item.language === languageFilter
      const matchesDietFilter =
        dietaryFilter === 'All Diets' || item.dietaryTags.includes(dietaryFilter)
      const matchesProfileDiet =
        !matchMyDiet ||
        userDietaryTags.length === 0 ||
        userDietaryTags.every((tag) => item.dietaryTags.includes(tag))
      const matchesSaved = !savedOnly || bookmarkedFoodIds.has(item.id)
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tips.toLowerCase().includes(q)

      return (
        matchesCountry &&
        matchesCat &&
        matchesLang &&
        matchesDietFilter &&
        matchesProfileDiet &&
        matchesSaved &&
        matchesQuery
      )
    })
  }, [
    foodItems,
    countryFilter,
    categoryFilter,
    languageFilter,
    dietaryFilter,
    matchMyDiet,
    userDietaryTags,
    savedOnly,
    bookmarkedFoodIds,
    searchQuery,
  ])

  const filteredCulture = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return culturalGuides.filter((guide) => {
      const matchesCountry = countryFilter === 'all' || guide.countryId === countryFilter
      const matchesLang = languageFilter === 'all' || guide.language === languageFilter
      const matchesSaved = !savedOnly || bookmarkedCultureIds.has(guide.id)
      const matchesQuery =
        !q ||
        guide.title.toLowerCase().includes(q) ||
        guide.summary.toLowerCase().includes(q)
      return matchesCountry && matchesLang && matchesSaved && matchesQuery
    })
  }, [
    culturalGuides,
    countryFilter,
    languageFilter,
    savedOnly,
    bookmarkedCultureIds,
    searchQuery,
  ])

  const resetAllFilters = () => {
    setSearchQuery('')
    setCountryFilter('all')
    setCategoryFilter('all')
    setDietaryFilter('All Diets')
    setLanguageFilter('all')
    setSavedOnly(false)
    setMatchMyDiet(false)
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <section className="rounded-3xl bg-[#202B38] p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Badge variant="sand">
                <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                Food &amp; Culture
              </Badge>
              <h1 className="font-serif text-3xl font-semibold text-white">
                Discover local dishes, dietary options &amp; campus etiquette
              </h1>
              <p className="max-w-2xl text-sm text-white/80">
                Filter meals by Vegetarian, Vegan, Halal, and cultural context across India,
                Nigeria, the United Kingdom, Canada, and Germany.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {userDietaryTags.length > 0 && (
                <Button
                  variant={matchMyDiet ? 'secondary' : 'sage'}
                  size="sm"
                  onClick={() => setMatchMyDiet((prev) => !prev)}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {matchMyDiet
                    ? `Matching Diet (${userDietaryTags.join(', ')})`
                    : `Match My Diet (${userDietaryTags.join(', ')})`}
                </Button>
              )}
            </div>
          </div>
        </section>

        <Alert variant="info">
          <span className="inline-flex items-center gap-1.5 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            Demo content notice: Food preparation and Halal/Vegan certification vary by kitchen —
            always confirm ingredients and certification directly with local vendors or campus dining.
          </span>
        </Alert>

        {error && <Alert variant="error">{error}</Alert>}

        {/* Filter Bar */}
        <div className="space-y-4 rounded-2xl border border-[#202B38]/10 bg-white p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <label htmlFor="food-search" className="sr-only">
                Search dishes and cultural guides
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
                aria-hidden="true"
              />
              <input
                id="food-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search biryani, jollof, vegetarian thali, etiquette..."
                className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38] placeholder:text-[#202B38]/45 focus:border-[#202B38] focus:outline-none"
              />
            </div>

            <Select
              aria-label="Filter by country"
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
              aria-label="Filter by language"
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
              {DIETARY_FILTER_OPTIONS.map((diet) => (
                <button
                  key={diet}
                  type="button"
                  onClick={() => setDietaryFilter(diet)}
                  aria-pressed={dietaryFilter === diet}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    dietaryFilter === diet
                      ? 'border-[#202B38] bg-[#202B38] text-white'
                      : 'border-[#202B38]/15 bg-[#F7F5F0]/70 text-[#202B38] hover:bg-[#F7F5F0]',
                  )}
                >
                  {diet}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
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

              <div className="inline-flex rounded-full border border-[#202B38]/15 bg-[#F7F5F0] p-0.5 text-xs">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'food' as const, label: 'Food' },
                  { id: 'culture' as const, label: 'Culture' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSection(opt.id)}
                    className={cn(
                      'rounded-full px-3 py-1 font-medium cursor-pointer',
                      section === opt.id ? 'bg-white text-[#202B38] shadow-xs' : 'text-[#202B38]/70',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {section !== 'culture' && (
            <div className="flex flex-wrap gap-1.5 border-t border-[#202B38]/8 pt-3">
              {FOOD_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value)}
                  aria-pressed={categoryFilter === cat.value}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    categoryFilter === cat.value
                      ? 'bg-[#A7B8A0]/45 text-[#202B38]'
                      : 'bg-[#F7F5F0]/60 text-[#202B38]/75 hover:bg-[#F7F5F0]',
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {isLoading ? (
          <LoadingState label="Loading Food & Culture guides..." />
        ) : (
          <div className="space-y-8">
            {section !== 'culture' && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-[#202B38]">
                    Food Discovery ({filteredFoods.length})
                  </h2>
                </div>

                {filteredFoods.length === 0 ? (
                  <EmptyState
                    icon={<UtensilsCrossed className="h-5 w-5" />}
                    title="No dishes match your filters"
                    description="Try selecting another dietary filter, country, or resetting all filters."
                    action={
                      <Button variant="outline" size="sm" onClick={resetAllFilters}>
                        Reset filters
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredFoods.map((item) => (
                      <FoodItemCard
                        key={item.id}
                        item={item}
                        countryName={getCountryName(item.countryId)}
                        isBookmarked={isBookmarked('food_item', item.id)}
                        isBusy={busyBookmarkKey === `food_item:${item.id}`}
                        onToggleBookmark={() => handleToggleBookmark('food_item', item.id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {section !== 'food' && (
              <section className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-[#202B38]">
                  Cultural Traditions &amp; Etiquette ({filteredCulture.length})
                </h2>

                {filteredCulture.length === 0 ? (
                  <EmptyState
                    icon={<UtensilsCrossed className="h-5 w-5" />}
                    title="No cultural guides match your filters"
                    description="Try clearing your search or switching countries."
                    action={
                      <Button variant="outline" size="sm" onClick={resetAllFilters}>
                        Reset filters
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid gap-6 lg:grid-cols-2">
                    {filteredCulture.map((guide) => (
                      <CulturalGuideCard
                        key={guide.id}
                        guide={guide}
                        countryName={getCountryName(guide.countryId)}
                        isBookmarked={isBookmarked('cultural_guide', guide.id)}
                        isBusy={busyBookmarkKey === `cultural_guide:${guide.id}`}
                        onToggleBookmark={() => handleToggleBookmark('cultural_guide', guide.id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
