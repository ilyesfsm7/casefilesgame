create table if not exists public.case_rooms (
  id uuid primary key default gen_random_uuid(),
  case_id text not null,
  host_user_id uuid not null references auth.users(id) on delete cascade,
  player_count integer not null check (player_count between 4 and 8),
  created_at timestamptz not null default now(),
  status text not null default 'setup'
    check (status in ('setup', 'assignment', 'investigation', 'accusation', 'solution'))
);

create table if not exists public.room_players (
  room_id uuid not null references public.case_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  player_slot integer not null check (player_slot between 1 and 8),
  character_id text not null,
  created_at timestamptz not null default now(),
  primary key (room_id, player_slot),
  unique (room_id, character_id)
);

create table if not exists public.case_cards (
  case_id text not null,
  character_id text not null,
  name jsonb not null,
  public_role jsonb not null,
  public_relation jsonb not null,
  secret_truth jsonb not null,
  is_killer boolean not null default false,
  oath jsonb not null,
  primary key (case_id, character_id)
);

alter table public.case_rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.case_cards enable row level security;

create policy "room members can read their rooms"
on public.case_rooms for select
using (
  host_user_id = auth.uid()
  or exists (
    select 1
    from public.room_players
    where room_players.room_id = case_rooms.id
      and room_players.user_id = auth.uid()
  )
);

create policy "authenticated users can create their own rooms"
on public.case_rooms for insert
with check (host_user_id = auth.uid());

create policy "hosts can update their rooms"
on public.case_rooms for update
using (host_user_id = auth.uid())
with check (host_user_id = auth.uid());

create policy "players can read their membership"
on public.room_players for select
using (
  user_id = auth.uid()
  or exists (
    select 1
    from public.case_rooms
    where case_rooms.id = room_players.room_id
      and case_rooms.host_user_id = auth.uid()
  )
);

create policy "users can join as themselves"
on public.room_players for insert
with check (user_id = auth.uid());

create policy "users can update their own slot claim"
on public.room_players for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

revoke all on public.case_cards from anon, authenticated;

comment on table public.case_cards is
  'Secret card content is never directly readable by clients. The get-player-card Edge Function performs room and phase authorization before release.';
