-- Optional manual setup for the public agency's Contacts table.
-- Review existing staff policies and grants before running on a live database.
begin;
create table if not exists public."Contacts" (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  company text,
  subject text not null,
  message text not null
);

alter table public."Contacts" enable row level security;
revoke all on table public."Contacts" from public, anon;
grant insert (name, email, company, subject, message) on public."Contacts" to anon;

drop policy if exists "agency enquiry insert" on public."Contacts";
create policy "agency enquiry insert" on public."Contacts"
  for insert to anon
  with check (
    char_length(trim(name)) between 1 and 120
    and char_length(trim(email)) between 3 and 254
    and (company is null or char_length(company) <= 160)
    and char_length(trim(subject)) between 1 and 200
    and char_length(trim(message)) between 1 and 3000
  );
commit;
