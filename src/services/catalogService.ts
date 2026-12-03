import { SEED_COUNTRIES, SEED_UNIVERSITIES } from '@/lib/constants'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Country, University } from '@/types'

interface CountryRow {
  id: string
  name: string
  code: string
  region: string
  primary_language: string
  currency_code: string
  is_destination_supported: boolean
}

interface UniversityRow {
  id: string
  country_id: string
  name: string
  city: string
  state_or_province: string | null
  website_url: string | null
  international_office_email: string | null
}

function mapCountryRow(row: CountryRow): Country {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    region: row.region,
    primaryLanguage: row.primary_language,
    currencyCode: row.currency_code,
    isDestinationSupported: row.is_destination_supported,
  }
}

function mapUniversityRow(row: UniversityRow): University {
  return {
    id: row.id,
    countryId: row.country_id,
    name: row.name,
    city: row.city,
    stateOrProvince: row.state_or_province ?? undefined,
    websiteUrl: row.website_url ?? undefined,
    internationalOfficeEmail: row.international_office_email ?? undefined,
  }
}

export const catalogService = {
  async getCountries(): Promise<Country[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('countries')
        .select('id, name, code, region, primary_language, currency_code, is_destination_supported')
        .order('name', { ascending: true })

      if (error) {
        throw new Error(`Failed to load countries: ${error.message}`)
      }

      return ((data as CountryRow[] | null) ?? []).map(mapCountryRow)
    }

    return [...SEED_COUNTRIES].sort((a, b) => a.name.localeCompare(b.name))
  },

  async getUniversities(countryId?: string): Promise<University[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase
        .from('universities')
        .select('id, country_id, name, city, state_or_province, website_url, international_office_email')
        .order('name', { ascending: true })

      if (countryId) {
        query = query.eq('country_id', countryId)
      }

      const { data, error } = await query
      if (error) {
        throw new Error(`Failed to load universities: ${error.message}`)
      }

      return ((data as UniversityRow[] | null) ?? []).map(mapUniversityRow)
    }

    const filtered = countryId
      ? SEED_UNIVERSITIES.filter((u) => u.countryId === countryId)
      : SEED_UNIVERSITIES

    return [...filtered].sort((a, b) => a.name.localeCompare(b.name))
  },
}

