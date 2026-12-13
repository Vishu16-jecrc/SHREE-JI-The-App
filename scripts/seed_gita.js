/**
 * SHREE JI — Supabase Seeder Script
 * Populates 18 Bhagavad Gita chapters and 701 shlokas into Supabase PostgreSQL.
 *
 * Usage:
 *   node scripts/seed_gita.js --dry-run
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed_gita.js
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const CHAPTERS_PATH = path.resolve(__dirname, '../src/data/gitaChapters.json');
const SHLOKAS_PATH = path.resolve(__dirname, '../src/data/gitaShlokas.json');

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const chapters = JSON.parse(fs.readFileSync(CHAPTERS_PATH, 'utf8'));
  const shlokas = JSON.parse(fs.readFileSync(SHLOKAS_PATH, 'utf8'));

  console.log(`Loaded ${chapters.length} chapters and ${shlokas.length} shlokas.`);

  const chapterRows = chapters.map((c) => ({
    chapter_number: c.chapterNumber,
    id: c.id,
    shatka: c.shatka,
    name_sanskrit: c.nameSanskrit,
    name_transliterated: c.nameTransliterated,
    name_translation: c.nameTranslation,
    name_meaning: c.nameMeaning,
    summary_english: c.summaryEnglish,
    summary_hindi: c.summaryHindi,
    verses_count: c.versesCount,
    duration_ms: c.durationMs,
    gradient_colors: c.gradientColors,
    accent_color: c.accentColor,
    reciter: c.reciter,
  }));

  const shlokaRows = shlokas.map((s) => ({
    id: s.id,
    chapter_number: s.chapterNumber,
    verse_number: s.verseNumber,
    speaker: s.speaker,
    sanskrit: s.sanskrit,
    transliteration: s.transliteration,
    word_meanings: s.wordMeanings,
    english: s.english,
    hindi: s.hindi,
    start_time_ms: s.startTimeMs,
    end_time_ms: s.endTimeMs,
    duration_ms: s.durationMs,
    audio_url: s.audioUrl,
  }));

  if (dryRun) {
    console.log('Dry-run validation passed:');
    console.log(`  Sample Chapter: ${chapterRows[1].chapter_number} - ${chapterRows[1].name_translation}`);
    const sample247 = shlokaRows.find((r) => r.id === '2.47');
    console.log(`  Sample Shloka 2.47: ${sample247 ? 'OK' : 'MISSING'}`);
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Run with --dry-run to validate data locally.'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { error: chError } = await supabase
    .from('chapters')
    .upsert(chapterRows, { onConflict: 'chapter_number' });

  if (chError) {
    throw chError;
  }
  console.log(`Upserted ${chapterRows.length} chapters.`);

  const BATCH_SIZE = 100;
  for (let i = 0; i < shlokaRows.length; i += BATCH_SIZE) {
    const batch = shlokaRows.slice(i, i + BATCH_SIZE);
    const { error: slError } = await supabase
      .from('shlokas')
      .upsert(batch, { onConflict: 'id' });
    if (slError) {
      throw slError;
    }
    console.log(`Upserted shlokas ${i + 1}..${i + batch.length}`);
  }

  console.log('Seeding complete.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
