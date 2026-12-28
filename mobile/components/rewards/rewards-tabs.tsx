import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RewardsTab } from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

export interface RewardsTabsProps {
  activeTab: RewardsTab;
  onTabChange: (tab: RewardsTab) => void;
}

/**
 * `REWARDS` / `TIERS` underline tabs matching Figma nodes `24:498`–`24:503`
 * and `24:544`–`24:551`.
 */
export function RewardsTabs({ activeTab, onTabChange }: RewardsTabsProps) {
  return (
    <View accessibilityRole="tablist" style={styles.container}>
      {(
        [
          { id: 'rewards', label: 'REWARDS' },
          { id: 'tiers', label: 'TIERS' },
        ] as const
      ).map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onTabChange(tab.id)}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
              {tab.label}
            </Text>
            <View
              style={[
                styles.underline,
                isActive && styles.underlineActive,
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    height: 40,
    paddingHorizontal: 16,
    backgroundColor: colors.surfaceLight,
  },
  tab: {
    minWidth: 60,
    paddingVertical: 6,
    gap: 6,
  },
  tabText: {
    color: colors.textOnLightSubtle,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  tabTextActive: {
    color: colors.textOnLight,
  },
  underline: {
    height: 2,
    width: 60,
    backgroundColor: 'transparent',
  },
  underlineActive: {
    backgroundColor: colors.textOnLight,
  },
  pressed: {
    opacity: 0.72,
  },
});
