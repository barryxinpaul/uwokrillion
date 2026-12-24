-- Up the Hill: real answer counts, rate limits and refused guesses.
-- Paste this whole file into the Supabase SQL editor and run it. Safe to run twice.
-- Only the server talks to these tables, using the secret key. Browsers never do:
-- row level security is on with no policies, so the public key can't read or write.

create table if not exists public.hill_answers (
  walk       integer     not null check (walk > 0),
  prompt_id  text        not null check (length(prompt_id) <= 80),
  player     text        not null check (length(player) = 64), -- a keyed hash, never the cookie
  answer_id  text        not null check (length(answer_id) <= 80),
  created_at timestamptz not null default now(),
  primary key (walk, prompt_id, player) -- one counted answer per player per question
);
create index if not exists hill_answers_created on public.hill_answers (created_at);

create table if not exists public.hill_counts (
  walk      integer not null,
  prompt_id text    not null,
  answer_id text    not null,
  n         integer not null default 0,
  primary key (walk, prompt_id, answer_id)
);

create table if not exists public.hill_misses (
  prompt_id text        not null,
  guess     text        not null check (length(guess) <= 60),
  n         integer     not null default 1,
  last_seen timestamptz not null default now(),
  primary key (prompt_id, guess)
);

create table if not exists public.hill_hits (
  key          text        not null,
  window_start timestamptz not null,
  n            integer     not null default 1,
  primary key (key, window_start)
);

alter table public.hill_answers enable row level security;
alter table public.hill_counts  enable row level security;
alter table public.hill_misses  enable row level security;
alter table public.hill_hits    enable row level security;

-- How many gave this answer, and how many answered at all.
create or replace function public.hill_count(p_walk integer, p_prompt text, p_answer text)
returns table (same integer, total integer)
language sql stable set search_path = '' as $$
  select coalesce(sum(n) filter (where answer_id = p_answer), 0)::integer,
         coalesce(sum(n), 0)::integer
  from public.hill_counts where walk = p_walk and prompt_id = p_prompt
$$;

-- Counts a player's first answer to a question, then returns the counts.
create or replace function public.hill_record(p_walk integer, p_prompt text, p_answer text, p_player text)
returns table (same integer, total integer)
language plpgsql set search_path = '' as $$
begin
  insert into public.hill_answers (walk, prompt_id, answer_id, player)
  values (p_walk, p_prompt, p_answer, p_player)
  on conflict do nothing;
  if found then
    insert into public.hill_counts as c (walk, prompt_id, answer_id, n)
    values (p_walk, p_prompt, p_answer, 1)
    on conflict (walk, prompt_id, answer_id) do update set n = c.n + 1;
  end if;
  return query select * from public.hill_count(p_walk, p_prompt, p_answer);
end $$;

-- Keeps refused guesses so the question writer can spot right answers we missed.
-- At most 500 different guesses a question, so nobody can fill the table.
create or replace function public.hill_miss(p_prompt text, p_guess text)
returns void language plpgsql set search_path = '' as $$
begin
  update public.hill_misses set n = n + 1, last_seen = now()
  where prompt_id = p_prompt and guess = left(p_guess, 60);
  if not found and (select count(*) from public.hill_misses where prompt_id = p_prompt) < 500 then
    insert into public.hill_misses (prompt_id, guess) values (p_prompt, left(p_guess, 60))
    on conflict (prompt_id, guess) do update set n = public.hill_misses.n + 1, last_seen = now();
  end if;
end $$;

-- True while a key is under its limit for the current window.
create or replace function public.hill_hit(p_key text, p_limit integer, p_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_seconds) * p_seconds);
  c integer;
begin
  insert into public.hill_hits as h (key, window_start) values (p_key, w)
  on conflict (key, window_start) do update set n = h.n + 1
  returning h.n into c;
  return c <= p_limit;
end $$;

-- Deletes old rate limit rows, and who-answered rows after 30 days. The counts stay.
create or replace function public.hill_tidy()
returns void language sql set search_path = '' as $$
  delete from public.hill_hits where window_start < now() - interval '1 day';
  delete from public.hill_answers where created_at < now() - interval '30 days';
$$;

revoke all on public.hill_answers, public.hill_counts, public.hill_misses, public.hill_hits from public, anon, authenticated;
revoke all on function public.hill_count(integer, text, text) from public, anon, authenticated;
revoke all on function public.hill_record(integer, text, text, text) from public, anon, authenticated;
revoke all on function public.hill_miss(text, text) from public, anon, authenticated;
revoke all on function public.hill_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.hill_tidy() from public, anon, authenticated;
grant select, insert, update, delete on public.hill_answers, public.hill_counts, public.hill_misses, public.hill_hits to service_role;
grant execute on function public.hill_count(integer, text, text), public.hill_record(integer, text, text, text),
  public.hill_miss(text, text), public.hill_hit(text, integer, integer), public.hill_tidy() to service_role;
