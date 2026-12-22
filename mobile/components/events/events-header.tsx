import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HamburgerIcon, IrlLogoBlack } from '@/components/icons/irl-icons';
import { colors, typography } from '@/lib/theme';

export interface EventsHeaderProps {
  profileInitial?: string;
  onLogoPress: () => void;
  onProfilePress: () => void;
  onMenuPress: () => void;
}

/**
 * Light-surface Events header + `#FFF450` yellow intro banner matching
 * Figma nodes `21:2` (`Production mobile navigation`) and `21:12` (`Events introduction`).
 */
export function EventsHeader({
  profileInitial,
  onLogoPress,
  onProfilePress,
  onMenuPress,
}: EventsHeaderProps) {
  const insets = useSafeAreaInsets();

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
            <HamburgerIcon color={colors.textOnLight} height={13} width={24} />
          </Pressable>
        </View>
      </View>

      <View style={styles.yellowBanner}>
        <Text style={styles.bannerTitle}>Events</Text>
        <Text style={styles.bannerSubtitle}>
          A curated global resource for the best clubs.
        </Text>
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
    height: 64,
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yellowBanner: {
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  bannerTitle: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 25,
    lineHeight: 30,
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
