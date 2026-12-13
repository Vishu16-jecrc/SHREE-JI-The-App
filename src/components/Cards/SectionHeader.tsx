import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';
import { LAYOUT, TYPOGRAPHY } from '../../theme/tokens';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({
  title,
  actionLabel,
  onActionPress,
}: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.titleWrap}>
        <View style={[styles.accentBar, { backgroundColor: theme.accent }]} />
        <Text
          numberOfLines={1}
          style={[TYPOGRAPHY.sectionTitle, styles.title, { color: theme.textPrimary }]}
        >
          {title}
        </Text>
      </View>
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: theme.accentSoft },
            pressed && { opacity: 0.72 },
          ]}
        >
          <Text style={[styles.actionText, { color: theme.accent }]}>
            {actionLabel}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={theme.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 18,
    marginBottom: 11,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 10,
  },
  accentBar: {
    width: 3.5,
    height: 18,
    borderRadius: 2,
  },
  title: {
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 999,
  },
  actionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
