-- ============================================================================
-- Agent Hub v1.3.0 — Supabase schema
-- Per-user cloud state for the passwordless (Email OTP) account system.
--
-- What this file creates:
--   1. public.user_hub_states  — one JSON state row per user (agents, tasks,
--                                 settings), keyed by auth.users.id.
--   2. An updated_at trigger   — keeps updated_at fresh on every write.
--   3. Strict Row Level Security (RLS) — every signed-in user can only read
--      and write their own row (auth.uid() = user_id). Anonymous access is
--      revoked entirely.
--
-- Safe to run more than once (idempotent). Contains NO personal data,
-- NO secrets and NO API keys. Run it in:
--   Supabase Dashboard → SQL Editor → New query → paste → Run.
-- ============================================================================

create table if not exists public.user_hub_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.user_hub_states is 'Agent Hub: per-user app state (agents, tasks, settings) as JSON. Isolated per auth.uid() by RLS.';
comment on column public.user_hub_states.user_id is 'Owner of the state row (auth.users.id). Must equal auth.uid().';
comment on column public.user_hub_states.state is 'Agent Hub state JSON: { app, version, schema, exported_at, agents, tasks, settings }.';
comment on column public.user_hub_states.updated_at is 'Last write time (maintained by trigger set_user_hub_states_updated_at).';

-- ----------------------------------------------------------------------------
-- updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_user_hub_states_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_user_hub_states_updated_at on public.user_hub_states;

create trigger trg_user_hub_states_updated_at
  before update on public.user_hub_states
  for each row
  execute function public.set_user_hub_states_updated_at();

-- ----------------------------------------------------------------------------
-- Privileges: only authenticated users may touch this table; anon gets nothing.
-- ----------------------------------------------------------------------------
revoke all on table public.user_hub_states from anon;
revoke all on table public.user_hub_states from public;
grant select, insert, update, delete on table public.user_hub_states to authenticated;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) — strict per-user isolation
-- ----------------------------------------------------------------------------
alter table public.user_hub_states enable row level security;
-- Note: FORCE ROW LEVEL SECURITY is intentionally not used so the Supabase
-- Table Editor (postgres owner role, never exposed to clients) can still
-- inspect rows; every public API role (anon / authenticated) is fully subject
-- to the policies below, and anon has no privileges at all.

drop policy if exists "user_hub_states_select_own" on public.user_hub_states;
create policy "user_hub_states_select_own"
  on public.user_hub_states
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_hub_states_insert_own" on public.user_hub_states;
create policy "user_hub_states_insert_own"
  on public.user_hub_states
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_hub_states_update_own" on public.user_hub_states;
create policy "user_hub_states_update_own"
  on public.user_hub_states
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_hub_states_delete_own" on public.user_hub_states;
create policy "user_hub_states_delete_own"
  on public.user_hub_states
  for delete
  to authenticated
  using (auth.uid() = user_id);
