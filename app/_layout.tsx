import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { AppProvider, useApp } from '@/contexts/AppContext';
import CustomSplashScreen from '@/components/SplashScreen';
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
  const { user, loading } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    console.log('🔄 AuthWrapper - Verificando autenticação...');
    console.log('👤 Usuário:', user ? user.fullName : 'Nenhum');
    console.log('📱 Loading:', loading);
    console.log('📍 Segmentos:', segments);
    
    if (loading) {
      console.log('⏳ Ainda carregando...');
      return;
    }

    const inAuthGroup = segments[0] === '(auth)';
    console.log('🔐 Em grupo de auth:', inAuthGroup);

    if (!user && !inAuthGroup) {
      console.log('🚫 Usuário não logado, redirecionando para login');
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      console.log('✅ Usuário logado em auth, redirecionando para tabs');
      router.replace('/(tabs)');
    } else {
      console.log('✅ Estado correto - não redirecionando');
    }
  }, [user, segments, loading]);

  if (loading) {
    console.log('⏳ Mostrando splash screen...');
    return <CustomSplashScreen />;
  }

  return <>{children}</>;
}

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
