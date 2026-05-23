-- supabase/migrations/0008_receipts.sql

create type public.receipt_ocr_status as enum ('pending', 'done', 'failed', 'skipped');

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  storage_path text not null,                  -- e.g. "<household_id>/<receipt_id>.jpg"
  mime_type text,
  ocr_status public.receipt_ocr_status not null default 'pending',
  ocr_raw_text text,
  ocr_parsed jsonb,                            -- { merchant, total_cents, date, confidence }
  ocr_confidence real,                         -- 0..1
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index on public.receipts (household_id, created_at desc);

-- Link a receipt to zero or more transactions (one receipt → many transactions when split)
alter table public.transactions
  add column receipt_id uuid references public.receipts(id) on delete set null;

create index on public.transactions (receipt_id) where receipt_id is not null;

-- RLS
alter table public.receipts enable row level security;

create policy "receipts: members readable"
  on public.receipts for select
  using (household_id in (select public.user_household_ids()));

create policy "receipts: adults writable"
  on public.receipts for insert
  with check (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    ) and uploaded_by = auth.uid()
  );

create policy "receipts: adults updatable"
  on public.receipts for update
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "receipts: adults deletable"
  on public.receipts for delete
  using (
    household_id in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

-- Storage bucket: private 'receipts'
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- Storage policies: object path is "<household_id>/..."; allow members of that household
create policy "receipts-storage: members read"
  on storage.objects for select
  using (
    bucket_id = 'receipts'
    and (split_part(name, '/', 1))::uuid in (select public.user_household_ids())
  );

create policy "receipts-storage: adults write"
  on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and (split_part(name, '/', 1))::uuid in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );

create policy "receipts-storage: adults delete"
  on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and (split_part(name, '/', 1))::uuid in (
      select household_id from public.household_members
      where user_id = auth.uid() and role in ('owner', 'adult')
    )
  );
