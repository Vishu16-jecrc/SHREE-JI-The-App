import React, { ComponentRef, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurTargetView } from 'expo-blur';
import { IosTabBar } from '../../components/TabBar/IosTabBar';
import { useTheme } from '../../theme/useTheme';

export default function TabsLayout() {
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <BlurTargetView ref={blurTargetRef} style={styles.container}>
        <Tabs
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: theme.background },
          }}
          tabBar={(props) => (
            <IosTabBar {...props} blurTarget={blurTargetRef} />
          )}
        >
          <Tabs.Screen name="index" options={{ title: 'Home' }} />
          <Tabs.Screen name="new" options={{ title: 'Bhagwat Geeta' }} />
          <Tabs.Screen name="radio" options={{ title: 'Radio' }} />
          <Tabs.Screen name="library" options={{ title: 'Bhajan' }} />
          <Tabs.Screen name="search" options={{ title: 'Search' }} />
        </Tabs>
      </BlurTargetView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
