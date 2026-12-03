import type { ChecklistCategory, Country, University } from '@/types'

export const APP_NAME = 'Far From Home'
export const APP_TAGLINE = 'Your new home starts here.'

export const SEED_COUNTRIES: Country[] = [
  {
    id: 'country-ng',
    name: 'Nigeria',
    code: 'NG',
    region: 'West Africa',
    primaryLanguage: 'English',
    currencyCode: 'NGN',
    isDestinationSupported: true,
  },
  {
    id: 'country-in',
    name: 'India',
    code: 'IN',
    region: 'South Asia',
    primaryLanguage: 'Hindi / English',
    currencyCode: 'INR',
    isDestinationSupported: true,
  },
  {
    id: 'country-gb',
    name: 'United Kingdom',
    code: 'GB',
    region: 'Europe',
    primaryLanguage: 'English',
    currencyCode: 'GBP',
    isDestinationSupported: true,
  },
  {
    id: 'country-ca',
    name: 'Canada',
    code: 'CA',
    region: 'North America',
    primaryLanguage: 'English / French',
    currencyCode: 'CAD',
    isDestinationSupported: true,
  },
  {
    id: 'country-de',
    name: 'Germany',
    code: 'DE',
    region: 'Europe',
    primaryLanguage: 'German',
    currencyCode: 'EUR',
    isDestinationSupported: true,
  },
  {
    id: 'country-us',
    name: 'United States',
    code: 'US',
    region: 'North America',
    primaryLanguage: 'English',
    currencyCode: 'USD',
    isDestinationSupported: true,
  },
  {
    id: 'country-au',
    name: 'Australia',
    code: 'AU',
    region: 'Oceania',
    primaryLanguage: 'English',
    currencyCode: 'AUD',
    isDestinationSupported: true,
  },
  {
    id: 'country-gh',
    name: 'Ghana',
    code: 'GH',
    region: 'West Africa',
    primaryLanguage: 'English',
    currencyCode: 'GHS',
    isDestinationSupported: true,
  },
  {
    id: 'country-ke',
    name: 'Kenya',
    code: 'KE',
    region: 'East Africa',
    primaryLanguage: 'English / Swahili',
    currencyCode: 'KES',
    isDestinationSupported: true,
  },
  {
    id: 'country-np',
    name: 'Nepal',
    code: 'NP',
    region: 'South Asia',
    primaryLanguage: 'Nepali',
    currencyCode: 'NPR',
    isDestinationSupported: true,
  },
  {
    id: 'country-bd',
    name: 'Bangladesh',
    code: 'BD',
    region: 'South Asia',
    primaryLanguage: 'Bengali',
    currencyCode: 'BDT',
    isDestinationSupported: true,
  },
  {
    id: 'country-fr',
    name: 'France',
    code: 'FR',
    region: 'Europe',
    primaryLanguage: 'French',
    currencyCode: 'EUR',
    isDestinationSupported: true,
  },
]

