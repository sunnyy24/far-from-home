import type { FoodCategory, GuideCategory } from '@/types'

export const GUIDE_CATEGORY_LABELS: Record<GuideCategory, string> = {
  university_life: 'University Life',
  accommodation_prep: 'Accommodation Prep',
  transportation_prep: 'Transportation Prep',
  banking: 'Banking',
  sim_cards: 'SIM Cards',
  transportation: 'Transportation',
  accommodation: 'Accommodation',
  documentation: 'Documentation',
  healthcare: 'Healthcare Navigation',
  local_services: 'Local Services',
  emergency_contacts: 'Emergency Contacts',
}

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  campus_meals: 'Campus Meals',
  staples: 'Staples',
  street_food: 'Street Food',
  breakfast: 'Breakfast',
  beverages: 'Beverages',
}

