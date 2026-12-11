-- Password credentials sub-tab (/next/handover/credentials, Fahad 11 Dec 2026).
-- The usernames and passwords stay in the Dental Nation credentials Google
-- Sheet and are read live only after a correct one-time code; nothing secret
-- is stored here. Each row is one view request: who asked, for which login,
-- the hashed code, who was emailed, and whether the login was shown.
-- Additive only.
create table if not exists lane_e.credential_reveals (
  id uuid primary key default gen_random_uuid(),
  row_key text not null,
  label text not null,
  requested_by text not null,
  code_hash text not null,
  notified text[] not null default '{}',
  silent boolean not null default false,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revealed_at timestamptz
);
create index if not exists credential_reveals_created on lane_e.credential_reveals (created_at desc);
alter table lane_e.credential_reveals enable row level security;