export const SEED_UNIVERSITIES: University[] = [
  {
    id: 'uni-lpu',
    countryId: 'country-in',
    name: 'Lovely Professional University',
    city: 'Phagwara',
    stateOrProvince: 'Punjab',
    websiteUrl: 'https://www.lpu.in',
    internationalOfficeEmail: 'international@lpu.co.in',
  },
  {
    id: 'uni-du',
    countryId: 'country-in',
    name: 'University of Delhi',
    city: 'New Delhi',
    stateOrProvince: 'Delhi',
    websiteUrl: 'https://www.du.ac.in',
    internationalOfficeEmail: 'fsr@du.ac.in',
  },
  {
    id: 'uni-iitd',
    countryId: 'country-in',
    name: 'Indian Institute of Technology Delhi',
    city: 'New Delhi',
    stateOrProvince: 'Delhi',
    websiteUrl: 'https://home.iitd.ac.in',
    internationalOfficeEmail: 'intl@iitd.ac.in',
  },
  {
    id: 'uni-mahe',
    countryId: 'country-in',
    name: 'Manipal Academy of Higher Education',
    city: 'Manipal',
    stateOrProvince: 'Karnataka',
    websiteUrl: 'https://manipal.edu',
    internationalOfficeEmail: 'intl.admissions@manipal.edu',
  },
  {
    id: 'uni-vit',
    countryId: 'country-in',
    name: 'Vellore Institute of Technology',
    city: 'Vellore',
    stateOrProvince: 'Tamil Nadu',
    websiteUrl: 'https://vit.ac.in',
    internationalOfficeEmail: 'ir@vit.ac.in',
  },
  {
    id: 'uni-uom',
    countryId: 'country-gb',
    name: 'University of Manchester',
    city: 'Manchester',
    stateOrProvince: 'England',
    websiteUrl: 'https://www.manchester.ac.uk',
    internationalOfficeEmail: 'international@manchester.ac.uk',
  },
  {
    id: 'uni-uoe',
    countryId: 'country-gb',
    name: 'University of Edinburgh',
    city: 'Edinburgh',
    stateOrProvince: 'Scotland',
    websiteUrl: 'https://www.ed.ac.uk',
    internationalOfficeEmail: 'international@ed.ac.uk',
  },
  {
    id: 'uni-imperial',
    countryId: 'country-gb',
    name: 'Imperial College London',
    city: 'London',
    stateOrProvince: 'England',
    websiteUrl: 'https://www.imperial.ac.uk',
    internationalOfficeEmail: 'international@imperial.ac.uk',
  },
  {
    id: 'uni-uoft',
    countryId: 'country-ca',
    name: 'University of Toronto',
    city: 'Toronto',
    stateOrProvince: 'Ontario',
    websiteUrl: 'https://www.utoronto.ca',
    internationalOfficeEmail: 'cie.information@utoronto.ca',
  },
  {
    id: 'uni-ubc',
    countryId: 'country-ca',
    name: 'University of British Columbia',
    city: 'Vancouver',
    stateOrProvince: 'British Columbia',
    websiteUrl: 'https://www.ubc.ca',
    internationalOfficeEmail: 'international.house@ubc.ca',
  },
  {
    id: 'uni-tum',
    countryId: 'country-de',
    name: 'Technical University of Munich',
    city: 'Munich',
    stateOrProvince: 'Bavaria',
    websiteUrl: 'https://www.tum.de',
    internationalOfficeEmail: 'international@tum.de',
  },
  {
    id: 'uni-rwth',
    countryId: 'country-de',
    name: 'RWTH Aachen University',
    city: 'Aachen',
    stateOrProvince: 'North Rhine-Westphalia',
    websiteUrl: 'https://www.rwth-aachen.de',
    internationalOfficeEmail: 'international@rwth-aachen.de',
  },
  {
    id: 'uni-asu',
    countryId: 'country-us',
    name: 'Arizona State University',
    city: 'Tempe',
    stateOrProvince: 'Arizona',
    websiteUrl: 'https://www.asu.edu',
    internationalOfficeEmail: 'issc@asu.edu',
  },
  {
    id: 'uni-unimelb',
    countryId: 'country-au',
    name: 'University of Melbourne',
    city: 'Melbourne',
    stateOrProvince: 'Victoria',
    websiteUrl: 'https://www.unimelb.edu.au',
    internationalOfficeEmail: 'international-support@unimelb.edu.au',
  },
  {
    id: 'uni-unilag',
    countryId: 'country-ng',
    name: 'University of Lagos',
    city: 'Lagos',
    stateOrProvince: 'Lagos',
    websiteUrl: 'https://unilag.edu.ng',
    internationalOfficeEmail: 'international@unilag.edu.ng',
  },
  {
    id: 'uni-sorbonne',
    countryId: 'country-fr',
    name: 'Sorbonne University',
    city: 'Paris',
    stateOrProvince: 'Île-de-France',
    websiteUrl: 'https://www.sorbonne-universite.fr',
    internationalOfficeEmail: 'international@sorbonne-universite.fr',
  },
]

export const LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'French',
  'German',
  'Yoruba',
  'Igbo',
  'Hausa',
  'Swahili',
  'Punjabi',
  'Spanish',
  'Arabic',
]

