import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HamburgerIcon, IrlLogoBlack } from '@/components/icons/irl-icons';
import type { RewardsTab } from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

export interface RewardsHeaderProps {
  activeTab: RewardsTab;
  profileInitial?: string;
  onLogoPress: () => void;
  onProfilePress: () => void;
  onMenuPress: () => void;
}

/**
 * Light-surface Rewards/Tiers header + `#FFF450` yellow intro banner matching
 * Figma nodes `24:485`–`24:497` (`Rewards`) and `24:626` (`Tiers`).
 */
export function RewardsHeader({
  activeTab,
  profileInitial,
  onLogoPress,
  onProfilePress,
  onMenuPress,
}: RewardsHeaderProps) {
  const insets = useSafeAreaInsets();
  const isTiers = activeTab === 'tiers';

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityLabel="IRL Home"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onLogoPress}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <IrlLogoBlack width={70} height={56} />
        </Pressable>

        <View style={styles.rightActions}>
          <Pressable
            accessibilityLabel="Account Profile"
            accessibilityRole="button"
            hitSlop={6}
            onPress={onProfilePress}
            style={({ pressed }) => [
              styles.profileAvatar,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.profileAvatarText}>
              {profileInitial ? profileInitial.toUpperCase() : '?'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Open navigation menu"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onMenuPress}
            style={({ pressed }) => [
              styles.menuButton,
              pressed && styles.pressed,
            ]}
          >
            <HamburgerIcon color={colors.textOnLight} height={12} width={22} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.yellowBanner, isTiers && styles.yellowBannerTiers]}>
        <Text style={styles.bannerTitle}>
          {isTiers ? 'Tiers' : 'Rewards'}
        </Text>
        {!isTiers ? (
          <Text style={styles.bannerSubtitle}>
            Curated perks from our partners across the IRL Venue Network. From
            free drinks to hotel stays to guest list spots, we got you.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surfaceLight,
    zIndex: 20,
  },
  topBar: {
    height: 66,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceLight,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceLightPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    color: '#50545B',
    fontFamily: typography.bold,
    fontSize: 20,
    lineHeight: 24,
  },
  menuButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yellowBanner: {
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  yellowBannerTiers: {
    minHeight: 49,
    alignItems: 'center',
    paddingVertical: 8,
  },
  bannerTitle: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 25,
    lineHeight: 31,
  },
  bannerSubtitle: {
    flex: 1,
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.72,
  },
});
