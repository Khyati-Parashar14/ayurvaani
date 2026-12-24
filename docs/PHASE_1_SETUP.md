# Phase 1 — Foundation & Supabase Setup Guide

Complete these steps once to finish Phase 1 (takes ~15 minutes).

## Checklist

- [ ] **1. Create Supabase Project**
  1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
  2. Name it `ayurvaani`, choose a strong database password, and select the nearest region (e.g., `ap-south-1` Mumbai).
- [ ] **2. Run the Database Schema**
  1. Open **SQL Editor → New Query**.
  2. Paste the entire contents of [`supabase/schema.sql`](../supabase/schema.sql).
  3. Click **Run** — confirm it reports **Success. No rows returned.**
  4. This creates:
     - Enums: `user_role`, `approval_status`, `encounter_status`
     - Tables: `profiles`, `encounters`, `medical_reports`
     - Indexes for fast role, approval, and encounter lookups
     - `updated_at` triggers and `handle_new_user()` signup trigger
     - Row Level Security (RLS) policies on all 3 tables
     - Private storage bucket `medical-reports` (10 MB max; PDF/PNG/JPEG)
- [ ] **3. Create Synthetic Demo Accounts** (Authentication → Users → Add User)
  - `admin@ayurvaani.demo` (Password: choose a strong demo password)
  - `patient.demo@ayurvaani.test`
  - `doctor.demo@ayurvaani.test`
  - Check **Auto Confirm User** for convenience during the interview demo.
- [ ] **4. Promote Admin Account & Verify**
  1. Open **SQL Editor → New Query**.
  2. Run the snippets in [`supabase/verify_and_seed.sql`](../supabase/verify_and_seed.sql).
  3. Confirm:
     - `profiles`, `encounters`, `medical_reports` all show `rowsecurity = true`.
     - `medical-reports` bucket shows `public = false`.
     - `admin@ayurvaani.demo` has `role = 'admin'` and `approval_status = 'approved'`.
- [ ] **5. Get API Keys & Create `.env`**
  1. Copy `.env.example` to `.env`.
  2. In Supabase, go to **Project Settings → API** and fill in:
     - `SUPABASE_URL` & `PUBLIC_SUPABASE_URL`
     - `SUPABASE_ANON_KEY` & `PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY` (**backend only!**)
  3. Create a free API key at [Google AI Studio](https://aistudio.google.com/) and set `GEMINI_API_KEY`.
- [ ] **6. Configure Auth Redirect URLs (for Password Recovery)**
  1. In Supabase, go to **Authentication → URL Configuration**.
  2. Set **Site URL** to `http://localhost:3000`.
  3. Add `http://localhost:3000/**` to **Redirect URLs**.

## Security Notes
- Self-signup **cannot** assign the `admin` role — the `handle_new_user()` trigger forces unknown/admin requests to `patient`.
- Doctors signing up via the UI automatically start with `approval_status = 'pending'` and cannot read patient records until an Admin approves them.
- `profiles_update_own_safe` RLS policy prevents users from escalating their own `role` or `approval_status`.