export const DIETARY_OPTIONS = [
  'No Restrictions',
  'Halal',
  'Vegetarian',
  'Vegan',
  'No Beef',
  'No Pork',
  'Gluten-Free',
  'Lactose-Free',
]

export const INTEREST_OPTIONS = [
  'Coding & Tech',
  'Football / Soccer',
  'Cultural Exchange',
  'Cooking & Local Food',
  'Music & Afrobeats',
  'Photography',
  'Cricket',
  'Entrepreneurship',
  'Volunteering',
  'Reading & Debate',
  'Fitness & Running',
  'Travel & Exploring',
]

export interface StarterChecklistTemplate {
  itemKey: string
  title: string
  category: ChecklistCategory
}

export function getStarterChecklistForDestination(destinationCode?: string): StarterChecklistTemplate[] {
  const common: StarterChecklistTemplate[] = [
    {
      itemKey: 'passport-visa-copies',
      title: 'Carry printed & cloud copies of passport, visa, and university admission letter',
      category: 'before_arrival',
    },
    {
      itemKey: 'airport-pickup',
      title: 'Confirm airport pickup or campus shuttle arrival details',
      category: 'transportation',
    },
    {
      itemKey: 'hostel-booking',
      title: 'Confirm hostel allotment or temporary arrival housing & bedding plan',
      category: 'accommodation',
    },
    {
      itemKey: 'hostel-checkin',
      title: 'Complete campus hostel or accommodation check-in',
      category: 'first_day',
    },
    {
      itemKey: 'local-sim',
      title: 'Activate a local mobile SIM card with data plan',
      category: 'first_day',
    },
    {
      itemKey: 'campus-transit-pass',
      title: 'Learn local bus, metro, or campus shuttle routes and payment cards',
      category: 'transportation',
    },
    {
      itemKey: 'student-id-card',
      title: 'Collect university student ID card & activate campus Wi-Fi',
      category: 'first_week',
    },
    {
      itemKey: 'bank-account',
      title: 'Open a local student bank account & set up digital payments',
      category: 'first_week',
    },
  ]

  if (destinationCode === 'IN') {
    return [
      ...common,
      {
        itemKey: 'india-frro-registration',
        title: 'Submit FRRO registration within 14 days of arrival in India (International Office assists)',
        category: 'documentation',
      },
      {
        itemKey: 'india-upi-setup',
        title: 'Set up NRO/student bank account & UPI payments for everyday campus life',
        category: 'first_week',
      },
      {
        itemKey: 'india-hostel-mess',
        title: 'Review hostel mess meal timings, dietary options, and campus grocery stores',
        category: 'accommodation',
      },
    ]
  }

  if (destinationCode === 'GB') {
    return [
      ...common,
      {
        itemKey: 'uk-evisa-sharecode',
        title: 'Verify UK eVisa / BRP share code and register with a local NHS GP',
        category: 'documentation',
      },
    ]
  }

  if (destinationCode === 'CA') {
    return [
      ...common,
      {
        itemKey: 'ca-sin-number',
        title: 'Apply for Social Insurance Number (SIN) and provincial health coverage',
        category: 'documentation',
      },
    ]
  }

  if (destinationCode === 'DE') {
    return [
      ...common,
      {
        itemKey: 'de-anmeldung',
        title: 'Book Bürgeramt city registration (Anmeldung) and unblock student bank account',
        category: 'documentation',
      },
    ]
  }

  return [
    ...common,
    {
      itemKey: 'intl-office-orientation',
      title: 'Attend International Student Office documentation & orientation session',
      category: 'documentation',
    },
  ]
}

