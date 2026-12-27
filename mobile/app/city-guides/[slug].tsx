import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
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
import * as WebBrowser from 'expo-web-browser';
import { usePrivy } from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import { CityGuideLocationsSection } from '@/components/city-guides/city-guide-locations-section';
import { CityGuidesHeader } from '@/components/city-guides/city-guides-header';
import { EditorialBlocks } from '@/components/city-guides/editorial-blocks';
import { GuideContributorsSection } from '@/components/city-guides/guide-contributors-section';
import { GuideMarkdown } from '@/components/city-guides/guide-markdown';
import { GuideRewardsBanner } from '@/components/city-guides/guide-rewards-banner';
import { HighlightedTitle } from '@/components/city-guides/highlighted-title';
import { MobileNavigationMenu } from '@/components/layout/mobile-navigation-menu';
import { useGuideDetail } from '@/hooks/use-guides';
import { unlockCityGuideLocations } from '@/lib/api';
import {
  buildGuideWebMapUrl,
  buildRewardsWebUrl,
  resolveGuideAssetUrl,
  type CityGuideUnlockLocationsDto,
} from '@/lib/guides';
import type { MobileNavItem } from '@/lib/navigation-items';
import { clearCachedPlayer } from '@/lib/storage';
import { colors, typography } from '@/lib/theme';

async function openInAppBrowser(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    void Linking.openURL(url).catch(() => {});
  }
}

/**
 * City Guide detail screen matching Figma frame `24:344` (`Guide detail`)
 * with full web parity (rewards banner, map CTA, venue cards, member gate, contributors).
 */
