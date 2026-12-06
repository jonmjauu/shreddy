import { useColorScheme } from 'react-native';

/**
 * Same palette as the web app (src/app/globals.css): gym chalk and bar steel, with
 * competition plate colours that always mean one thing: red protein, yellow carbs,
 * blue fat, green for actions and "on track".
 */
export const Palette = {
  light: {
    background: '#eceeea',
    text: '#1b2026',
    card: '#f8f9f6',
    muted: '#5c656e',
    border: '#cfd3cd',
    brand: '#1b7a48',
    danger: '#b3261e',
    warn: '#9a6700',
    protein: '#c62a2f',
    carbs: '#e3a908',
    fat: '#2456a6',
    bar: '#8a939b',
  },
  dark: {
    background: '#15191e',
    text: '#e4e7e2',
    card: '#1d2228',
    muted: '#949da6',
    border: '#2f363e',
    brand: '#2a9460',
    danger: '#f2665f',
    warn: '#efbb2a',
    protein: '#e0484d',
    carbs: '#efbb2a',
    fat: '#4f82d6',
    bar: '#6b747d',
  },
} as const;

export type Colors = (typeof Palette)['light'] | (typeof Palette)['dark'];

export function useColors(): Colors {
  return Palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Font families loaded in app/_layout.tsx. Body is Archivo, numbers and titles Big Shoulders. */
export const Fonts = {
  regular: 'Archivo_400Regular',
  medium: 'Archivo_500Medium',
  semibold: 'Archivo_600SemiBold',
  display: 'BigShoulders_800ExtraBold',
  displayBold: 'BigShoulders_700Bold',
} as const;
