import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { usePrivy } from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import { CityGuidesOnHomeSection } from '@/components/home/city-guides-on-home-section';
import { EventsOnHomeSection } from '@/components/home/events-on-home-section';
import { IrlCardHeroSection } from '@/components/home/irl-card-hero-section';
import { RewardsOnHomeSection } from '@/components/home/rewards-on-home-section';
import { MobileFooter } from '@/components/layout/mobile-footer';
import { MobileHeader } from '@/components/layout/mobile-header';
import { MobileNavigationMenu } from '@/components/layout/mobile-navigation-menu';
import { HOME_SECTIONS, type HomeSectionKey } from '@/lib/home-sections';
import type { MobileNavItem } from '@/lib/navigation-items';
import { clearCachedPlayer } from '@/lib/storage';
import { colors } from '@/lib/theme';

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const { isReady, user, logout } = usePrivy();
  const { login } = useLogin();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    if (user) {
      setError(null);
    }
  }, [user]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextScrolled = event.nativeEvent.contentOffset.y > 10;
    if (nextScrolled !== isScrolled) {
      setIsScrolled(nextScrolled);
    }
  };

  const handleLogoPress = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleLogin = async () => {
    if (isLoggingIn) return;
    setError(null);
    setIsLoggingIn(true);
    try {
      const session = await login({ loginMethods: ['email'] });
      if (session?.user) {
        router.push('/(tabs)/card');
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in right now';
      // Ignore user-cancelled modal dismissal noise.
      if (!message.toLowerCase().includes('cancel')) {
        setError(message);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await clearCachedPlayer();
      await logout();
      setIsMenuOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to log out right now'
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handlePrimaryAction = () => {
    if (isAuthenticated) {
      router.push('/(tabs)/card');
      return;
    }
    void handleLogin();
  };

  const handleNavigate = (route: MobileNavItem['route']) => {
    if (route === '/') {
      handleLogoPress();
      return;
    }
    router.push(route as Href);
  };

  const renderSection = (key: HomeSectionKey) => {
    switch (key) {
      case 'irl-card-hero':
        return (
          <IrlCardHeroSection
            key={key}
            error={error}
            isAuthenticated={isAuthenticated}
            isLoggingIn={isLoggingIn}
            onPrimaryAction={handlePrimaryAction}
          />
        );
      case 'events':
        return (
          <EventsOnHomeSection
            key={key}
            onExploreEvents={() => router.push('/events' as Href)}
          />
        );
      case 'city-guides':
        return (
          <CityGuidesOnHomeSection
            key={key}
            onExploreGuides={() => router.push('/city-guides' as Href)}
            onOpenGuide={(route) => router.push(route as Href)}
          />
        );
      case 'membership-rewards':
        return (
          <RewardsOnHomeSection
            key={key}
            onExploreRewards={() => router.push('/rewards' as Href)}
            onOpenPerk={(perkId) =>
              router.push(
                `/rewards?perkId=${encodeURIComponent(perkId)}` as Href
              )
            }
          />
        );
      case 'venue-network':
        return null;
    }
  };

  if (!isReady) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <MobileHeader
        isAuthenticated={isAuthenticated}
        isLoggingIn={isLoggingIn}
        isScrolled={isScrolled}
        onCardPress={() => router.push('/(tabs)/card')}
        onLogoPress={handleLogoPress}
        onMenuPress={() => setIsMenuOpen(true)}
        onProfilePress={() => router.push('/(tabs)/account')}
        onSignUpPress={() => void handleLogin()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sectionsContainer}>
            {HOME_SECTIONS.filter((section) => section.enabled).map((section) =>
              renderSection(section.key)
            )}
          </View>

          <MobileFooter />
        </ScrollView>
      </KeyboardAvoidingView>

      <MobileNavigationMenu
        isAuthenticated={isAuthenticated}
        isLoggingOut={isLoggingOut}
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onLogin={() => void handleLogin()}
        onLogout={() => void handleLogout()}
        onNavigate={handleNavigate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  sectionsContainer: {
    flexShrink: 0,
  },
});
