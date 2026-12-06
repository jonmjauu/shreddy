import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { BigShoulders_700Bold } from '@expo-google-fonts/big-shoulders/700Bold';
import { BigShoulders_800ExtraBold } from '@expo-google-fonts/big-shoulders/800ExtraBold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '@/lib/auth';
import { Fonts, Palette } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { ready: authReady, session } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    BigShoulders_700Bold,
    BigShoulders_800ExtraBold,
  });
  // A font that fails to load falls back to the system font rather than blocking the app.
  const ready = authReady && (fontsLoaded || !!fontError);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;
  return (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { fontFamily: Fonts.semibold },
      }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workout/[id]" options={{ title: 'Workout' }} />
        <Stack.Screen name="dinner" options={{ title: 'Dinner planner' }} />
        <Stack.Screen name="scan" options={{ title: 'Scan barcode', presentation: 'modal' }} />
        <Stack.Screen
          name="add-food"
          options={{
            title: 'Add food',
            presentation: 'formSheet',
            sheetAllowedDetents: [0.6, 1],
            sheetGrabberVisible: true,
          }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const p = Palette[dark ? 'dark' : 'light'];
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: p.brand,
          background: p.background,
          card: p.background,
          text: p.text,
          border: p.border,
        },
      }}>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </ThemeProvider>
  );
}
