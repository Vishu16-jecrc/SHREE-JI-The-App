import React, { ComponentRef, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BlurTargetView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlbumDetailScreen } from '../../screens/AlbumDetailScreen';
import { MiniPlayer } from '../../components/TabBar/MiniPlayer';

export default function AlbumRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chapterNum = Math.max(1, Number(id) || 1);
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);
  const insets = useSafeAreaInsets();
  const bottomOffset = Platform.OS === 'web' ? 14 : Math.max(insets.bottom, 10);

  return (
    <View style={styles.container}>
      <BlurTargetView ref={blurTargetRef} style={styles.container}>
        <AlbumDetailScreen chapterId={chapterNum} />
      </BlurTargetView>
      <MiniPlayer bottomOffset={bottomOffset} blurTarget={blurTargetRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
