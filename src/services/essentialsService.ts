import {
  SEED_CULTURAL_GUIDES,
  SEED_FOOD_ITEMS,
  SEED_GUIDES,
} from '@/lib/essentialsSeed'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { localStore } from '@/services/localStore'
import type {
  BookmarkItemType,
  CulturalCategory,
  CulturalGuide,
  FoodCategory,
  FoodItem,
  GuideCategory,
  GuideModule,
  GuideUsefulLink,
  ResourceGuide,
  SavedBookmark,
  SupportedContentLanguage,
} from '@/types'

interface GuideRow {
  id: string
  slug: string
  module: GuideModule
  country_id: string | null
  category: GuideCategory
  language: SupportedContentLanguage
  title: string
  description: string
  steps: string[]
  useful_links: GuideUsefulLink[]
  is_demo_content: boolean
  verification_note: string
  last_updated_at: string
}

interface FoodRow {
  id: string
  slug: string
  country_id: string
  name: string
  category: FoodCategory
  language: SupportedContentLanguage
  description: string
  dietary_tags: string[]
  spice_level: 'mild' | 'medium' | 'spicy'
  image_url: string | null
  tips: string
  is_demo_content: boolean
  last_updated_at: string
}

interface CulturalRow {
  id: string
  slug: string
  country_id: string
  category: CulturalCategory
  language: SupportedContentLanguage
  title: string
  summary: string
  dos: string[]
  donts: string[]
  is_demo_content: boolean
  last_updated_at: string
}

interface SavedBookmarkRow {
  id: string
  user_id: string
  item_type: BookmarkItemType
  item_id: string
  created_at: string
}

function mapGuideRow(row: GuideRow): ResourceGuide {
  return {
    id: row.id,
    slug: row.slug,
    module: row.module,
    countryId: row.country_id,
    category: row.category,
    language: row.language,
    title: row.title,
    description: row.description,
    steps: Array.isArray(row.steps) ? row.steps : [],
    usefulLinks: Array.isArray(row.useful_links) ? row.useful_links : [],
    isDemoContent: row.is_demo_content,
    verificationNote: row.verification_note,
    lastUpdatedAt: row.last_updated_at,
  }
}

function mapFoodRow(row: FoodRow): FoodItem {
  return {
    id: row.id,
    slug: row.slug,
    countryId: row.country_id,
    name: row.name,
    category: row.category,
    language: row.language,
    description: row.description,
    dietaryTags: row.dietary_tags ?? [],
    spiceLevel: row.spice_level,
    imageUrl: row.image_url || '/images/food/indian-thali.jpg',
    tips: row.tips ?? '',
    isDemoContent: row.is_demo_content,
    lastUpdatedAt: row.last_updated_at,
  }
}

function mapCulturalRow(row: CulturalRow): CulturalGuide {
  return {
    id: row.id,
    slug: row.slug,
    countryId: row.country_id,
    category: row.category,
    language: row.language,
    title: row.title,
    summary: row.summary,
    dos: row.dos ?? [],
    donts: row.donts ?? [],
    isDemoContent: row.is_demo_content,
    lastUpdatedAt: row.last_updated_at,
  }
}

function mapBookmarkRow(row: SavedBookmarkRow): SavedBookmark {
  return {
    id: row.id,
    userId: row.user_id,
    itemType: row.item_type,
    itemId: row.item_id,
    createdAt: row.created_at,
  }
}

export const essentialsService = {
  async getGuides(module?: GuideModule): Promise<ResourceGuide[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase
        .from('guides')
        .select('*')
        .order('last_updated_at', { ascending: false })

      if (module) {
        query = query.eq('module', module)
      }

      const { data, error } = await query
      if (error) {
        throw new Error(`Failed to load resource guides: ${error.message}`)
      }

      return ((data as GuideRow[] | null) ?? []).map(mapGuideRow)
    }

    return module ? SEED_GUIDES.filter((g) => g.module === module) : SEED_GUIDES
  },

  async getFoodItems(): Promise<FoodItem[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('food_items')
        .select('*')
        .order('name', { ascending: true })

      if (error) {
        throw new Error(`Failed to load food items: ${error.message}`)
      }

      return ((data as FoodRow[] | null) ?? []).map(mapFoodRow)
    }

    return SEED_FOOD_ITEMS
  },

  async getCulturalGuides(): Promise<CulturalGuide[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('cultural_guides')
        .select('*')
        .order('title', { ascending: true })

      if (error) {
        throw new Error(`Failed to load cultural guides: ${error.message}`)
      }

      return ((data as CulturalRow[] | null) ?? []).map(mapCulturalRow)
    }

    return SEED_CULTURAL_GUIDES
  },

  async getBookmarks(userId: string): Promise<SavedBookmark[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('saved_guides')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw new Error(error.message)
      return ((data as SavedBookmarkRow[] | null) ?? []).map(mapBookmarkRow)
    }

    return localStore.getBookmarks(userId)
  },

  async toggleBookmark(
    userId: string,
    itemType: BookmarkItemType,
    itemId: string,
  ): Promise<{ isBookmarked: boolean; bookmarks: SavedBookmark[] }> {
    if (isSupabaseConfigured && supabase) {
      const { data: existing, error: fetchErr } = await supabase
        .from('saved_guides')
        .select('id')
        .eq('user_id', userId)
        .eq('item_type', itemType)
        .eq('item_id', itemId)
        .maybeSingle()

      if (fetchErr) throw new Error(fetchErr.message)

      if (existing) {
        const { error: deleteErr } = await supabase
          .from('saved_guides')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', userId)
        if (deleteErr) throw new Error(deleteErr.message)

        const bookmarks = await this.getBookmarks(userId)
        return { isBookmarked: false, bookmarks }
      }

      const { error: insertErr } = await supabase.from('saved_guides').insert({
        user_id: userId,
        item_type: itemType,
        item_id: itemId,
      })
      if (insertErr) throw new Error(insertErr.message)

      const bookmarks = await this.getBookmarks(userId)
      return { isBookmarked: true, bookmarks }
    }

    const existing = localStore.getBookmarks(userId)
    const alreadySaved = existing.some(
      (b) => b.itemType === itemType && b.itemId === itemId,
    )

    const next = alreadySaved
      ? existing.filter((b) => !(b.itemType === itemType && b.itemId === itemId))
      : [
          {
            id: crypto.randomUUID(),
            userId,
            itemType,
            itemId,
            createdAt: new Date().toISOString(),
          },
          ...existing,
        ]

    localStore.saveBookmarks(userId, next)
    return { isBookmarked: !alreadySaved, bookmarks: next }
  },
}

