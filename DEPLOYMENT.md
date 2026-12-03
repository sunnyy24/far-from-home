# Far From Home — Production Deployment & Security Guide

## 1. Build & Hosting Configuration

- **Framework:** Vite + React + TypeScript (Single Page Application)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Configured in `vercel.json` (Vercel) and `netlify.toml` (Netlify) so deep links such as `/dashboard`, `/community`, `/support`, and `/admin` resolve cleanly to `/index.html`.

### Required Environment Variables (Hosting Dashboard)

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Client-safe | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Client-safe | Your Supabase `anon` / publishable key |
| `VITE_TRANSLATION_ENDPOINT` | Optional | Secure server-side translation endpoint (never an AI API key!) |

> **Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or third-party AI keys in `VITE_*` variables.

---

## 2. Supabase Database Migration Order

Run these SQL scripts inside your Supabase **SQL Editor** (or via Supabase CLI) in exact order:

1. `supabase/migrations/001_phase1_schema.sql`
2. `supabase/migrations/002_phase2_essentials.sql`
3. `supabase/migrations/003_phase3_student_experience.sql`
4. `supabase/migrations/004_phase4_admin_security.sql`
5. `supabase/migrations/005_phase5_security_hardening.sql`

Then run the seed scripts:

1. `supabase/seed.sql`
2. `supabase/seed_phase2.sql`
3. `supabase/seed_phase3.sql`

---

## 3. Provisioning the First Super Admin (Trusted Server-Side Process)

There is **no public admin registration page**, and users **cannot** assign themselves an admin role from the browser.

1. Have the designated administrator register a normal account through `/register` and confirm their email in Supabase Auth.
2. Open the **Supabase SQL Editor** (which runs as privileged `postgres`, outside `authenticated` user context) and execute:

```sql
select public.provision_initial_super_admin('admin@yourdomain.com');
```

3. Verify the role change in `public.profiles`:

```sql
select id, email, role, account_status from public.profiles where email = 'admin@yourdomain.com';
```

4. That Super Admin can then sign into `/admin/audit-logs` to provision **Moderator**, **Support Staff**, **Admin**, or additional **Super Admin** accounts safely.

---

## 4. Supabase Auth URL Settings

In Supabase **Authentication → URL Configuration**:
- Set **Site URL** to your production domain (e.g., `https://farfromhome.example.com`).
- Add **Redirect URLs**:
  - `https://farfromhome.example.com/login`
  - `https://farfromhome.example.com/reset-password`

---

## 5. Production Security Checklist

- [ ] `001`–`005` migrations applied and RLS enabled on all tables.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is NOT present in `.env` or client build variables.
- [ ] `.env` is excluded from Git (`.gitignore` / never committed).
- [ ] First Super Admin provisioned via `provision_initial_super_admin(...)`.
- [ ] Student account tested against `/admin` (must receive Restricted Admin Area).
- [ ] Suspended student account tested against `/dashboard` (must see Account Suspended notice).
- [ ] Internal staff ticket notes verified inaccessible to student accounts.
- [ ] Audit log `UPDATE` / `DELETE` confirmed blocked by RLS.

---

## 6. Production Smoke Test Steps

1. Open `/` and confirm landing page images, typography, and Local Preview banner absence (when `.env` is configured).
2. Register a student account, complete onboarding (e.g., Nigeria → India → Lovely Professional University), and confirm `/dashboard` persists arrival checklist state.
3. Visit `/welcome-hub`, `/food-culture`, `/essential-services`, `/community`, `/language`, `/support`, and `/notifications`.
4. Attempt `/admin` as a Student → verify access is denied.
5. Sign in as provisioned Super Admin → verify `/admin`, `/admin/students`, `/admin/content`, `/admin/moderation`, `/admin/support`, `/admin/communities`, `/admin/notifications`, `/admin/analytics`, and `/admin/audit-logs`.

