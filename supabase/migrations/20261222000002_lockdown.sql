-- Wall 1: anon and authenticated hold no privileges on anything in public.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- Wall 2: row-level security with no policies, so even a stray grant shows nothing.
alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.blocked_pairs enable row level security;
alter table public.assignments enable row level security;
alter table public.prompts enable row level security;
alter table public.hints enable row level security;
alter table public.guesses enable row level security;
alter table public.lihams enable row level security;
alter table public.reveal_state enable row level security;
alter table public.past_pairs enable row level security;

-- Only the API server, using the service role, reads and writes.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant execute on functions to service_role;
