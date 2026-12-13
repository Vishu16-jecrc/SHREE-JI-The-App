import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { GitaChapter, OfflineChapterRecord } from '../../data/types';
import { useTheme } from '../../theme/useTheme';
import { formatDurationMs } from '../../audio/useSyncLyrics';
import { MiniEqualizerBars } from '../Common/SacredAtmosphere';

interface ChapterRowProps {
  chapter: GitaChapter;
  isCurrent?: boolean;
  isPlaying?: boolean;
  offlineRecord?: OfflineChapterRecord;
  onPress: () => void;
  onPlayPress?: () => void;
  onDownloadPress?: () => void;
}

export function ChapterRow({
  chapter,
  isCurrent = false,
  isPlaying = false,
  offlineRecord,
  onPress,
  onPlayPress,
  onDownloadPress,
}: ChapterRowProps) {
  const theme = useTheme();
  const isDownloaded = offlineRecord?.status === 'downloaded';
  const isDownloading = offlineRecord?.status === 'downloading';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          borderBottomColor: theme.border,
          backgroundColor: isCurrent ? theme.accentSoft : 'transparent',
        },
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <LinearGradient
        colors={chapter.gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.artwork}
      >
        {isCurrent && isPlaying ? (
          <MiniEqualizerBars active color="#FDE68A" size="md" />
        ) : (
          <>
            <Text style={styles.artworkNum}>{chapter.chapterNumber}</Text>
            <Text style={styles.artworkSub}>अध्याय</Text>
          </>
        )}
      </LinearGradient>

      <View style={styles.info}>
        <View style={styles.titleLine}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { color: isCurrent ? theme.accent : theme.textPrimary },
            ]}
          >
            {chapter.nameTranslation}
          </Text>
          {isDownloaded ? (
            <Ionicons
              name="arrow-down-circle"
              size={14}
              color={theme.accent}
              style={{ marginLeft: 6 }}
            />
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={[styles.subtitle, { color: theme.textSecondary }]}
        >
          {chapter.nameSanskrit} • {chapter.nameMeaning}
        </Text>
        <Text style={[styles.meta, { color: theme.textTertiary }]}>
          {chapter.versesCount} Shlokas • {formatDurationMs(chapter.durationMs)} •{' '}
          {chapter.shatka.toUpperCase()} YOGA
        </Text>
      </View>

      <View style={styles.actions}>
        {onDownloadPress ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onDownloadPress();
            }}
            hitSlop={8}
            style={styles.iconBtn}
          >
            {isDownloading ? (
              <Text style={[styles.progressText, { color: theme.accent }]}>
                {Math.round((offlineRecord?.progress ?? 0) * 100)}%
              </Text>
            ) : (
              <Ionicons
                name={isDownloaded ? 'checkmark-circle' : 'cloud-download-outline'}
                size={20}
                color={isDownloaded ? theme.accent : theme.textTertiary}
              />
            )}
          </Pressable>
        ) : null}

        {onPlayPress ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onPlayPress();
            }}
            hitSlop={8}
            style={[
              styles.playCircle,
              {
                backgroundColor: isCurrent ? theme.accent : theme.surface,
              },
            ]}
          >
            <Ionicons
              name={isCurrent && isPlaying ? 'pause' : 'play'}
              size={15}
              color={isCurrent ? '#FFFFFF' : theme.accent}
            />
          </Pressable>
        ) : (
          <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  artwork: {
    width: 52,
    height: 52,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.3)',
  },
  artworkNum: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  artworkSub: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
  info: {
    flex: 1,
    marginRight: 10,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  meta: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 3,
    letterSpacing: 0.2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    padding: 4,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '700',
  },
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
