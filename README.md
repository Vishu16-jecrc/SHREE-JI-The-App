# SHREE JI — Bhagavad Gita & Sacred Bhajans

An iOS 18 Apple Music–inspired mobile audio streaming application for **Android** and **iOS** (with an interactive mobile-framed Web preview) for listening to all **18 Adhyayas (701 authentic shlokas)** of the Bhagavad Gita and curated **Devotional Bhajans**, featuring time-synced Sanskrit/Hindi/English shlokas, offline downloads, and continuous background playback.

## Key Features

- **Authentic iOS 18 Audio Experience**
  - Edge-to-edge translucent frosted 5-tab navigation (`Home`, `New`, `Radio`, `Library`, `Search`) with a docked `56px` floating Mini-Player.
  - Collapsing iOS Large Titles (`34px` → `17px`) and full support for **Light Mode** (`#FA243C`) and **True OLED Dark Mode** (`#000000`, `#FA2D48`).
  - Gesture-driven Full-Screen Now Playing sheet with dynamic artwork spring physics and blurred album-art mesh backdrops.
- **Complete 18 Adhyayas & 701 Shlokas**
  - Structured across the three classical *Shatkas* (**Karma Yoga**, **Bhakti Yoga**, **Jnana Yoga**).
  - **Time-Synced Lyrics:** Active Sanskrit shlokas illuminate and auto-scroll in real time; tap any verse to seek directly to its recitation.
  - Instant language toggle: **Sanskrit + English**, **Sanskrit + हिन्दी**, or **Sanskrit Only**.
- **Curated Bhajans & 24/7 Devotional Radio**
  - Browse bhajans by deity (*Krishna, Shiva, Hanuman, Devi*) and *Prahar* / mood (*Morning Aarti, Meditation Flutes, Evening Kirtan, Nidra*).
  - Background audio playback and lock-screen metadata configured via `expo-audio`.
- **Offline-First & Instant Local Search**
  - Download entire Gita chapters for offline listening (`expo-file-system`).
  - Sub-15ms local search across all 701 shlokas by verse number (`2.47`), Sanskrit text, IAST transliteration, Hindi, or English keywords.

## Tech Stack

- **Mobile Framework:** Expo SDK 58 (React Native 0.88, TypeScript, Expo Router)
- **Animations & Gestures:** `react-native-reanimated`, `react-native-gesture-handler`
- **Audio & Background Playback:** `expo-audio` + local acoustic ambient resonance fallback (`assets/audio/*.wav`)
- **UI & Blur:** `expo-blur` (`BlurView` + `BlurTargetView`), `expo-linear-gradient`, `react-native-svg`
- **Offline & State:** `zustand`, `@react-native-async-storage/async-storage`, `expo-file-system`
- **Backend & Scripts:** Supabase PostgreSQL (`scripts/supabase_schema.sql`, `scripts/seed_gita.js`), Whisper alignment pipeline (`scripts/align_audio.py`)

## Getting Started

```bash
# Install dependencies
npm install

# Run interactive live preview (Web mobile frame + QR code for Expo Go on Android/iOS)
npx expo start

# Open Web Preview directly
npx expo start --web

# Typecheck & Lint
npm run typecheck
npm run lint
```

## Database & Audio Pipeline

```bash
# Validate local 18-chapter / 701-shloka dataset
node scripts/seed_gita.js --dry-run

# Seed Supabase (requires SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY)
node scripts/seed_gita.js

# Align chapter audio timestamps with faster-whisper & normalize to -14 LUFS
python scripts/align_audio.py --audio chapter_02.mp3 --chapter 2 --output aligned_ch2.json --normalize-out out/ch2.m4a
```
