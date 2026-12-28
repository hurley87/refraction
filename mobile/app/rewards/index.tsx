import { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  getAllUserEmbeddedEthereumWallets,
  usePrivy,
} from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import { MobileNavigationMenu } from '@/components/layout/mobile-navigation-menu';
import { LatestRewardHero } from '@/components/rewards/latest-reward-hero';
import { RewardDetailSheet } from '@/components/rewards/reward-detail-sheet';
import { RewardFeedCard } from '@/components/rewards/reward-feed-card';
import {
  RewardsFilterBar,
  type ActiveRewardsDropdown,
} from '@/components/rewards/rewards-filter-bar';
import { RewardsHeader } from '@/components/rewards/rewards-header';
import { RewardsTabs } from '@/components/rewards/rewards-tabs';
import { RewardsTiersList } from '@/components/rewards/rewards-tiers-list';
import { usePlayerSync } from '@/hooks/use-player-sync';
import { useRewards } from '@/hooks/use-rewards';
import { submitRewardGateSignup } from '@/lib/api';
import type { MobileNavItem } from '@/lib/navigation-items';
import {
  filterPerks,
  sortFeedRewards,
  type PerkDto,
  type RewardsTab,
} from '@/lib/rewards';
import { clearCachedPlayer } from '@/lib/storage';
import { colors, typography } from '@/lib/theme';

function paramToString(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed || null;
}

/**
 * Rewards & Tiers screen matching Figma board `24:450` (`Rewards home`,
 * `Browse and filter`, `Reward detail`, and `Tiers`).
 */