export const SAMPLE_RECOMMENDED_GUIDES = [
  {
    id: 'guide-1',
    title: 'First 48 Hours at Campus & Hostel Check-In',
    category: 'Arrival Essentials',
    readTime: '5 min read',
    phaseLabel: 'Full Welcome Hub in Phase 2',
    summary: 'Step-by-step orientation from airport arrival to hostel allotment, bedding, and campus dining.',
  },
  {
    id: 'guide-2',
    title: 'Getting a Local SIM Card & Student Bank Account',
    category: 'Essential Services',
    readTime: '6 min read',
    phaseLabel: 'Full Services Directory in Phase 2',
    summary: 'Documents required for passport-verified SIM activation, digital wallets, and student banking.',
  },
  {
    id: 'guide-3',
    title: 'Navigating Dietary Preferences & Local Cuisines',
    category: 'Food & Culture',
    readTime: '4 min read',
    phaseLabel: 'Full Food Explorer in Phase 2',
    summary: 'Understanding Halal, vegetarian, spice levels, and finding familiar ingredients nearby.',
  },
]

export const SAMPLE_UPCOMING_EVENTS = [
  {
    id: 'evt-1',
    title: 'International Freshers Welcome Tea & Campus Tour',
    dateLabel: 'Sample Event · Sat, 10:30 AM',
    location: 'Student Activity Centre',
    attendeesCount: 42,
  },
  {
    id: 'evt-2',
    title: 'Cross-Cultural Food & Music Evening',
    dateLabel: 'Sample Event · Wed, 5:30 PM',
    location: 'International Lounge',
    attendeesCount: 68,
  },
]

export const SAMPLE_COMMUNITY_SUGGESTIONS = [
  {
    id: 'comm-1',
    name: 'African & Global Students Circle',
    membersLabel: 'Sample Group · 120+ members',
    matchReason: 'Shared destination & cultural community',
  },
  {
    id: 'comm-2',
    name: 'First-Semester Arrival Buddies',
    membersLabel: 'Sample Group · 85 members',
    matchReason: 'Matched on arrival & campus transition',
  },
  {
    id: 'comm-3',
    name: 'Campus Tech & Coding Peers',
    membersLabel: 'Sample Group · 190 members',
    matchReason: 'Shared academic & tech interests',
  },
]

export const SAMPLE_TESTIMONIALS = [
  {
    id: 'test-1',
    quote:
      'Landing in Punjab from Lagos felt overwhelming until I had my arrival checklist, FRRO reminders, and a senior buddy waiting to help me get my SIM card.',
    name: 'Chinedu Okafor',
    origin: 'Nigeria → India',
    university: 'Lovely Professional University (Sample)',
    initials: 'CO',
  },
  {
    id: 'test-2',
    quote:
      'Knowing which campus canteens had Halal and vegetarian options in my first week saved me so much stress while settling into classes.',
    name: 'Amina Bello',
    origin: 'Nigeria → United Kingdom',
    university: 'University of Manchester (Sample)',
    initials: 'AB',
  },
  {
    id: 'test-3',
    quote:
      'Having banking steps, city registration checklists, and local German greetings in one calm interface made my first month in Munich feel effortless.',
    name: 'Rohan Sharma',
    origin: 'India → Germany',
    university: 'Technical University of Munich (Sample)',
    initials: 'RS',
  },
]

export const LANDING_FAQS = [
  {
    question: 'Who is Far From Home built for?',
    answer:
      'Far From Home is designed for international undergraduate, postgraduate, and exchange students preparing to move abroad or settling into a new country and university.',
  },
  {
    question: 'Which countries and universities are supported?',
    answer:
      'Our demonstration highlights a student journey from Nigeria to India (Lovely Professional University), alongside seeded support for the United Kingdom, Canada, Germany, the United States, Australia, France, and more.',
  },
  {
    question: 'Is my personal information and email kept private?',
    answer:
      'Yes. You control your profile visibility (Public, University Only, Connections Only, or Private), whether your home country or university is displayed, and whether peers can send buddy requests. Personal email addresses are never exposed publicly.',
  },
  {
    question: 'What features are available right now in Phase 1?',
    answer:
      'Phase 1 delivers the full platform foundation: responsive landing experience, secure authentication, multi-field student onboarding, a personalized student dashboard with arrival checklist progress & notifications, and profile/privacy settings. Phases 2–4 expand Food & Culture, Essential Services, Community Connect, Language Tools, Support Tickets, and Admin Moderation.',
  },
]

