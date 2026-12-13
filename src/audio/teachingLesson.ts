import type { LyricsLanguageMode, SyncedLyricLine } from '../data/types';

export interface TeachingLine {
  lineIndex: number;
  sanskritLine: string;
  explanationEn: string;
  explanationHi: string;
  isSpeakerIntro: boolean;
}

const SPEAKER_PREFIXES: {
  sanskritMatch: RegExp;
  enSpeaker: string;
  hiSpeaker: string;
  enPrefixStrip: RegExp;
  hiPrefixStrip: RegExp;
}[] = [
  {
    sanskritMatch: /श्रीभगवानुवाच|भगवानुवाच/,
    enSpeaker: 'Lord Shri Krishna said.',
    hiSpeaker: 'श्री भगवान बोले।',
    enPrefixStrip: /^(the\s+)?(blessed|supreme)?\s*(lord|bhagav[aā]n)?\s*(śr[iī]|shri|sr[iī])?\s*(k[rṛ]i?[sṣ][nṇ]a|bhagav[aā]n)?\s*said[:,\s-]*/i,
    hiPrefixStrip: /^(श्री\s*भगवान्?|भगवान्?\s*श्रीकृष्ण)\s*(ने\s*कहा|बोले|उवाच)\s*[:,\-–—]*\s*/i,
  },
  {
    sanskritMatch: /अर्जुन\s*उवाच/,
    enSpeaker: 'Arjuna said.',
    hiSpeaker: 'अर्जुन बोले।',
    enPrefixStrip: /^arjuna?\s*said[:,\s-]*/i,
    hiPrefixStrip: /^अर्जुन\s*(ने\s*कहा|बोले|उवाच)\s*[:,\-–—]*\s*/i,
  },
  {
    sanskritMatch: /सञ्जय\s*उवाच/,
    enSpeaker: 'Sanjaya said.',
    hiSpeaker: 'संजय बोले।',
    enPrefixStrip: /^sa[nñ]jaya?\s*said[:,\s-]*/i,
    hiPrefixStrip: /^संजय\s*(ने\s*कहा|बोले|उवाच)\s*[:,\-–—]*\s*/i,
  },
  {
    sanskritMatch: /धृतराष्ट्र\s*उवाच/,
    enSpeaker: 'Dhritarashtra said.',
    hiSpeaker: 'धृतराष्ट्र बोले।',
    enPrefixStrip: /^dh[rṛ]i?t[aā]?r[aā][sṣ][tṭ]ra\s*said[:,\s-]*/i,
    hiPrefixStrip: /^धृतराष्ट्र\s*(ने\s*कहा|बोले|उवाच)\s*[:,\-–—]*\s*/i,
  },
];

