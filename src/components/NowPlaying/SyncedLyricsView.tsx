import React, { useEffect, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  buildTeachingLines,
  pickExplanationForMode,
} from '../../audio/teachingLesson';
import { LyricsLanguageMode, SyncedLyricLine } from '../../data/types';
import { NarrationMode, PlaybackPhase } from '../../store/useAppStore';

interface SyncedLyricsViewProps {
  lyrics: SyncedLyricLine[];
  activeIndex: number;
  languageMode: LyricsLanguageMode;
  playbackPhase?: PlaybackPhase;
  narrationMode?: NarrationMode;
  activeTeachingLineIndex?: number;
  onSelectVerse: (index: number) => void;
  onSelectTeachingLine?: (verseIndex: number, lineIndex: number) => void;
}

export function SyncedLyricsView({
  lyrics,
  activeIndex,
  languageMode,
  playbackPhase = 'idle',
  narrationMode = 'teacher',
  activeTeachingLineIndex = 0,
  onSelectVerse,
  onSelectTeachingLine,
}: SyncedLyricsViewProps) {
  const listRef = useRef<FlatList<SyncedLyricLine>>(null);

  useEffect(() => {
    if (!lyrics.length || activeIndex < 0 || activeIndex >= lyrics.length) {
      return;
    }
    const timer = setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({
          index: activeIndex,
          animated: true,
          viewPosition: 0.28,
        });
      } catch {
        // Ignore initial layout race before item measurement
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [activeIndex, lyrics.length]);

  return (
    <FlatList
      ref={listRef}
      data={lyrics}
      keyExtractor={(item) => item.id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
      onScrollToIndexFailed={({ index }) => {
        setTimeout(() => {
          listRef.current?.scrollToIndex({
            index: Math.min(index, Math.max(0, lyrics.length - 1)),
            animated: true,
            viewPosition: 0.28,
          });
        }, 160);
      }}
      renderItem={({ item, index }) => {
        const isActive = index === activeIndex;

        if (isActive && narrationMode === 'teacher') {
          const lines = buildTeachingLines(item);
          return (
            <View style={[styles.verseCard, styles.verseCardActive]}>
              {item.label ? (
                <Text style={[styles.verseLabel, styles.verseLabelActive]}>
                  {item.label} • TEACHER LINE-BY-LINE
                </Text>
              ) : null}

              {lines.map((line) => {
                const isCurrentLine = line.lineIndex === activeTeachingLineIndex;
                const isReciting =
                  isCurrentLine && playbackPhase === 'reciting';
                const isExplaining =
                  isCurrentLine && playbackPhase === 'meaning';
                const explanation = pickExplanationForMode(line, languageMode);

                return (
                  <Pressable
                    key={`${item.id}-line-${line.lineIndex}`}
                    onPress={() =>
                      onSelectTeachingLine
                        ? onSelectTeachingLine(index, line.lineIndex)
                        : onSelectVerse(index)
                    }
                    style={[
                      styles.teachingLineBox,
                      isCurrentLine && styles.teachingLineBoxActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sanskritText,
                        isCurrentLine
                          ? styles.sanskritActive
                          : styles.sanskritDimmed,
                      ]}
                    >
                      {isReciting ? '🔊 ' : ''}
                      {line.sanskritLine}
                    </Text>

                    {languageMode !== 'sa_only' ? (
                      <Text
                        style={[
                          styles.translationText,
                          isExplaining
                            ? styles.translationSpeaking
                            : isCurrentLine
                            ? styles.translationActive
                            : styles.translationInactive,
                        ]}
                      >
                        {isExplaining ? '🎓 ' : ''}
                        {explanation}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          );
        }

        const secondaryText =
          languageMode === 'sa_en'
            ? item.english
            : languageMode === 'sa_hi'
            ? item.hindi
            : null;

        return (
          <Pressable
            onPress={() => onSelectVerse(index)}
            style={({ pressed }) => [
              styles.verseCard,
              isActive && styles.verseCardActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            {item.label ? (
              <Text
                style={[
                  styles.verseLabel,
                  isActive && styles.verseLabelActive,
                ]}
              >
                {item.label}
              </Text>
            ) : null}

            <Text
              style={[
                styles.sanskritText,
                isActive ? styles.sanskritActive : styles.sanskritInactive,
              ]}
            >
              {item.sanskrit}
            </Text>

            {item.transliteration && isActive ? (
              <Text style={styles.translitText}>{item.transliteration}</Text>
            ) : null}

            {secondaryText ? (
              <Text
                style={[
                  styles.translationText,
                  isActive
                    ? playbackPhase === 'meaning'
                      ? styles.translationSpeaking
                      : styles.translationActive
                    : styles.translationInactive,
                ]}
              >
                {isActive && playbackPhase === 'meaning' ? '🔊 ' : ''}
                {secondaryText}
              </Text>
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: 14,
    paddingBottom: 32,
  },
  verseCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
  },
  verseCardActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  verseLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  verseLabelActive: {
    color: '#FFFFFF',
  },
  teachingLineBox: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
  },
  teachingLineBoxActive: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  sanskritText: {
    fontSize: 19,
    lineHeight: 29,
    fontWeight: '700',
  },
  sanskritActive: {
    color: '#FFFFFF',
  },
  sanskritDimmed: {
    color: 'rgba(255,255,255,0.62)',
  },
  sanskritInactive: {
    color: 'rgba(255,255,255,0.46)',
  },
  translitText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
    marginTop: 6,
  },
  translationText: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  translationActive: {
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '500',
  },
  translationSpeaking: {
    color: '#FDE68A',
    fontWeight: '700',
  },
  translationInactive: {
    color: 'rgba(255,255,255,0.4)',
  },
});
