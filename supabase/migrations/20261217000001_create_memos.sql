create table public.memos (
  id text primary key default gen_random_uuid()::text,
  title text not null check (btrim(title) <> ''),
  preview text not null,
  category text not null check (category in ('업무', '개인', '아이디어')),
  label text not null check (label in ('blue', 'green', 'orange', 'pink')),
  body jsonb not null check (jsonb_typeof(body) = 'array'),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger memos_set_updated_at
before update on public.memos
for each row execute function public.set_updated_at();

alter table public.memos enable row level security;

revoke all on table public.memos from anon, authenticated;
grant select, insert, update on table public.memos to anon;

-- 로그인 없는 공용 메모장. 삭제는 열지 않는다.
create policy "anon can read memos" on public.memos
  for select to anon using (true);
create policy "anon can create memos" on public.memos
  for insert to anon with check (true);
create policy "anon can update memos" on public.memos
  for update to anon using (true) with check (true);
