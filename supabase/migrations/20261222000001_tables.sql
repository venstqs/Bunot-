-- Bunot! schema v1. Read docs/CONTRACT.md first.
-- Composite foreign keys keep every row inside one room.

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJKMNP-Z]{5}$'),
  name text not null check (char_length(name) between 1 and 80),
  budget_php integer not null check (budget_php between 1 and 1000000),
  exchange_date date not null,
  hula_days smallint not null default 5 check (hula_days between 1 and 14),
  -- 0 until Hula Week opens; only the daily job moves it.
  hula_day smallint not null default 0,
  status text not null default 'setup'
    check (status in ('setup', 'joining', 'drawn', 'hula', 'reveal', 'done')),
  timezone text not null default 'Asia/Manila',
  -- Same value for one family's rooms across years; null when there is no history.
  group_key uuid,
  created_at timestamptz not null default now(),
  delete_after timestamptz not null,
  check (hula_day between 0 and hula_days)
);
create index rooms_delete_after_idx on public.rooms (delete_after);
create index rooms_active_idx on public.rooms (status) where status in ('drawn', 'hula');

create table public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  pin_hash text,
  is_organizer boolean not null default false,
  is_kid boolean not null default false,
  managed_by uuid,
  failed_pin_count smallint not null default 0 check (failed_pin_count >= 0),
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  unique (room_id, id),
  foreign key (room_id, managed_by) references public.players (room_id, id)
    on delete set null (managed_by),
  check (managed_by is distinct from id)
);
create unique index players_name_idx on public.players (room_id, lower(display_name));
create unique index players_one_organizer_idx on public.players (room_id) where is_organizer;

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  note text check (char_length(note) <= 200),
  url text check (char_length(url) <= 500 and url ~* '^https?://'),
  position smallint not null check (position between 1 and 3),
  unique (player_id, position)
);

create table public.blocked_pairs (
  room_id uuid not null references public.rooms (id) on delete cascade,
  player_a uuid not null,
  player_b uuid not null,
  primary key (room_id, player_a, player_b),
  -- Stored in one direction only, so a pair cannot be listed twice.
  check (player_a < player_b),
  foreign key (room_id, player_a) references public.players (room_id, id) on delete cascade,
  foreign key (room_id, player_b) references public.players (room_id, id) on delete cascade
);

-- From here on, player keys do not cascade: a player cannot be removed after the draw.
create table public.assignments (
  room_id uuid not null references public.rooms (id) on delete cascade,
  giver_id uuid not null,
  receiver_id uuid not null,
  revealed_at timestamptz,
  primary key (room_id, giver_id),
  unique (room_id, receiver_id),
  unique (room_id, giver_id, receiver_id),
  check (giver_id <> receiver_id),
  foreign key (room_id, giver_id) references public.players (room_id, id),
  foreign key (room_id, receiver_id) references public.players (room_id, id)
);

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  text_en text not null,
  text_tl text not null,
  active boolean not null default true
);

create table public.hints (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  giver_id uuid not null,
  receiver_id uuid not null,
  day smallint not null check (day between 1 and 14),
  prompt_id uuid references public.prompts (id),
  text text not null check (char_length(text) between 1 and 140),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (room_id, giver_id, day),
  foreign key (room_id, giver_id, receiver_id)
    references public.assignments (room_id, giver_id, receiver_id)
);
create index hints_receiver_idx on public.hints (room_id, receiver_id);

create table public.guesses (
  room_id uuid not null references public.rooms (id) on delete cascade,
  guesser_id uuid not null,
  guessed_santa_id uuid not null,
  day smallint not null check (day between 1 and 14),
  created_at timestamptz not null default now(),
  primary key (room_id, guesser_id, day),
  check (guesser_id <> guessed_santa_id),
  foreign key (room_id, guesser_id) references public.players (room_id, id),
  foreign key (room_id, guessed_santa_id) references public.players (room_id, id)
);

create table public.lihams (
  room_id uuid not null references public.rooms (id) on delete cascade,
  giver_id uuid not null,
  receiver_id uuid not null,
  text text not null check (char_length(text) between 1 and 2000),
  updated_at timestamptz not null default now(),
  primary key (room_id, giver_id),
  foreign key (room_id, giver_id, receiver_id)
    references public.assignments (room_id, giver_id, receiver_id)
);

create table public.reveal_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  -- SECRET: this is the gift chain. Never send it to any client.
  player_order uuid[] not null,
  position smallint not null default 0 check (position >= 0),
  step text not null default 'guess' check (step in ('guess', 'santa', 'liham')),
  check (position < cardinality(player_order))
);

-- Survives room deletion, so it holds keyed hashes of names, never names or player ids
-- (player ids are new every year and could not match anyway).
create table public.past_pairs (
  group_key uuid not null,
  year smallint not null,
  giver_key text not null,
  receiver_key text not null,
  primary key (group_key, year, giver_key)
);
