import { Image, Platform } from 'react-native';
import {
  AudioMetadata,
  AudioPlayer,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { PlayableItem } from '../data/types';

let initialized = false;
let androidNotifRequested = false;
let lockScreenPlayerId: string | null = null;
let lockScreenIsLive: boolean | null = null;
let cachedArtworkUri: string | undefined;

function ensureAndroidNotificationPermission(): void {
  if (Platform.OS !== 'android' || androidNotifRequested) {
    return;
  }
  androidNotifRequested = true;
  void requestNotificationPermissionsAsync().catch(() => {
    androidNotifRequested = false;
  });
}

function getAppArtworkUri(): string | undefined {
  if (Platform.OS === 'web') {
    return undefined;
  }
  if (!cachedArtworkUri) {
    try {
      const resolved = Image.resolveAssetSource(require('../../assets/icon.png'));
      cachedArtworkUri = resolved?.uri;
    } catch {
      cachedArtworkUri = undefined;
    }
  }
  return cachedArtworkUri;
}

export function setupPlayerSync(): void {
  if (Platform.OS === 'android') {
    ensureAndroidNotificationPermission();
  }
  if (initialized) return;
  initialized = true;
  if (Platform.OS !== 'web') {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {
      initialized = false;
    });
  }
}

export async function setupPlayer(): Promise<boolean> {
  if (Platform.OS === 'web') {
    initialized = true;
    return true;
  }
  if (Platform.OS === 'android') {
    ensureAndroidNotificationPermission();
  }
  if (initialized) {
    return true;
  }
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
    initialized = true;
    return true;
  } catch {
    return false;
  }
}

export function syncLockScreenMetadata(
  player: AudioPlayer | null,
  item: PlayableItem | null,
  activeVerseLabel?: string
): void {
  if (!player || Platform.OS === 'web') {
    return;
  }

  try {
    if (!item) {
      lockScreenPlayerId = null;
      lockScreenIsLive = null;
      player.clearLockScreenControls();
      return;
    }

    const title = activeVerseLabel
      ? `${activeVerseLabel} • ${item.title}`
      : item.title;
    const isLive = Boolean(item.isLive);
    const metadata: AudioMetadata = {
      title,
      artist: item.subtitle,
      albumTitle: 'SHREE JI — Sacred Audio',
      artworkUrl: getAppArtworkUri(),
    };

    if (lockScreenPlayerId === player.id && lockScreenIsLive === isLive) {
      player.updateLockScreenMetadata(metadata);
      return;
    }

    lockScreenPlayerId = player.id;
    lockScreenIsLive = isLive;
    player.setActiveForLockScreen(true, metadata, {
      showSeekForward: !isLive,
      showSeekBackward: !isLive,
      seekForwardIntervalSeconds: 10,
      seekBackwardIntervalSeconds: 10,
      isLiveStream: isLive,
    });
  } catch {
    // Lock-screen metadata is unsupported in some web/simulator contexts
  }
}
