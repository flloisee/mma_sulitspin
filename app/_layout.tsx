import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts as useInterFonts,
} from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  useFonts as useSpaceFonts,
} from '@expo-google-fonts/space-grotesk';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VipToast } from '../src/components/VipToast';
import { setupDevNotifications } from '../src/devNotifications';
import { useTheme } from '../src/hooks';
import { hydrateStore, useStore } from '../src/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [interLoaded] = useInterFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const [spaceLoaded] = useSpaceFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
  });
  const hydrated = useStore((state) => state.hydrated);
  const session = useStore((state) => state.session);
  const { colors, isDark } = useTheme();
  const fontsReady = interLoaded && spaceLoaded;

  useEffect(() => {
    hydrateStore(useStore).catch(() => {});
  }, []);

  useEffect(() => setupDevNotifications(), []);

  useEffect(() => {
    if (fontsReady && hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady, hydrated]);

  if (!fontsReady || !hydrated) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.ink }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.ink },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Protected guard={!session}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
          <Stack.Protected guard={!!session}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="game/wheel" />
            <Stack.Screen name="game/slots" />
            <Stack.Screen name="game/color" />
            <Stack.Screen name="game/crash" />
            <Stack.Screen name="game/coinflip" />
            <Stack.Screen
              name="deposit"
              options={{
                presentation: 'formSheet',
                sheetGrabberVisible: true,
                sheetCornerRadius: 24,
              }}
            />
            <Stack.Screen
              name="withdraw"
              options={{
                presentation: 'formSheet',
                sheetGrabberVisible: true,
                sheetCornerRadius: 24,
              }}
            />
          </Stack.Protected>
        </Stack>
        <VipToast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
