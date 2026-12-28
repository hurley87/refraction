import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import { usePerkClaimDetails } from '@/hooks/use-rewards';
import { recordInPersonClaim, redeemPerkCode } from '@/lib/api';
import {
  buildPerkShareUrl,
  formatPerkDateLabel,
  formatPerkTypeLabel,
  getPerkImageUrl,
  resolvePerkClaimMode,
  type PerkDto,
  type UserPerkRedemptionDto,
} from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

export interface RewardDetailSheetProps {
  perk: PerkDto | null;
  isAuthenticated: boolean;
  walletAddress?: string;
  userPoints: number;
  redemptions: readonly UserPerkRedemptionDto[];
  onClose: () => void;
  onRequireSignIn: (perkId: string) => void;
  onInPersonClaimed: (perkId: string, claimCountToday: number) => void;
  onRedemptionCompleted: () => Promise<void>;
}

async function openExternalLink(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    void Linking.openURL(url).catch(() => {});
  }
}

/**
 * Reward detail & claim bottom sheet matching Figma frame `24:570` (`Rewards · Detail sheet`).
 * Supports online links, copyable universal/individual discount codes, in-person claims,
 * points threshold checks, and sign-in gate.
 */
export function RewardDetailSheet({
  perk,
  isAuthenticated,
  walletAddress,
  userPoints,
  redemptions,
  onClose,
  onRequireSignIn,
  onInPersonClaimed,
  onRedemptionCompleted,
}: RewardDetailSheetProps) {
  const insets = useSafeAreaInsets();
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    setIssuedCode(null);
    setCopied(false);
    setClaimError(null);
    setIsClaiming(false);
  }, [perk?.id]);

  const { codeListing, inPersonStatus, refetchInPersonStatus } =
    usePerkClaimDetails(perk, walletAddress, Boolean(perk));

  if (!perk) return null;

  const imageUri = getPerkImageUrl(perk, false);
  const typeLabel = formatPerkTypeLabel(perk.type).toUpperCase();
  const dateLabel = formatPerkDateLabel(perk).toUpperCase();
  const cityLabel = perk.location?.trim().toUpperCase();
  const badgeText = [typeLabel, dateLabel].filter(Boolean).join(' · ');

  const existingRedemption = redemptions.find((r) => r.perk_id === perk.id);
  const universalCode = codeListing?.codes[0]?.code?.trim() || null;
  const individualCode =
    existingRedemption?.perk_discount_codes?.code?.trim() || issuedCode;

  const claimMode = resolvePerkClaimMode({
    perk,
    universalCode,
    individualCode,
    hasIndividualCodes: codeListing?.hasIndividualCodes ?? false,
  });

  const needsPoints = perk.points_threshold > 0 && userPoints < perk.points_threshold;
  const claimedToday = Boolean(inPersonStatus?.claimed_today);

  const handleShare = async () => {
    try {
      await Share.share({
        title: perk.title,
        message: `${perk.title} — ${buildPerkShareUrl(perk.id)}`,
        url: buildPerkShareUrl(perk.id),
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  const handleCopyCode = async (code: string) => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrimaryClaim = async () => {
    setClaimError(null);

    if (!isAuthenticated) {
      onRequireSignIn(perk.id);
      return;
    }

    if (needsPoints) return;

    if (claimMode.kind === 'online-link') {
      await openExternalLink(claimMode.url);
      return;
    }

    if (claimMode.kind === 'code-ready') {
      if (claimMode.websiteUrl) {
        await openExternalLink(claimMode.websiteUrl);
      } else {
        await handleCopyCode(claimMode.code);
      }
      return;
    }

    if (!walletAddress) {
      setClaimError('Your member wallet is still initializing. Try again in a moment.');
      return;
    }

    if (claimMode.kind === 'redeem-individual') {
      setIsClaiming(true);
      try {
        const redemption = await redeemPerkCode({
          perkId: perk.id,
          walletAddress,
        });
        const code = redemption.perk_discount_codes?.code?.trim();
        if (!code) {
          throw new Error('Failed to issue discount code.');
        }
        setIssuedCode(code);
        await onRedemptionCompleted();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to claim reward.';
        if (/already redeemed/i.test(msg)) {
          await onRedemptionCompleted();
        }
        setClaimError(msg);
      } finally {
        setIsClaiming(false);
      }
      return;
    }

    // In-person claim
    if (claimedToday) return;
    setIsClaiming(true);
    try {
      const result = await recordInPersonClaim({
        perkId: perk.id,
        walletAddress,
      });
      await refetchInPersonStatus();
      onInPersonClaimed(perk.id, result.claim_count_today);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to claim reward.';
      if (/CLAIMED TODAY/i.test(msg)) {
        await refetchInPersonStatus();
      }
      setClaimError(msg);
    } finally {
      setIsClaiming(false);
    }
  };

  const renderHelperLine = () => {
    if (!isAuthenticated) {
      return 'IRL membership is free. Sign in to unlock and claim this reward.';
    }
    if (needsPoints) {
      return `Requires ${perk.points_threshold.toLocaleString('en-US')} points (you have ${userPoints.toLocaleString('en-US')}).`;
    }
    if (claimMode.kind === 'in-person' && claimedToday) {
      return 'You have already claimed this in-person reward today.';
    }
    if (claimMode.kind === 'code-ready') {
      return claimMode.websiteUrl
        ? 'Copy your code below, then continue to the partner site.'
        : 'Copy your code below to redeem this reward.';
    }
    return 'Click the button to claim your reward.';
  };

  const primaryCtaLabel = () => {
    if (!isAuthenticated) return 'SIGN IN TO CLAIM';
    if (needsPoints) {
      return `REQUIRES ${perk.points_threshold.toLocaleString('en-US')} PTS`;
    }
    if (isClaiming) return 'CLAIMING…';
    if (claimMode.kind === 'in-person' && claimedToday) return 'CLAIMED TODAY';
    if (claimMode.kind === 'code-ready') {
      return claimMode.websiteUrl ? 'CLAIM ONLINE' : copied ? 'CODE COPIED' : 'COPY CODE';
    }
    return 'CLAIM REWARD';
  };

  const isPrimaryDisabled =
    isClaiming ||
    (isAuthenticated && needsPoints) ||
    (isAuthenticated && claimMode.kind === 'in-person' && claimedToday);

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
      transparent
      visible={Boolean(perk)}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityLabel="Close reward details"
          onPress={onClose}
          style={StyleSheet.absoluteFillObject}
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 20) + 8 },
          ]}
        >
          <View style={styles.grabberRow}>
            <View style={styles.grabber} />
          </View>

          <View style={styles.toolsRow}>
            <Pressable
              accessibilityLabel="Share reward"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => void handleShare()}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Text style={styles.shareText}>Share reward</Text>
            </Pressable>

            <Pressable
              accessibilityLabel="Close"
              accessibilityRole="button"
              hitSlop={10}
              onPress={onClose}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Text style={styles.closeIcon}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            bounces={false}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {imageUri ? (
              <View style={styles.heroThumbWrap}>
                <Image
                  accessibilityIgnoresInvertColors
                  resizeMode="cover"
                  source={{ uri: imageUri }}
                  style={StyleSheet.absoluteFillObject}
                />
              </View>
            ) : null}

            <Text style={styles.title}>{perk.title}</Text>

            {perk.description ? (
              <Text style={styles.description}>{perk.description}</Text>
            ) : null}

            <View style={styles.badgesRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{badgeText}</Text>
              </View>
              {cityLabel ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cityLabel}</Text>
                </View>
              ) : null}
              {perk.points_threshold > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {`${perk.points_threshold.toLocaleString('en-US')} PTS`}
                  </Text>
                </View>
              ) : null}
            </View>

            {isAuthenticated && !needsPoints && claimMode.kind === 'code-ready' ? (
              <Pressable
                accessibilityLabel="Copy discount code"
                accessibilityRole="button"
                onPress={() => void handleCopyCode(claimMode.code)}
                style={({ pressed }) => [
                  styles.codeBox,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.codeLeft}>
                  <Text style={styles.codeLabel}>YOUR CODE</Text>
                  <Text selectable style={styles.codeValue}>
                    {claimMode.code}
                  </Text>
                </View>
                <Text style={styles.copyTag}>
                  {copied ? 'COPIED ✓' : 'COPY'}
                </Text>
              </Pressable>
            ) : null}

            <Text style={styles.helperText}>{renderHelperLine()}</Text>

            {claimError ? (
              <Text style={styles.errorText}>{claimError}</Text>
            ) : null}

            <Pressable
              accessibilityLabel={primaryCtaLabel()}
              accessibilityRole="button"
              disabled={isPrimaryDisabled}
              onPress={() => void handlePrimaryClaim()}
              style={({ pressed }) => [
                styles.ctaButton,
                isPrimaryDisabled && styles.ctaButtonDisabled,
                pressed && !isPrimaryDisabled && styles.pressed,
              ]}
            >
              <Text style={styles.ctaText}>{primaryCtaLabel()}</Text>
              {isClaiming ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <ArrowRightIcon color="#FFFFFF" size={18} />
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '88%',
    paddingHorizontal: 16,
  },
  grabberRow: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grabber: {
    width: 32,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.grabberLight,
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  shareText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 14,
  },
  closeIcon: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 26,
    lineHeight: 28,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 8,
  },
  heroThumbWrap: {
    width: '100%',
    height: 196,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 27,
    lineHeight: 31,
  },
  description: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
    lineHeight: 21,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    height: 25,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.dividerLight,
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  codeBox: {
    backgroundColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  codeLeft: {
    flex: 1,
    gap: 2,
  },
  codeLabel: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  codeValue: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 18,
  },
  copyTag: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  helperText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 19,
  },
  errorText: {
    color: '#DC2626',
    fontFamily: typography.regular,
    fontSize: 13,
  },
  ctaButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  ctaButtonDisabled: {
    opacity: 0.45,
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
