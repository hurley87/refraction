import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import { PrivyProvider } from '@privy-io/expo';
import { PrivyElements } from '@privy-io/expo/ui';
import { base, baseSepolia, tempo, tempoModerato } from 'viem/chains';
import { PRIVY_APP_ID, PRIVY_CLIENT_ID } from '@/lib/config';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    'SpecialGothic-Regular': require('@/assets/fonts/SpecialGothic-Regular.otf'),
    'SpecialGothic-Bold': require('@/assets/fonts/SpecialGothic-Bold.otf'),
    'SpecialGothicExpanded-Regular': require('@/assets/fonts/SpecialGothicExpanded-Regular.otf'),
    'SpecialGothicExpanded-SemiBold': require('@/assets/fonts/SpecialGothicExpanded-SemiBold.otf'),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <PrivyProvider
          appId={PRIVY_APP_ID}
          clientId={PRIVY_CLIENT_ID}
          supportedChains={[tempoModerato, tempo, base, baseSepolia]}
          config={{
            embedded: {
              ethereum: {
                createOnLogin: 'users-without-wallets',
              },
            },
          }}
        >
          <StatusBar style="light" />
          <Slot />
          {/* Mount PrivyElements once globally for pre-built login and card modals */}
          <PrivyElements />
        </PrivyProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
