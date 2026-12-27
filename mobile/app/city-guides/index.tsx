import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { usePrivy } from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import { CityGuidesHeader } from '@/components/city-guides/city-guides-header';
import { FeaturedGuideHero } from '@/components/city-guides/featured-guide-hero';
import { GuideFeedCard } from '@/components/city-guides/guide-feed-card';
import { GuideFiltersBar } from '@/components/city-guides/guide-filters-bar';
import { MobileNavigationMenu } from '@/components/layout/mobile-navigation-menu';
import { useCityGuidesHub } from '@/hooks/use-guides';
import {
  filterHubGuides,
  guideMobileRoute,
  type GuidesHubTab,
} from '@/lib/guides';
import type { MobileNavItem } from '@/lib/navigation-items';
import { clearCachedPlayer } from '@/lib/storage';
import { colors, typography } from '@/lib/theme';

function paramToString(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed || null;
}

/**
 * City Guides & Editorial hub screen matching Figma frames `24:219`, `24:260`,
 * `24:303`, `25:50`, and `25:86`.
 */
export default function CityGuidesHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const params = useLocalSearchParams<{ type?: string; city?: string }>();
  const { user, logout } = usePrivy();
  const { login } = useLogin();

  const initialTab: GuidesHubTab =
    paramToString(params.type)?.toLowerCase() === 'editorial'
      ? 'editorial'
      : 'guides';
  const initialCity = paramToString(params.city) ?? 'all';

  const [selectedTab, setSelectedTab] = useState<GuidesHubTab>(initialTab);
  const [selectedCity, setSelectedCity] = useState<string>(initialCity);
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isAuthenticated = Boolean(user);

  const profileInitial = useMemo(() => {
    const emailAccount = user?.linked_accounts?.find(
      (account) => account.type === 'email'
    );
    const address =
      emailAccount &&
      'address' in emailAccount &&
      typeof emailAccount.address === 'string'
        ? emailAccount.address
        : null;
    return address?.trim().charAt(0) || undefined;
  }, [user]);

  const {
    featured,
    guides,
    cities,
    hasGlobal,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useCityGuidesHub();

  const visibleGuides = useMemo(
    () =>
      filterHubGuides(guides, {
        tab: selectedTab,
        selectedCity,
        excludeFeaturedId: featured?.id ?? null,
      }),
    [featured?.id, guides, selectedCity, selectedTab]
  );

  const handleLogin = async () => {
    try {
      const session = await login({ loginMethods: ['email'] });
      if (session?.user) {
        router.push('/(tabs)/card');
      }
    } catch {
      // User dismissed login modal.
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await clearCachedPlayer();
      await logout();
      setIsMenuOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleProfilePress = () => {
    if (isAuthenticated) {
      router.push('/(tabs)/account');
      return;
    }
    void handleLogin();
  };

  const handleNavigate = (route: MobileNavItem['route']) => {
    if (route === '/city-guides') {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    router.push(route as Href);
  };

  const handleSelectCity = (city: string) => {
    setSelectedCity(city);
    setIsCityDropdownOpen(false);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <CityGuidesHeader
        onLeftAction={() => router.push('/' as Href)}
        onMenuPress={() => setIsMenuOpen(true)}
        onProfilePress={handleProfilePress}
        profileInitial={profileInitial}
        variant="hub"
      />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}
        refreshControl={
          <RefreshControl
            onRefresh={() => void refetch()}
            refreshing={isRefetching}
            tintColor={colors.textOnLight}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading && !featured && guides.length === 0 ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={colors.textOnLight} size="small" />
            <Text style={styles.stateText}>Loading city guides…</Text>
          </View>
        ) : error && !featured && guides.length === 0 ? (
          <View style={styles.stateBox}>
            <Text style={styles.errorTitle}>Unable to load city guides</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable
              accessibilityLabel="Retry loading city guides"
              accessibilityRole="button"
              onPress={() => void refetch()}
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.retryText}>TRY AGAIN</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {featured ? (
              <FeaturedGuideHero
                featured={featured}
                onCityPress={handleSelectCity}
                onPress={() =>
                  router.push(
                    guideMobileRoute(featured.slug, featured.kind) as Href
                  )
                }
              />
            ) : null}

            <GuideFiltersBar
              cities={cities}
              hasGlobal={hasGlobal}
              isCityDropdownOpen={isCityDropdownOpen}
              onCityChange={handleSelectCity}
              onTabChange={(nextTab) => {
                setSelectedTab(nextTab);
                setIsCityDropdownOpen(false);
              }}
              onToggleCityDropdown={() =>
                setIsCityDropdownOpen((prev) => !prev)
              }
              selectedCity={selectedCity}
              selectedTab={selectedTab}
            />

            {visibleGuides.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.stateText}>
                  {guides.length === 0
                    ? 'No published guides yet.'
                    : 'No guides match this filter.'}
                </Text>
                {selectedCity !== 'all' ? (
                  <Pressable
                    accessibilityLabel="Clear city filter"
                    accessibilityRole="button"
                    onPress={() => setSelectedCity('all')}
                    style={({ pressed }) => [
                      styles.clearFilterButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.clearFilterText}>SHOW ALL CITIES</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.feedList}>
                {visibleGuides.map((item) => (
                  <GuideFeedCard
                    key={item.id}
                    item={item}
                    onCityPress={handleSelectCity}
                    onPress={() =>
                      router.push(guideMobileRoute(item.slug, item.kind) as Href)
                    }
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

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
    backgroundColor: colors.surfaceLight,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: colors.surfaceLight,
  },
  feedList: {
    backgroundColor: colors.surfaceLight,
  },
  stateBox: {
    paddingHorizontal: 24,
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
  },
  emptyBox: {
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: 'center',
    gap: 14,
  },
  errorTitle: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 18,
  },
  stateText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    height: 42,
    paddingHorizontal: 20,
    backgroundColor: colors.textOnLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  clearFilterButton: {
    height: 40,
    paddingHorizontal: 16,
    backgroundColor: colors.surfaceLightMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearFilterText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
