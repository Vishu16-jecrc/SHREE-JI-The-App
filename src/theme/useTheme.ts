import { useColorScheme } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { resolveTheme, ThemePalette } from './tokens';

export function useTheme(): ThemePalette {
  const preference = useAppStore((s) => s.themePreference);
  const systemScheme = useColorScheme();
  return resolveTheme(preference, systemScheme);
}
