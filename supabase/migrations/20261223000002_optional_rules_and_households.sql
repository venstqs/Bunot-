-- No budget is fine: null means "give what you like".
alter table public.rooms alter column budget_php drop not null;
alter table public.rooms add column wishlists boolean not null default true;
-- 0 means the room skips hints and guesses and goes straight from the draw to Reveal Night.
alter table public.rooms drop constraint rooms_hula_days_check;
alter table public.rooms add constraint rooms_hula_days_check check (hula_days between 0 and 14);

-- People with the same number live together and never draw each other.
alter table public.players add column household smallint check (household between 1 and 40);