export function cleanNarrationText(raw: string, isHindi = false): string {
  if (!raw) return '';
  let text = raw
    .replace(/।।[\s\d.,-]+।।/g, ' ')
    .replace(/\|\|[\s\d.,-]+\|\|/g, ' ')
    .replace(/^\s*(?:[।|]+\s*)?\d+\.\d+(?:\s+\d+\.\d+)*\s*[।|]*/g, '')
    .replace(/[॥।|]+/g, '। ')
    .replace(/^\d+\.\d+\s*/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (isHindi) {
    // Some open-source Hindi verses have '?' from legacy punctuation after verbs like 'है?'
    const hasQuestionWord = /(क्या|कौन|क्यों|कैसे|कहाँ|कहां|किस|कब|कितने)/.test(text);
    if (!hasQuestionWord) {
      text = text.replace(/\?/g, ', ');
    } else {
      text = text.replace(/है\?(?=\s+[^\s])/g, 'है, ');
    }
    text = text.replace(/--+/g, ', ').replace(/\s+/g, ' ').trim();
  }

  return text;
}

export function splitSanskritIntoLines(rawSanskrit: string): {
  text: string;
  isSpeakerIntro: boolean;
}[] {
  const withoutVerseRef = rawSanskrit
    .replace(/।।\s*\d+(\.\d+)?\s*।।/g, '')
    .replace(/\|\|\s*\d+[-.]\d+\s*\|\|/g, '')
    .trim();

  const rawSegments = withoutVerseRef.split(/\n+/);
  const lines: string[] = [];

  for (const seg of rawSegments) {
    const trimmed = seg.trim();
    if (!trimmed) continue;
    // Also split on internal single danda '।' when multiple padas share one line
    const parts = trimmed.split(/।+/);
    for (const p of parts) {
      const clean = p.replace(/[॥।|\s]+$/g, '').trim();
      if (clean.length > 0) {
        lines.push(clean);
      }
    }
  }

  return lines.map((text, idx) => ({
    text,
    isSpeakerIntro:
      idx === 0 && /उवाच\s*$/.test(text),
  }));
}

function splitBestPause(text: string): [string, string] | null {
  const len = text.length;
  if (len < 28) return null;

  const minPos = Math.floor(len * 0.28);
  const maxPos = Math.ceil(len * 0.72);
  const mid = len / 2;

  const patterns = [
    /[;]\s+/g,
    /\s*[—–]\s*/g,
    /,\s+(?=and |but |nor |yet |or |so |then |for |when |where |who |which |और |तथा |एवं |परन्तु |किन्तु |तब |वैसे |तथापि )/gi,
    /,\s+/g,
    /\s+(?=and |but |nor |then |और |तथा |एवं |तब )/gi,
  ];

  for (const regex of patterns) {
    let bestIdx = -1;
    let bestMatchLen = 0;
    let bestDist = Infinity;
    let m: RegExpExecArray | null;
    regex.lastIndex = 0;
    while ((m = regex.exec(text)) !== null) {
      const idx = m.index;
      if (idx >= minPos && idx <= maxPos) {
        const dist = Math.abs(idx - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
          bestMatchLen = m[0].length;
        }
      }
    }
    if (bestIdx !== -1) {
      const left = text.slice(0, bestIdx).trim();
      const right = text.slice(bestIdx + bestMatchLen).trim();
      if (left.length >= 8 && right.length >= 8) {
        return [left, right];
      }
    }
  }

  // Last-resort balanced word split
  const words = text.split(/\s+/);
  if (words.length >= 6) {
    const splitAt = Math.floor(words.length / 2);
    return [words.slice(0, splitAt).join(' '), words.slice(splitAt).join(' ')];
  }
  return null;
}

function splitIntoBalancedClauses(rawText: string, count: number, isHindi: boolean): string[] {
  const cleaned = cleanNarrationText(rawText, isHindi);
  if (!cleaned) {
    return Array.from({ length: count }, () => '');
  }
  if (count <= 1) {
    return [cleaned];
  }

  const sentenceBoundary = isHindi ? /(?<=[।.!?])\s+/ : /(?<=[.!?])\s+/;
  const rawParts = cleaned
    .split(sentenceBoundary)
    .map((s) => s.trim())
    .filter(Boolean);

  // Merge tiny vocative exclamations (e.g. "हे भारत !", "O Arjuna!") into the following clause
  const parts: string[] = [];
  for (let i = 0; i < rawParts.length; i++) {
    const cur = rawParts[i];
    if (cur.length < 22 && i + 1 < rawParts.length && /!$/.test(cur)) {
      rawParts[i + 1] = `${cur} ${rawParts[i + 1]}`;
    } else {
      parts.push(cur);
    }
  }

  // Merge smallest adjacent pair if more sentences than lines
  while (parts.length > count) {
    let bestIdx = 0;
    let minLen = Infinity;
    for (let i = 0; i < parts.length - 1; i++) {
      const combinedLen = parts[i].length + parts[i + 1].length;
      if (combinedLen < minLen) {
        minLen = combinedLen;
        bestIdx = i;
      }
    }
    parts.splice(bestIdx, 2, `${parts[bestIdx]} ${parts[bestIdx + 1]}`);
  }

  // Split longest part at natural pauses if fewer sentences than lines
  let guard = 0;
  while (parts.length < count && guard < 10) {
    guard += 1;
    let longestIdx = 0;
    for (let i = 1; i < parts.length; i++) {
      if (parts[i].length > parts[longestIdx].length) {
        longestIdx = i;
      }
    }
    const split = splitBestPause(parts[longestIdx]);
    if (!split) break;
    parts.splice(longestIdx, 1, split[0], split[1]);
  }

  // Pad cleanly if a verse had an unusually short translation
  while (parts.length < count) {
    parts.push(parts[parts.length - 1] ?? cleaned);
  }

  return parts.slice(0, count);
}

/**
 * Splits a shloka or bhajan verse into classroom-style line-by-line teaching units:
 * each Sanskrit line paired with its matching English & Hindi explanation.
 */
export function buildTeachingLines(lyric: SyncedLyricLine): TeachingLine[] {
  const sanskritLines = splitSanskritIntoLines(lyric.sanskrit);
  if (sanskritLines.length === 0) {
    return [];
  }

  let englishBody = lyric.english ?? '';
  let hindiBody = lyric.hindi ?? '';

  const first = sanskritLines[0];
  let speakerIntroEn = '';
  let speakerIntroHi = '';

  if (first.isSpeakerIntro) {
    const matched = SPEAKER_PREFIXES.find((sp) => sp.sanskritMatch.test(first.text));
    if (matched) {
      speakerIntroEn = matched.enSpeaker;
      speakerIntroHi = matched.hiSpeaker;
      englishBody = englishBody.replace(matched.enPrefixStrip, '').trim();
      hindiBody = hindiBody.replace(matched.hiPrefixStrip, '').trim();
    } else {
      speakerIntroEn = 'The speaker said.';
      speakerIntroHi = 'वक्ता बोले।';
    }
    // Strip leading quotes left over after speaker removal
    englishBody = englishBody.replace(/^[“"']+|[”"']+$/g, '').trim();
    hindiBody = hindiBody.replace(/^[“"']+|[”"']+$/g, '').trim();
  }

  const verseLineCount = first.isSpeakerIntro
    ? Math.max(0, sanskritLines.length - 1)
    : sanskritLines.length;

  const enParts = splitIntoBalancedClauses(englishBody, verseLineCount, false);
  const hiParts = splitIntoBalancedClauses(hindiBody, verseLineCount, true);

  return sanskritLines.map((line, idx) => {
    if (line.isSpeakerIntro) {
      return {
        lineIndex: idx,
        sanskritLine: line.text,
        explanationEn: speakerIntroEn,
        explanationHi: speakerIntroHi,
        isSpeakerIntro: true,
      };
    }

    const bodyIdx = first.isSpeakerIntro ? idx - 1 : idx;
    return {
      lineIndex: idx,
      sanskritLine: line.text,
      explanationEn: enParts[bodyIdx] ?? cleanNarrationText(englishBody, false),
      explanationHi: hiParts[bodyIdx] ?? cleanNarrationText(hindiBody, true),
      isSpeakerIntro: false,
    };
  });
}

export function pickExplanationForMode(
  line: TeachingLine,
  languageMode: LyricsLanguageMode
): string {
  if (languageMode === 'sa_hi' && line.explanationHi) {
    return line.explanationHi;
  }
  return line.explanationEn || line.explanationHi;
}
