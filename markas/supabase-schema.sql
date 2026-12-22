-- MARKAS GUA · SUPABASE COMMUNITY VOTING
-- Run this whole file in Supabase Dashboard > SQL Editor.
create table if not exists public.community_polls (
  id text primary key,
  question text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 8),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.community_votes (
  id bigint generated always as identity primary key,
  poll_id text not null references public.community_polls(id) on delete cascade,
  option_index integer not null,
  voter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint one_vote_per_poll unique (poll_id, voter_id)
);

alter table public.community_polls enable row level security;
alter table public.community_votes enable row level security;

drop policy if exists "Anyone can read active polls" on public.community_polls;
create policy "Anyone can read active polls" on public.community_polls
for select to anon, authenticated using (active = true);

drop policy if exists "Voters can read own vote" on public.community_votes;
create policy "Voters can read own vote" on public.community_votes
for select to authenticated using (voter_id = auth.uid());

drop policy if exists "Voters can submit one own vote" on public.community_votes;
create policy "Voters can submit one own vote" on public.community_votes
for insert to authenticated with check (
  voter_id = auth.uid()
  and exists (
    select 1 from public.community_polls p
    where p.id = poll_id and p.active = true
      and option_index >= 0 and option_index < jsonb_array_length(p.options)
  )
);

create or replace function public.community_poll_results(p_poll_id text)
returns table(option_index integer, vote_count bigint)
language sql
security definer
set search_path = public
as $$
  select v.option_index, count(*)::bigint
  from public.community_votes v
  join public.community_polls p on p.id = v.poll_id and p.active = true
  where v.poll_id = p_poll_id
  group by v.option_index
  order by v.option_index;
$$;
grant execute on function public.community_poll_results(text) to anon, authenticated;

-- Initial sample poll. Replace its text/options in this row after setup.
insert into public.community_polls (id, question, options, active)
values ('game-next-release', 'Game apa yang ingin kamu lihat berikutnya?', '["Simulator","Adventure","Casual"]'::jsonb, true)
on conflict (id) do nothing;

-- Enable Realtime for live result refresh (Dashboard > Database > Replication may also be used).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'community_votes'
  ) then
    alter publication supabase_realtime add table public.community_votes;
  end if;
end $$;
