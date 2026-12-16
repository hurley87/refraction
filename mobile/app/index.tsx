import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect } from 'expo-router';
import { usePrivy } from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import { isPlaceholderPrivyConfig } from '@/lib/config';
import { colors, typography } from '@/lib/theme';

export default function WelcomeScreen() {
  const { isReady, user } = usePrivy();
  const { login } = useLogin();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setError(null);
    }
  }, [user]);

  if (!isReady) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (user) {
    return <Redirect href="/(tabs)/card" />;
  }

  const handleGetStarted = async () => {
    if (isLoggingIn) return;
    setError(null);
    setIsLoggingIn(true);
    try {
      await login({ loginMethods: ['email'] });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in right now';
      // Ignore user-cancelled modal dismissal noise where applicable.
      if (!message.toLowerCase().includes('cancel')) {
        setError(message);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>IRL CARD</Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.title}>Your IRL Card</Text>
          <Text style={styles.subtitle}>
            Spend with IRL, earn points on eligible purchases, and unlock more
            at IRL venues.
          </Text>
        </View>

        <View style={styles.stepsCard}>
          <Text style={styles.stepsHeading}>How it works</Text>
          <Text style={styles.stepItem}>
            1. Sign up with email to create your Privy wallet
          </Text>
          <Text style={styles.stepItem}>
            2. Pick your IRL username and verify your identity
          </Text>
          <Text style={styles.stepItem}>
            3. Get your virtual IRL Card and manage spending in one place
          </Text>
        </View>

        {isPlaceholderPrivyConfig ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              Sandbox placeholder Privy keys detected. Add your Privy App ID and
              Mobile Client ID in mobile/.env before testing live sign-in.
            </Text>
          </View>
        ) : null}

        {error ? (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
        ) : null}
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          disabled={isLoggingIn}
          onPress={() => void handleGetStarted()}
          style={({ pressed }) => [
            styles.primaryButton,
            (pressed || isLoggingIn) && styles.primaryButtonPressed,
          ]}
        >
          {isLoggingIn ? (
            <ActivityIndicator color={colors.accentText} />
          ) : (
            <Text style={styles.primaryButtonText}>Sign Up / Log In</Text>
          )}
        </Pressable>
        <Text style={styles.footerCaption}>
          Powered by Refraction · Embedded wallet secured by Privy
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: 24,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: {
    color: colors.accent,
    fontFamily: typography.semiBold,
    fontSize: 12,
    letterSpacing: 1.2,
  },
  hero: {
    gap: 12,
  },
  title: {
    color: colors.text,
    fontFamily: typography.semiBold,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 17,
    lineHeight: 25,
  },
  stepsCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  stepsHeading: {
    color: colors.text,
    fontFamily: typography.semiBold,
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  stepItem: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  noticeBox: {
    backgroundColor: '#1E1B10',
    borderColor: '#524916',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    color: '#FDE68A',
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: colors.danger,
    fontFamily: typography.medium,
    fontSize: 14,
  },
  footer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    opacity: 0.82,
  },
  primaryButtonText: {
    color: colors.accentText,
    fontFamily: typography.semiBold,
    fontSize: 16,
  },
  footerCaption: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 12,
    textAlign: 'center',
  },
});
