import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { AppProvider, useApp } from '@/contexts/AppContext';
import CustomSplashScreen, { SPLASH_ANIMATION_MS } from '@/components/SplashScreen';
import Colors from '@/constants/Colors';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
ExpoSplashScreen.preventAutoHideAsync();

function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { user, loading, players } = useApp();
  const segments = useSegments();
  const router = useRouter();
  const MIN_SPLASH_MS = SPLASH_ANIMATION_MS;
  const [minTimeDone, setMinTimeDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinTimeDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (loading || !minTimeDone) return;

    const inAuthGroup = segments[0] === '(auth)';
    const authScreen = segments[1];

    // Se não há usuário logado, redirecionar para login
    if (!user) {
      const publicAuthScreens = new Set(['login', 'recover-password']);
      if (!inAuthGroup || !publicAuthScreens.has(String(authScreen))) {
        router.replace('/(auth)/login');
      }
      return;
    }

    // Se há usuário logado, verificar se precisa trocar senha
    const currentPlayer = players.find(p => p.id === user.id);
    // Only honor the explicit `mustChangePassword` flag — do not force change based on a hardcoded password value
    const mustChange = !!currentPlayer && (currentPlayer.mustChangePassword === true);

    if (mustChange) {
      // Usuário deve trocar senha
      if (!inAuthGroup || segments[1] !== 'change-password') {
        router.replace('/(auth)/change-password');
      }
    } else {
      // Usuário não precisa trocar senha
      if (inAuthGroup) {
        router.replace('/(tabs)');
      }
    }
  }, [user, segments, loading, minTimeDone, players]);

  if (loading || !minTimeDone) {
    return <CustomSplashScreen />;
  }

  return <>{children}</>;
}

AuthWrapper.displayName = 'AuthWrapper';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      ExpoSplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <AppProvider>
      <RootLayoutNav />
    </AppProvider>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  const customDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: Colors.background,
      card: Colors.surface,
      text: Colors.text,
      border: Colors.border,
      primary: Colors.primary,
    },
  };

  return (
    <ThemeProvider value={customDarkTheme}>
      <AuthWrapper>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        </Stack>
      </AuthWrapper>
    </ThemeProvider>
  );
}

RootLayoutNav.displayName = 'RootLayoutNav';

RootLayoutNav.displayName = 'RootLayoutNav';
