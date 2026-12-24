-- ==============================================================================
-- AyurVaani — AI-Assisted Healthcare Platform
-- Phase 1: Supabase PostgreSQL Schema, Triggers, RLS & Storage Policies
-- Run this entire script once in: Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extensions
-- ------------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 2. Custom Enums
-- ------------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('patient', 'doctor', 'admin');
exception when duplicate_object then null;
end $$;s

do $$ begin
  create type public.approval_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.encounter_status as enum ('submitted', 'summarized', 'reviewed');
exception when duplicate_object then null;
end $$;

-- ------------------------------------------------------------------------------
-- 3. Tables
-- ------------------------------------------------------------------------------

-- 3.1 Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role public.user_role not null default 'patient',
  approval_status public.approval_status not null default 'approved',
  phone text,
  date_of_birth date,
  gender text,
  -- Patient medical profile fields
  medical_history text not null default '',
  allergies text not null default '',
  current_medications text not null default '',
  -- Doctor verification fields
  specialization text,
  license_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.2 Encounters (Patient symptom intake submissions)
create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  assigned_doctor_id uuid references public.profiles(id) on delete set null,
  chief_complaint text not null,
  symptoms_text text not null,
  symptom_duration text,
  severity integer check (severity between 1 and 10),
  input_language text not null default 'en-IN',
  input_method text not null default 'text' check (input_method in ('text', 'voice', 'mixed')),
  status public.encounter_status not null default 'submitted',
  -- AI-assisted documentation summary (NOT a diagnosis)
  ai_summary jsonb,
  ai_generated_at timestamptz,
  -- Doctor review fields
  doctor_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.3 Medical Reports (Metadata referencing private Supabase Storage)
create table if not exists public.medical_reports (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  patient_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  uploaded_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 4. Indexes
-- ------------------------------------------------------------------------------
create index if not exists idx_profiles_role_approval on public.profiles(role, approval_status);
create index if not exists idx_encounters_patient on public.encounters(patient_id, created_at desc);
create index if not exists idx_encounters_doctor on public.encounters(assigned_doctor_id);
create index if not exists idx_encounters_status on public.encounters(status);
create index if not exists idx_reports_encounter on public.medical_reports(encounter_id);
create index if not exists idx_reports_patient on public.medical_reports(patient_id);

-- ------------------------------------------------------------------------------
-- 5. Utility Triggers (updated_at)
-- ------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_encounters_updated_at on public.encounters;
create trigger trg_encounters_updated_at
  before update on public.encounters
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 6. Auto-Create Profile on Supabase Auth Signup
--    - Blocks self-signup as 'admin' (falls back to 'patient')
--    - Automatically sets 'doctor' accounts to approval_status = 'pending'
-- ------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  requested_role_text text := lower(coalesce(new.raw_user_meta_data->>'role', 'patient'));
  safe_role public.user_role := 'patient';
begin
  if requested_role_text = 'doctor' then
    safe_role := 'doctor';
  else
    safe_role := 'patient';
  end if;

  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    approval_status,
    specialization,
    license_number
  )
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    safe_role,
    case when safe_role = 'doctor' then 'pending'::public.approval_status else 'approved'::public.approval_status end,
    nullif(trim(new.raw_user_meta_data->>'specialization'), ''),
    nullif(trim(new.raw_user_meta_data->>'license_number'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 7. Security Helper Functions (for RLS)
-- ------------------------------------------------------------------------------
create or replace function public.is_approved_doctor()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'doctor'
      and approval_status = 'approved'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- ------------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.encounters enable row level security;
alter table public.medical_reports enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_authorized" on public.profiles;
create policy "profiles_select_authorized" on public.profiles
  for select using (
    id = auth.uid()
    or public.is_admin()
    or public.is_approved_doctor()
  );

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and approval_status = (select p.approval_status from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin());

-- Encounters policies
drop policy if exists "encounters_patient_select" on public.encounters;
create policy "encounters_patient_select" on public.encounters
  for select using (patient_id = auth.uid());

drop policy if exists "encounters_patient_insert" on public.encounters;
create policy "encounters_patient_insert" on public.encounters
  for insert with check (patient_id = auth.uid());

drop policy if exists "encounters_patient_update" on public.encounters;
create policy "encounters_patient_update" on public.encounters
  for update using (patient_id = auth.uid())
  with check (patient_id = auth.uid());

drop policy if exists "encounters_doctor_select" on public.encounters;
create policy "encounters_doctor_select" on public.encounters
  for select using (public.is_approved_doctor());

drop policy if exists "encounters_doctor_update" on public.encounters;
create policy "encounters_doctor_update" on public.encounters
  for update using (public.is_approved_doctor());

drop policy if exists "encounters_admin_select" on public.encounters;
create policy "encounters_admin_select" on public.encounters
  for select using (public.is_admin());

-- Medical Reports policies
drop policy if exists "reports_patient_all" on public.medical_reports;
create policy "reports_patient_all" on public.medical_reports
  for all using (patient_id = auth.uid())
  with check (patient_id = auth.uid());

drop policy if exists "reports_doctor_select" on public.medical_reports;
create policy "reports_doctor_select" on public.medical_reports
  for select using (public.is_approved_doctor());

drop policy if exists "reports_admin_select" on public.medical_reports;
create policy "reports_admin_select" on public.medical_reports
  for select using (public.is_admin());

-- ------------------------------------------------------------------------------
-- 9. Private Storage Bucket for Medical Reports
--    Storage access is strictly private; NestJS generates short-lived signed URLs.
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'medical-reports',
  'medical-reports',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg'];
