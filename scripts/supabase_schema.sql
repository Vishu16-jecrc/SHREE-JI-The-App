-- SHREE JI — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor before executing `node scripts/seed_gita.js`

create table if not exists public.chapters (
  chapter_number integer primary key,
  id text not null unique,
  shatka text not null check (shatka in ('karma', 'bhakti', 'jnana')),
  name_sanskrit text not null,
  name_transliterated text not null,
  name_translation text not null,
  name_meaning text not null,
  summary_english text not null,
  summary_hindi text not null,
  verses_count integer not null,
  duration_ms integer not null,
  gradient_colors text[] not null,
  accent_color text not null,
  reciter text not null
);

create table if not exists public.shlokas (
  id text primary key, -- e.g. '2.47'
  chapter_number integer not null references public.chapters(chapter_number) on delete cascade,
  verse_number integer not null,
  speaker text not null,
  sanskrit text not null,
  transliteration text not null,
  word_meanings text not null,
  english text not null,
  hindi text not null,
  start_time_ms integer not null,
  end_time_ms integer not null,
  duration_ms integer not null,
  audio_url text not null,
  unique (chapter_number, verse_number)
);

create index if not exists idx_shlokas_chapter on public.shlokas(chapter_number, verse_number);
create index if not exists idx_shlokas_search on public.shlokas using gin (
  to_tsvector('english', english || ' ' || transliteration)
);

alter table public.chapters enable row level security;
alter table public.shlokas enable row level security;

create policy "Public read access for chapters"
  on public.chapters for select using (true);

create policy "Public read access for shlokas"
  on public.shlokas for select using (true);
