-- Recipient lists for the 09:00 report emails, edited by admins from the
-- dashboard (Users tab, Email recipients). A row replaces the default To and
-- Cc lists in lib/alerts/registry.ts for that email; no row = the default.
-- Each entry is a known person key (akbar, luvi, gautam, shadi, mj, mohan,
-- fahad) or an email address. Additive only (Fahad, 7 Dec 2026).
create table if not exists lane_e.alert_recipients (
  kind text primary key,
  to_list text[] not null,
  cc_list text[] not null default '{}',
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table lane_e.alert_recipients enable row level security;
