import { useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Svg, { Path } from 'react-native-svg';
import {
  getAllUserEmbeddedEthereumWallets,
  usePrivy,
} from '@privy-io/expo';
import { ChevronLeftIcon } from '@/components/icons/irl-icons';
import { usePlayerSync } from '@/hooks/use-player-sync';
import { fetchActivePerks, fetchPerkById } from '@/lib/api';
import {
  buildPerkShareUrl,
  getPerkImageUrl,
  type PerkDto,
} from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

function paramToString(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ?? '';
}

function formatClaimDateTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/**
 * Show-to-staff in-person perk claim success screen matching web
 * `app/rewards/claim/success/page.tsx`.
 */
export default function RewardClaimSuccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ perkId?: string; claimCount?: string }>();
  const perkId = paramToString(params.perkId);

  const { user } = usePrivy();
  const wallet = user ? getAllUserEmbeddedEthereumWallets(user)[0] : undefined;
  const { player, effectiveUsername } = usePlayerSync(wallet?.address);

  const claimedAt = useMemo(() => formatClaimDateTime(new Date()), []);
  const queryClient = useQueryClient();

  const cachedPerk = useMemo(() => {
    const list = queryClient.getQueryData<PerkDto[]>(['mobile-perks-active']);
    return list?.find((item) => item.id === perkId);
  }, [perkId, queryClient]);

  const { data: perk, isLoading, isError } = useQuery({
    queryKey: ['mobile-perk-detail', perkId],
    enabled: Boolean(perkId) && !cachedPerk,
    initialData: cachedPerk,
    queryFn: async () => {
      try {
        return await fetchPerkById(perkId);
      } catch {
        const list = await fetchActivePerks();
        const found = list.find((item) => item.id === perkId);
        if (!found) {
          throw new Error('Reward not found');
        }
        return found;
      }
    },
  });

  const emailAccount = user?.linked_accounts?.find(
    (account) => account.type === 'email'
  );
  const privyEmail =
    emailAccount &&
    'address' in emailAccount &&
    typeof emailAccount.address === 'string'
      ? emailAccount.address
      : null;
  const displayEmail = player?.email?.trim() || privyEmail || null;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/rewards' as Href);
  };

  const handleShare = async () => {
    if (!perk) return;
    try {
      await Share.share({
        title: perk.title,
        message: `Just claimed ${perk.title} on IRL — ${buildPerkShareUrl(perk.id)}`,
        url: buildPerkShareUrl(perk.id),
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  if (!perkId || isError || (!isLoading && !perk)) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <Text style={styles.mutedText}>Reward not found.</Text>
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [styles.backCta, pressed && styles.pressed]}
        >
          <Text style={styles.backCtaText}>BACK TO REWARDS</Text>
        </Pressable>
      </View>
    );
  }

  if (isLoading || !perk) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <ActivityIndicator color={colors.textOnLight} size="small" />
      </View>
    );
  }

  const heroImageUri = getPerkImageUrl(perk, false);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 24) + 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrap}>
          {heroImageUri ? (
            <Image
              accessibilityIgnoresInvertColors
              resizeMode="cover"
              source={{ uri: heroImageUri }}
              style={StyleSheet.absoluteFillObject}
            />
          ) : null}

          <View style={styles.yellowOverlay} />

          <View style={styles.checkCenter}>
            <Svg width={132} height={132} viewBox="0 0 162 162" fill="none">
              <Path
                d="M111.229 20.25L68.6177 114.563L49.7055 74.46L19.6172 74.2863L50.1606 135H59.644H80.4673H89.532L141.117 20.25H111.229Z"
                fill="#FFFFFF"
              />
            </Svg>
          </View>

          <Pressable
            accessibilityLabel="Back to rewards"
            accessibilityRole="button"
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backCircle,
              { top: Math.max(insets.top, 12) + 8 },
              pressed && styles.pressed,
            ]}
          >
            <ChevronLeftIcon color={colors.textOnLight} size={20} />
          </Pressable>

          <View style={styles.heroBottomBar}>
            <Text style={styles.heroBarEyebrow}>REWARD CLAIMED</Text>
            <Text numberOfLines={2} style={styles.heroBarTitle}>
              {perk.title}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.successTitle}>Success!</Text>

          <View style={styles.instructionBlock}>
            <Text style={styles.instructionLabel}>HOW TO CLAIM</Text>
            <Text style={styles.instructionBody}>
              Show this screen to the staff to claim your perk.
            </Text>
          </View>

          <View style={styles.detailsTable}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>CLAIMED AT</Text>
              <Text style={styles.detailValue}>{claimedAt}</Text>
            </View>

            {effectiveUsername ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>MEMBER</Text>
                <Text style={styles.detailValue}>{effectiveUsername}</Text>
              </View>
            ) : null}

            {displayEmail ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>EMAIL</Text>
                <Text style={styles.detailValue}>{displayEmail}</Text>
              </View>
            ) : null}

            {perk.location ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>LOCATION</Text>
                <Text style={styles.detailValue}>{perk.location}</Text>
              </View>
            ) : null}
          </View>

          <Pressable
            accessibilityLabel="Share claimed reward"
            accessibilityRole="button"
            onPress={() => void handleShare()}
            style={({ pressed }) => [styles.shareCta, pressed && styles.pressed]}
          >
            <Text style={styles.shareCtaText}>SHARE THIS REWARD</Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Back to rewards"
            accessibilityRole="button"
            onPress={handleBack}
            style={({ pressed }) => [styles.doneCta, pressed && styles.pressed]}
          >
            <Text style={styles.doneCtaText}>BACK TO REWARDS</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
  },
  centered: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  mutedText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
  },
  heroWrap: {
    width: '100%',
    height: 360,
    backgroundColor: '#D4D4D4',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  yellowOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.accent,
    opacity: 0.62,
  },
  checkCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCircle: {
    position: 'absolute',
    left: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottomBar: {
    backgroundColor: 'rgba(21, 21, 21, 0.86)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 2,
  },
  heroBarEyebrow: {
    color: colors.accent,
    fontFamily: typography.bold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  heroBarTitle: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 23,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 18,
  },
  successTitle: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 30,
    lineHeight: 35,
  },
  instructionBlock: {
    gap: 6,
  },
  instructionLabel: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  instructionBody: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 16,
    lineHeight: 22,
  },
  detailsTable: {
    borderTopWidth: 1,
    borderTopColor: colors.dividerLight,
  },
  detailRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
    gap: 4,
  },
  detailLabel: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  detailValue: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 15,
  },
  shareCta: {
    height: 44,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareCtaText: {
    color: colors.accentText,
    fontFamily: typography.bold,
    fontSize: 14,
    letterSpacing: 0.4,
  },
  doneCta: {
    height: 44,
    backgroundColor: colors.textOnLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneCtaText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 14,
    letterSpacing: 0.4,
  },
  backCta: {
    height: 42,
    paddingHorizontal: 20,
    backgroundColor: colors.textOnLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCtaText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