export default function RewardsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const params = useLocalSearchParams<{ tab?: string; perkId?: string }>();

  const { user, logout, getAccessToken } = usePrivy();
  const { login } = useLogin();
  const wallet = user ? getAllUserEmbeddedEthereumWallets(user)[0] : undefined;
  const { player } = usePlayerSync(wallet?.address);

  const initialTab: RewardsTab =
    paramToString(params.tab)?.toLowerCase() === 'tiers' ? 'tiers' : 'rewards';
  const deepLinkPerkId = paramToString(params.perkId);

  const [activeTab, setActiveTab] = useState<RewardsTab>(initialTab);
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<ActiveRewardsDropdown>(null);
  const [selectedPerk, setSelectedPerk] = useState<PerkDto | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const deepLinkHandledRef = useRef(false);
  const pendingGateRewardIdRef = useRef<string | null>(null);

  const isAuthenticated = Boolean(user);
  const userPoints = player?.total_points ?? 0;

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
    perks,
    latestReward,
    cities,
    types,
    tiers,
    redemptions,
    isLoadingPerks,
    isLoadingTiers,
    isRefetching,
    error,
    refetchAll,
    invalidateRedemptions,
  } = useRewards(wallet?.address);

  // Open deep-linked perk detail sheet once perks load (e.g. from Home preview).
  useEffect(() => {
    if (
      deepLinkHandledRef.current ||
      !deepLinkPerkId ||
      isLoadingPerks ||
      perks.length === 0
    ) {
      return;
    }
    const found = perks.find((perk) => perk.id === deepLinkPerkId);
    if (!found) return;
    deepLinkHandledRef.current = true;
    setActiveTab('rewards');
    setSelectedPerk(found);
  }, [deepLinkPerkId, isLoadingPerks, perks]);

  // After a member signs in from a reward claim gate, record gate-signup & reopen perk.
  useEffect(() => {
    if (!isAuthenticated || !pendingGateRewardIdRef.current) return;
    const rewardId = pendingGateRewardIdRef.current;
    pendingGateRewardIdRef.current = null;

    const reopened = perks.find((p) => p.id === rewardId);
    if (reopened) {
      setSelectedPerk(reopened);
    }

    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        await submitRewardGateSignup({ accessToken: token, rewardId });
      } catch {
        // Non-blocking attribution/player upsert.
      }
    })();
  }, [getAccessToken, isAuthenticated, perks]);

  const hasActiveFilter = selectedCity !== 'all' || selectedType !== 'all';

  const feedPerks = useMemo(() => {
    if (hasActiveFilter) {
      return sortFeedRewards(
        filterPerks(perks, { city: selectedCity, type: selectedType })
      );
    }
    return sortFeedRewards(perks, latestReward?.id);
  }, [hasActiveFilter, latestReward?.id, perks, selectedCity, selectedType]);

  const handleLogin = async (gateRewardId?: string) => {
    if (gateRewardId) {
      pendingGateRewardIdRef.current = gateRewardId;
      setSelectedPerk(null);
    }
    try {
      await login({ loginMethods: ['email'] });
    } catch {
      pendingGateRewardIdRef.current = null;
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
    if (route === '/rewards') {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    router.push(route as Href);
  };

  const handleClearFilters = () => {
    setSelectedCity('all');
    setSelectedType('all');
    setOpenDropdown(null);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <RewardsHeader
        activeTab={activeTab}
        onLogoPress={() => router.push('/' as Href)}
        onMenuPress={() => setIsMenuOpen(true)}
        onProfilePress={handleProfilePress}
        profileInitial={profileInitial}
      />

      <RewardsTabs
        activeTab={activeTab}
        onTabChange={(nextTab) => {
          setActiveTab(nextTab);
          setOpenDropdown(null);
        }}
      />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 28 },
        ]}
        refreshControl={
          <RefreshControl
            onRefresh={() => void refetchAll()}
            refreshing={isRefetching}
            tintColor={colors.textOnLight}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'tiers' ? (
          <RewardsTiersList
            isAuthenticated={isAuthenticated}
            isLoading={isLoadingTiers}
            tiers={tiers}
            userPoints={userPoints}
          />
        ) : isLoadingPerks && perks.length === 0 ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={colors.textOnLight} size="small" />
            <Text style={styles.stateText}>Loading rewards…</Text>
          </View>
        ) : error && perks.length === 0 ? (
          <View style={styles.stateBox}>
            <Text style={styles.errorTitle}>Unable to load rewards</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable
              accessibilityLabel="Retry loading rewards"
              accessibilityRole="button"
              onPress={() => void refetchAll()}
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
            {!hasActiveFilter && latestReward ? (
              <LatestRewardHero
                onClaimPress={() => setSelectedPerk(latestReward)}
                onOpenDetails={() => setSelectedPerk(latestReward)}
                perk={latestReward}
              />
            ) : null}

            <RewardsFilterBar
              cities={cities}
              onSelectCity={(city) => {
                setSelectedCity(city);
                setOpenDropdown(null);
              }}
              onSelectType={(type) => {
                setSelectedType(type);
                setOpenDropdown(null);
              }}
              onToggleDropdown={(which) =>
                setOpenDropdown((prev) => (prev === which ? null : which))
              }
              openDropdown={openDropdown}
              selectedCity={selectedCity}
              selectedType={selectedType}
              types={types}
            />

            {feedPerks.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.stateText}>
                  {perks.length === 0
                    ? 'No active rewards right now.'
                    : 'No rewards match these filters.'}
                </Text>
                {hasActiveFilter ? (
                  <Pressable
                    accessibilityLabel="Clear reward filters"
                    accessibilityRole="button"
                    onPress={handleClearFilters}
                    style={({ pressed }) => [
                      styles.clearButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.clearButtonText}>CLEAR FILTERS</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.feedList}>
                {feedPerks.map((perk) => (
                  <RewardFeedCard
                    key={perk.id}
                    onPress={() => setSelectedPerk(perk)}
                    perk={perk}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <RewardDetailSheet
        isAuthenticated={isAuthenticated}
        onClose={() => setSelectedPerk(null)}
        onInPersonClaimed={(perkId, claimCountToday) => {
          setSelectedPerk(null);
          router.push(
            `/rewards/claim-success?perkId=${encodeURIComponent(
              perkId
            )}&claimCount=${claimCountToday}` as Href
          );
        }}
        onRedemptionCompleted={invalidateRedemptions}
        onRequireSignIn={(perkId) => void handleLogin(perkId)}
        perk={selectedPerk}
        redemptions={redemptions}
        userPoints={userPoints}
        walletAddress={wallet?.address}
      />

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
  clearButton: {
    height: 40,
    paddingHorizontal: 16,
    backgroundColor: colors.surfaceLightMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
