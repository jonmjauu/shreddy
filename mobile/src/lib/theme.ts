import { useColorScheme } from 'react-native';

/** Same palette as the web app (src/app/globals.css). */
export const Palette = {
  light: {
    background: '#ffffff',
    text: '#171717',
    card: '#f4f4f5',
    muted: '#71717a',
    border: '#e4e4e7',
    brand: '#16a34a',
    danger: '#dc2626',
    warn: '#d97706',
  },
  dark: {
    background: '#0a0a0a',
    text: '#ededed',
    card: '#1c1c1f',
    muted: '#a1a1aa',
    border: '#27272a',
    brand: '#22c55e',
    danger: '#f87171',
    warn: '#fbbf24',
  },
} as const;

export type Colors = (typeof Palette)['light'] | (typeof Palette)['dark'];

export function useColors(): Colors {
  return Palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
