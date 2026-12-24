-- ==============================================================================
-- AyurVaani — Helper SQL for Admin Promotion & Phase 1 Verification
-- Run these snippets individually in Supabase SQL Editor as needed.
-- ==============================================================================

-- 1. Promote an existing signed-up user to Administrator
-- (First create the user in Authentication -> Users -> Add User,
--  e.g. admin@ayurvaani.demo)
update public.profiles
set role = 'admin',
    approval_status = 'approved',
    full_name = 'AyurVaani Admin'
where email = 'admin@ayurvaani.demo';

-- 2. Verify tables and RLS status
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'encounters', 'medical_reports')
order by tablename;

-- 3. Verify private storage bucket
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'medical-reports';

-- 4. Inspect current profiles
select id, email, full_name, role, approval_status, specialization, created_at
from public.profiles
order by created_at desc;
