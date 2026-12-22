-- Counts requests per caller in fixed windows. Keys are keyed hashes, never raw IP addresses.
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);
create index rate_limits_window_idx on public.rate_limits (window_start);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

insert into public.prompts (text_en, text_tl) values
  ('Share something you both like.', 'Magbigay ng bagay na pareho n''yong gusto.'),
  ('Describe yourself as a snack.', 'Kung merienda ka, ano ka at bakit?'),
  ('Hint at your favorite song.', 'Mag-hint tungkol sa paborito mong kanta.'),
  ('Recall a moment you shared.', 'Mag-share ng moment na magkasama kayo.'),
  ('What are you always first to do at a family party?', 'Ano ang lagi mong inuuna sa family party?'),
  ('Describe your morning in five words.', 'Ilarawan ang umaga mo sa limang salita.'),
  ('What dish would everyone miss if you did not bring it?', 'Anong handa ang hahanapin nila kapag hindi mo dinala?'),
  ('Name something you can never find when you need it.', 'Ano ang hindi mo mahanap kapag kailangan mo?'),
  ('What would your ringtone say about you?', 'Ano ang sinasabi ng ringtone mo tungkol sa iyo?'),
  ('Describe yourself as a kind of weather.', 'Kung panahon ka, anong klase ka?'),
  ('What is your go-to karaoke move?', 'Ano ang galawan mo sa karaoke?'),
  ('Hint at a place you have both been.', 'Mag-hint tungkol sa lugar na napuntahan n''yo pareho.'),
  ('What did you want to be when you were ten?', 'Ano ang gusto mong maging noong sampung taon ka?'),
  ('Share a small habit nobody has noticed yet.', 'Mag-share ng maliit na ugali na wala pang nakapansin.'),
  ('If you were a party game, which one?', 'Kung laro ka sa party, ano ka?'),
  ('What is always in your bag or pockets?', 'Ano ang laging nasa bag o bulsa mo?'),
  ('Describe your cooking in one honest sentence.', 'Ilarawan ang luto mo sa isang tapat na pangungusap.'),
  ('What makes you laugh every single time?', 'Ano ang laging nagpapatawa sa iyo?'),
  ('Hint at where you sit at the dinner table.', 'Mag-hint kung saan ka umuupo sa hapag.'),
  ('Describe yourself as a kind of vehicle.', 'Kung sasakyan ka, ano ka?'),
  ('Name a show you would watch again tonight.', 'Anong palabas ang papanoorin mo ulit mamaya?'),
  ('Give your biggest hint yet!', 'Ibigay na ang pinakamalaking hint!');
