-- Opcje ekranów konfiguracyjnych: unikatowe seedy danej gry oraz unikatowe motywy pytań/zagadek.
-- Tworzone w public i test (baza testowa dla localhost).

create function public.get_seeds(p_game text)
returns setof text language sql stable set search_path = ''
as $$ select distinct seed from public.seen_items where game = p_game order by seed; $$;

create function public.pp_get_themes()
returns setof text language sql stable set search_path = ''
as $$ select distinct t from public.pp_questions, unnest(themes) t order by t; $$;

create function public.ms_get_themes()
returns setof text language sql stable set search_path = ''
as $$ select distinct t from public.ms_riddles, unnest(themes) t order by t; $$;

create function test.get_seeds(p_game text)
returns setof text language sql stable set search_path = ''
as $$ select distinct seed from test.seen_items where game = p_game order by seed; $$;

create function test.pp_get_themes()
returns setof text language sql stable set search_path = ''
as $$ select distinct t from test.pp_questions, unnest(themes) t order by t; $$;

create function test.ms_get_themes()
returns setof text language sql stable set search_path = ''
as $$ select distinct t from test.ms_riddles, unnest(themes) t order by t; $$;

grant execute on function public.get_seeds(text), public.pp_get_themes(), public.ms_get_themes(),
                          test.get_seeds(text),   test.pp_get_themes(),   test.ms_get_themes()
  to anon, authenticated, service_role;
