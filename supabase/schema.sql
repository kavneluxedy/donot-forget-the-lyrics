-- Réglage synchro communautaire + signalements. À exécuter une fois dans l'éditeur SQL Supabase.
--
-- Remettre un titre corrigé en jeu (l'historique des signalements reste) :
--   update sync_flags set resolved_at = now(), note = 'vidéo remplacée' where song_id = '<id youtube>' and resolved_at is null;

create table if not exists sync_votes (
  song_id text not null check (char_length(song_id) between 5 and 20),
  voter uuid not null,
  "offset" real not null check ("offset" between -10 and 10),
  updated_at timestamptz not null default now(),
  primary key (song_id, voter)
);

create table if not exists sync_flags (
  id bigserial primary key,
  song_id text not null check (char_length(song_id) between 5 and 20),
  voter uuid not null,
  title text not null check (char_length(title) <= 200),
  artist text not null check (char_length(artist) <= 200),
  "offset" real,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  note text,
  unique (song_id, voter)
);

alter table sync_votes enable row level security;
alter table sync_flags enable row level security;
-- Aucune policy : anon ne lit ni n'écrit les tables directement.

create or replace view song_sync as
select coalesce(v.song_id, f.song_id) as song_id,
       v.median_offset, coalesce(v.votes, 0) as votes, coalesce(f.open_flags, 0) as open_flags
from (select song_id, percentile_cont(0.5) within group (order by "offset")::real as median_offset, count(*)::int as votes
        from sync_votes group by song_id) v
full join (select song_id, count(*)::int as open_flags from sync_flags where resolved_at is null group by song_id) f
  on f.song_id = v.song_id;

create or replace view flag_log as
select song_id, title, artist, "offset", created_at, resolved_at, note from sync_flags;

create or replace function vote_offset(p_song text, p_voter uuid, p_offset real) returns void
language sql security definer set search_path = public as $$
  insert into sync_votes (song_id, voter, "offset") values (p_song, p_voter, p_offset)
  on conflict (song_id, voter) do update set "offset" = excluded."offset", updated_at = now();
$$;

create or replace function flag_song(p_song text, p_voter uuid, p_title text, p_artist text, p_offset real) returns void
language sql security definer set search_path = public as $$
  insert into sync_flags (song_id, voter, title, artist, "offset") values (p_song, p_voter, p_title, p_artist, p_offset)
  on conflict (song_id, voter) do nothing;
$$;

-- Les vues s'exécutent avec les droits de leur propriétaire : elles contournent la RLS des tables.
grant select on song_sync, flag_log to anon;
grant execute on function vote_offset(text, uuid, real), flag_song(text, uuid, text, text, real) to anon;
