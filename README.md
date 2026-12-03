# Far From Home

**Tagline:** *Your new home starts here.*  
**Problem Statement:** INT335 – P11 (Global International Student Support Platform)

Far From Home is a production-oriented international student companion designed to help students adapt to a new country and university — addressing arrival documentation, banking & SIM setup, dietary needs, cultural etiquette, local language basics, peer connection, and student support.

The initial demonstration highlights a student moving from **Nigeria** to **India** to study at **Lovely Professional University (LPU)**, while supporting countries and universities worldwide.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Routing & Forms:** React Router v7, React Hook Form, Zod validation
- **Backend & Database:** Supabase (Authentication, PostgreSQL with Row Level Security, Storage)
  - *Includes an explicit, clearly-badged **Local Preview Mode** (using Web Crypto salted PBKDF2 password hashing in browser storage) when Supabase environment variables are not yet configured.*
- **Testing:** Vitest, React Testing Library, jsdom

---

## Project Structure

```text
src/
  components/
    common/        # Reusable UI primitives (Button, Card, Input, Select, ChipSelector, AvatarUploader, etc.)
    layout/        # Navbar, Footer, DashboardShell, ProtectedRoute, PublicOnlyRoute
    dashboard/     # ArrivalChecklistCard, QuickModulesGrid, NotificationsCard, DashboardInsightsRow
  pages/
    public/        # LandingPage, NotFoundPage
    auth/          # LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage
    dashboard/     # OnboardingPage, DashboardPage, ProfileSettingsPage
  contexts/        # AuthContext & authContextStore
  hooks/           # useAuth
  services/        # authService, profileService, catalogService, dashboardService, localStore
  types/           # Shared TypeScript interfaces
  utils/           # Zod schemas, PBKDF2 crypto helper, profile completion calculator, cn
  lib/             # Supabase client & seeded global countries/universities
  routes/          # AppRouter
supabase/
  migrations/      # PostgreSQL schema, triggers, storage policies & RLS
  seed.sql         # Countries (Nigeria, India, UK, Canada, Germany, etc.) & Universities (LPU, etc.)
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Supabase (Recommended for Cloud Persistence)

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL migrations in order inside your Supabase SQL Editor:
   - `supabase/migrations/001_phase1_schema.sql`
   - `supabase/migrations/002_phase2_essentials.sql`
   - `supabase/migrations/003_phase3_student_experience.sql`
   - `supabase/migrations/004_phase4_admin_security.sql`
   - `supabase/migrations/005_phase5_security_hardening.sql`
3. Run the seed files (`supabase/seed.sql`, `supabase/seed_phase2.sql`, and `supabase/seed_phase3.sql`) to populate countries, universities, Phase 2 guides/food/cultural content, and Phase 3 communities, events, phrases, and FAQs.
4. Provision your first Super Admin via the trusted SQL Editor (`select public.provision_initial_super_admin('admin@yourdomain.com');`). See [DEPLOYMENT.md](./DEPLOYMENT.md) for full production, hosting, and security checklist instructions.
5. Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> **Note:** If `.env` is left empty, the app runs in **Local Preview Mode** with a visible banner so you can explore and test all Phase 1 flows locally before connecting a live Supabase project.

### 3. Run the development server

```bash
npm run dev
```

### 4. Build, Lint & Run Tests

```bash
npm run build
npm run lint
npm test
```

---

## Development Roadmap

- **Phase 1 – Application Foundation (Completed):**
  - Responsive editorial landing page (Hero, Problem Statement, Platform Intro, 6 Feature Cards, How It Works, Community Preview, clearly labelled Sample Testimonials, FAQ, Footer)
  - Authentication (Registration, Login, Logout, Forgot Password, Password Reset, Protected Routes)
  - Multi-field Student Onboarding with optional avatar upload
  - Personalized Student Dashboard (Greeting, Profile Summary, Country & University Context, Profile Completion, Interactive Arrival Checklist, Quick Module Access, Recommended Guides, Sample Events & Community Suggestions, Notifications)
  - Profile, Privacy & Account Settings
- **Phase 2 – Student Essentials (Completed):**
  - **Welcome Hub (`/welcome-hub`):** Multi-stage arrival checklists (`Before Arrival`, `First Day`, `First Week`, `Documentation`, `Accommodation`, `Transportation`), University Life & Prep guides, and Saved Resources.
  - **Food & Culture (`/food-culture`):** Searchable food discovery with photographs, category & dietary filters (`Vegetarian`, `Vegan`, `Halal`, `Gluten-Free`, etc.), cultural traditions/etiquette cards, and persistent bookmarks.
  - **Essential Services (`/essential-services`):** 8-category services directory (`Banking`, `SIM Cards`, `Transportation`, `Accommodation`, `Documentation`, `Healthcare Navigation`, `Local Services`, `Emergency Contacts`) with step-by-step modals, official links, demo disclaimers, and bookmarks across India, Nigeria, UK, Canada, and Germany (`English`, `Hindi`, `French`, `German`).
- **Phase 3 – Student Experience (Completed):**
  - **Community Connect (`/community`):** Privacy-respecting student discovery, rule-based buddy matching with clear reasons, connection requests (send/accept/reject/cancel/remove), communities & private-membership-enforced discussions, sample events with RSVP, confidential reporting, and user blocking.
  - **Language & Communication (`/language`):** Native/target language selection, searchable 11-category phrase library with bookmarks & copy, 8 real-situation dialogues, interactive Practice Mode, and Translation Assistant (explicitly checks for a secure server-side provider without exposing API keys).
  - **Help & Support (`/support`):** Searchable 9-category FAQ library with verification disclaimers, private support tickets with threaded replies & authorized status workflow, and clearly labelled **DEMO ONLY** emergency guidance.
  - **Notifications (`/notifications`):** In-app notification center + synced header bell badge with unread count, deduplication, user-preference checks, and action links.
- **Phase 4 – Admin & Deployment (Completed):**
  - **Role-Based Admin Console (`/admin/*`):** Separated 5-role RBAC (`Student`, `Moderator`, `Support Staff`, `Admin`, `Super Admin`) protecting `/admin`, `/admin/students`, `/admin/content`, `/admin/moderation`, `/admin/support`, `/admin/communities`, `/admin/notifications`, `/admin/analytics`, and `/admin/audit-logs`.
  - **Database & Security Hardening (`004_phase4_admin_security.sql`):** Tightened `profiles` RLS, role-escalation & suspension triggers, trusted `provision_initial_super_admin(...)` SQL provisioning, private internal staff notes, verified content source enforcement, and immutable `audit_logs`.
  - **Deployment Readiness:** Chunk splitting in `vite.config.ts`, SPA rewrite rules (`vercel.json`, `netlify.toml`), and full setup/security/smoke-test guide in [DEPLOYMENT.md](./DEPLOYMENT.md).