export default function CityGuideDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { user, logout, getAccessToken } = usePrivy();
  const { login } = useLogin();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [unlockedLocations, setUnlockedLocations] =
    useState<CityGuideUnlockLocationsDto | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const fromGateRef = useRef(false);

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

  const { data, isLoading, isRefetching, error, refetch } = useGuideDetail(
    slug,
    {
      isAuthenticated,
      getAccessToken,
    }
  );

  // If the user authenticates from a gated guide, call the unlock API to record
  // membership and reveal all spots.
  useEffect(() => {
    if (
      !isAuthenticated ||
      !slug ||
      data?.kind !== 'city_guide' ||
      !data.locationGate ||
      unlockedLocations
    ) {
      return;
    }

    let cancelled = false;
    setIsUnlocking(true);
    setUnlockError(null);

    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) throw new Error('Missing access token');
        const unlocked = await unlockCityGuideLocations({
          slug,
          accessToken: token,
          fromGate: fromGateRef.current,
        });
        if (!cancelled) {
          fromGateRef.current = false;
          setUnlockedLocations(unlocked);
        }
      } catch (err) {
        if (!cancelled) {
          setUnlockError(
            err instanceof Error
              ? err.message
              : 'Unable to unlock locations right now.'
          );
        }
      } finally {
        if (!cancelled) setIsUnlocking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    data?.kind,
    data?.kind === 'city_guide' ? data.locationGate : null,
    getAccessToken,
    isAuthenticated,
    slug,
    unlockedLocations,
  ]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/city-guides' as Href);
  };

  const handleLogin = async (triggeredFromGate = false) => {
    if (triggeredFromGate) {
      fromGateRef.current = true;
    }
    try {
      await login({ loginMethods: ['email'] });
    } catch {
      fromGateRef.current = false;
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await clearCachedPlayer();
      await logout();
      setUnlockedLocations(null);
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
    void handleLogin(false);
  };

  const handleNavigate = (route: MobileNavItem['route']) => {
    router.push(route as Href);
  };

  const heroImageUri = resolveGuideAssetUrl(data?.guide.heroImageSrc);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <CityGuidesHeader
        onLeftAction={handleBack}
        onMenuPress={() => setIsMenuOpen(true)}
        onProfilePress={handleProfilePress}
        profileInitial={profileInitial}
        variant="article"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 32 },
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
        {isLoading && !data ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={colors.textOnLight} size="small" />
            <Text style={styles.stateText}>Loading guide…</Text>
          </View>
        ) : error && !data ? (
          <View style={styles.stateBox}>
            <Text style={styles.errorTitle}>Unable to load guide</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable
              accessibilityLabel="Retry loading guide"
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
        ) : data ? (
          <>
            <View style={styles.headerBlock}>
              <HighlightedTitle
                highlightWords={data.guide.titleHighlightWords}
                style={styles.articleTitle}
                title={data.guide.title}
              />

              <View style={styles.metaRow}>
                <View style={styles.kindBadge}>
                  <Text style={styles.kindBadgeText}>
                    {data.kind === 'editorial' ? 'EDITORIAL' : 'CITY GUIDE'}
                  </Text>
                </View>
                {data.contributorNames.length > 0 ? (
                  <Text numberOfLines={2} style={styles.wordsByText}>
                    {`WORDS BY  ${data.contributorNames
                      .join(' · ')
                      .toUpperCase()}`}
                  </Text>
                ) : null}
              </View>
            </View>

            {data.kind === 'city_guide' ? (
              <GuideRewardsBanner
                onPress={() => void openInAppBrowser(buildRewardsWebUrl())}
              />
            ) : null}

            <View style={styles.body}>
              {heroImageUri ? (
                <View style={styles.heroImageWrap}>
                  <Image
                    accessibilityIgnoresInvertColors
                    resizeMode="cover"
                    source={{ uri: heroImageUri }}
                    style={StyleSheet.absoluteFillObject}
                  />
                </View>
              ) : null}

              {data.guide.leadHeadline ? (
                <Text style={styles.leadHeadline}>
                  {data.guide.leadHeadline}
                </Text>
              ) : null}

              {data.guide.leadParagraphs.length > 0 ? (
                <View style={styles.leadParagraphs}>
                  {data.guide.leadParagraphs.map((paragraph, index) => (
                    <GuideMarkdown key={`lead-${index}`} markdown={paragraph} />
                  ))}
                </View>
              ) : null}

              {data.kind === 'city_guide' ? (
                <CityGuideLocationsSection
                  contributorNames={
                    unlockedLocations?.contributorNames ?? data.contributorNames
                  }
                  isAuthenticated={isAuthenticated}
                  isUnlocking={isUnlocking}
                  locationContributorByPlaceId={
                    unlockedLocations?.locationContributorByPlaceId ??
                    data.locationContributorByPlaceId
                  }
                  locationGate={unlockedLocations ? null : data.locationGate}
                  locationSections={
                    unlockedLocations?.locationSections ?? data.locationSections
                  }
                  mapImageSrc={data.guide.mapImageSrc}
                  onBecomeMember={() => void handleLogin(true)}
                  onOpenGuideMap={() =>
                    void openInAppBrowser(
                      buildGuideWebMapUrl(
                        data.guide.slug,
                        data.guide.mapListSlug
                      )
                    )
                  }
                  unlockError={unlockError}
                />
              ) : (
                <EditorialBlocks blocks={data.blocks} />
              )}

              <GuideContributorsSection contributors={data.contributors} />
            </View>
          </>
        ) : null}
      </ScrollView>

      <MobileNavigationMenu
        isAuthenticated={isAuthenticated}
        isLoggingOut={isLoggingOut}
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onLogin={() => void handleLogin(false)}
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
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 14,
    gap: 10,
  },
  articleTitle: {
    fontSize: 38,
    lineHeight: 43,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 36,
  },
  kindBadge: {
    height: 25,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
    justifyContent: 'center',
  },
  kindBadgeText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  wordsByText: {
    flex: 1,
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.3,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 18,
  },
  heroImageWrap: {
    width: '100%',
    height: 420,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  leadHeadline: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  leadParagraphs: {
    gap: 12,
  },
  stateBox: {
    paddingHorizontal: 24,
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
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
  pressed: {
    opacity: 0.78,
  },
});
