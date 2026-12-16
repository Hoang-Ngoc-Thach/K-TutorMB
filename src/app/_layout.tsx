import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { AuthSessionProvider } from '@/features/auth/auth-session';
import { ThemeProvider, useAppTheme } from '@/features/theme/theme-context';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthSessionProvider>
        <ThemedNavigation />
      </AuthSessionProvider>
    </ThemeProvider>
  );
}

function ThemedNavigation() {
  const theme = useAppTheme();
  return <>
    <StatusBar style={theme.isDark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />
  </>;
}
