-- =============================================================================
-- Testowa kopia bazy w schemacie "test" (ten sam projekt Supabase).
-- Gry uruchomione z localhost używają schematu "test" (patrz packages/shared/src/supabase.ts),
-- produkcja dalej używa "public".
-- Wymaga dodania "test" do: Dashboard -> Project Settings -> Data API -> Exposed schemas.
-- Storage (bucket "games") i Edge Function są wspólne dla obu schematów.
-- =============================================================================

create schema if not exists test;
grant usage on schema test to anon, authenticated, service_role;

-- tabele: struktura 1:1 z public (kolumny, defaulty, PK, CHECK, UNIQUE)
create table test.pp_questions (like public.pp_questions including all);
create table test.ms_riddles   (like public.ms_riddles   including all);
create table test.hm_quests    (like public.hm_quests    including all);
create table test.seen_items   (like public.seen_items   including all);

-- dane: migawka produkcji z chwili utworzenia
insert into test.pp_questions select * from public.pp_questions;
insert into test.ms_riddles   select * from public.ms_riddles;
insert into test.hm_quests    select * from public.hm_quests;
insert into test.seen_items   select * from public.seen_items;

-- dostęp (Data API + RLS) - tak samo jak w public
alter table test.pp_questions enable row level security;
alter table test.ms_riddles   enable row level security;
alter table test.hm_quests    enable row level security;
alter table test.seen_items   enable row level security;

grant select         on test.pp_questions, test.ms_riddles, test.hm_quests to anon, authenticated;
grant select, insert on test.seen_items                                   to anon, authenticated;
grant all            on all tables in schema test                          to service_role;

create policy "content is public" on test.pp_questions for select to anon, authenticated using (true);
create policy "content is public" on test.ms_riddles   for select to anon, authenticated using (true);
create policy "content is public" on test.hm_quests    for select to anon, authenticated using (true);
create policy "seen is public"    on test.seen_items   for select to anon, authenticated using (true);
create policy "seen can be added" on test.seen_items   for insert to anon, authenticated with check (true);

-- API: kopie funkcji z public, czytające tabele ze schematu test
create function test.pp_get_questions(
  p_seed   text    default null,
  p_mode   text    default 'classic',
  p_count  integer default 10,
  p_themes text[]  default '{}',
  p_lang   text    default 'pl'
)
returns setof test.pp_questions
language sql
stable
set search_path = ''
as $$
  select q.* from test.pp_questions q
  where lower(p_seed) = 'demo' and q.id in (11, 111)
  union all
  select * from (
    select q.* from test.pp_questions q
    where coalesce(lower(p_seed), '') <> 'demo'
      and q.lang = p_lang
      and (cardinality(p_themes) = 0 or q.themes && p_themes)
      and (p_mode <> 'quiz' or jsonb_array_length(q.answers) = 6)
      and not exists (
        select 1 from test.seen_items s
        where s.game = 'potoczna-potyczka' and s.seed = lower(p_seed) and s.item_id = q.id
      )
    order by random()
    limit p_count + ceil(p_count / 2.0)::integer
  ) fresh;
$$;

create function test.ms_get_riddles(
  p_seed   text    default null,
  p_count  integer default 6,
  p_themes text[]  default '{}'
)
returns setof test.ms_riddles
language plpgsql
stable
set search_path = ''
as $$
declare
  v_found integer;
begin
  if lower(p_seed) = 'demo' then
    return query select r.* from test.ms_riddles r where r.id in (13, 22);
    return;
  end if;

  return query
    select r.* from test.ms_riddles r
    where (case when cardinality(p_themes) = 0 then not ('pl' = any(r.themes)) else r.themes && p_themes end)
      and not exists (
        select 1 from test.seen_items s
        where s.game = 'mainstream' and s.seed = lower(p_seed) and s.item_id = r.id
      )
    order by random()
    limit p_count;

  get diagnostics v_found = row_count;

  if v_found < p_count and cardinality(p_themes) = 0 then
    return query
      select r.* from test.ms_riddles r
      where not ('pl' = any(r.themes))
        and exists (
          select 1 from test.seen_items s
          where s.game = 'mainstream' and s.seed = lower(p_seed) and s.item_id = r.id
        )
      order by random()
      limit p_count - v_found;
  end if;
end;
$$;

create function test.mark_seen(p_game text, p_seed text, p_item_ids integer[])
returns void
language sql
volatile
set search_path = ''
as $$
  insert into test.seen_items (game, seed, item_id)
  select p_game, lower(p_seed), unnest(p_item_ids)
  where coalesce(p_seed, '') <> ''
  on conflict do nothing;
$$;

grant execute on all functions in schema test to anon, authenticated, service_role;
