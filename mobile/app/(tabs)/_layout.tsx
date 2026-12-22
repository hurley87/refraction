import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { usePrivy } from '@privy-io/expo';
import { IrlLogoWhite } from '@/components/icons/irl-icons';
import { colors, typography } from '@/lib/theme';

export default function TabsLayout() {
  const router = useRouter();
  const { isReady, user } = usePrivy();

  if (!isReady) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: typography.semiBold },
        headerShadowVisible: false,
        headerLeft: () => (
          <Pressable
            accessibilityLabel="Back to Home"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.replace('/')}
            style={({ pressed }) => [
              styles.homeButton,
              pressed && styles.homeButtonPressed,
            ]}
          >
            <IrlLogoWhite width={52} height={42} />
          </Pressable>
        ),
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: typography.medium,
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="card"
        options={{
          title: 'IRL Card',
          tabBarLabel: 'IRL Card',
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarLabel: 'Account',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  homeButton: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  homeButtonPressed: {
    opacity: 0.72,
  },
});
