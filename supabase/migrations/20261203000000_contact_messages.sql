create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  category text,
  urgent boolean,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
-- No policies: only the server's service_role key can read or write.
