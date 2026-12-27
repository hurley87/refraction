import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { EditorialBlocks } from '@/components/city-guides/editorial-blocks';
import { GuideContributorsSection } from '@/components/city-guides/guide-contributors-section';
import { GuideMarkdown } from '@/components/city-guides/guide-markdown';
import { HighlightedTitle } from '@/components/city-guides/highlighted-title';
import { MobileNavigationMenu } from '@/components/layout/mobile-navigation-menu';
import { useGuideDetail } from '@/hooks/use-guides';
import { resolveGuideAssetUrl } from '@/lib/guides';
import type { MobileNavItem } from '@/lib/navigation-items';
import { clearCachedPlayer } from '@/lib/storage';
import { colors, typography } from '@/lib/theme';

/**
 * Editorial detail screen matching Figma frame `24:407` (`Editorial detail`)
 * and web `app/city-guides/editorial/[slug]/page.tsx`.
 */
export default function EditorialDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { user, logout, getAccessToken } = usePrivy();
  const { login } = useLogin();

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

  const { data, isLoading, isRefetching, error, refetch } = useGuideDetail(
    slug,
    {
      isAuthenticated,
      getAccessToken,
    }
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/city-guides?type=editorial' as Href);
  };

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
            <Text style={styles.stateText}>Loading editorial…</Text>
          </View>
        ) : error && !data ? (
          <View style={styles.stateBox}>
            <Text style={styles.errorTitle}>Unable to load editorial</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable
              accessibilityLabel="Retry loading editorial"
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
                  <Text style={styles.kindBadgeText}>EDITORIAL</Text>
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

              {data.kind === 'editorial' ? (
                <EditorialBlocks blocks={data.blocks} />
              ) : null}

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
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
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
    gap: 18,
  },
  heroImageWrap: {
    width: '100%',
    height: 450,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  leadHeadline: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 15,
    lineHeight: 21,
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
