import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import { colors, typography } from '@/lib/theme';

export interface GuideRewardsBannerProps {
  onPress: () => void;
}

/**
 * Full-bleed `#FFF450` rewards banner shown on City Guide articles
 * matching Figma nodes `24:386`–`24:392`.
 */
export function GuideRewardsBanner({ onPress }: GuideRewardsBannerProps) {
  return (
    <View style={styles.container}>
      <View style={styles.introRow}>
        <Text style={styles.title}>Rewards</Text>
        <Text style={styles.subtitle}>
          Free drinks, guest list, and hotel stays for members.
        </Text>
      </View>

      <Pressable
        accessibilityLabel="Go to rewards"
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.ctaButton, pressed && styles.pressed]}
      >
        <Text style={styles.ctaText}>GO TO REWARDS</Text>
        <ArrowRightIcon color="#FFFFFF" size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    gap: 6,
  },
  introRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    flex: 1,
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 16,
  },
  ctaButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 16,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
});
