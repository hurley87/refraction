import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { getApiBaseUrl } from '@/lib/config';
import {
  formatTierPointRange,
  resolveTierForPoints,
  type TierDto,
} from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

const TIER_ROW_TONES = ['#F1F1EF', '#E8E8E4', '#EFEDE1', '#E5E4DC'] as const;

export interface RewardsTiersListProps {
  tiers: readonly TierDto[];
  userPoints: number;
  isAuthenticated: boolean;
  isLoading: boolean;
}

async function openWebPath(path: string) {
  const url = `${getApiBaseUrl().replace(/\/+$/, '')}${path}`;
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    void Linking.openURL(url).catch(() => {});
  }
}

/**
 * Membership tiers view matching Figma frame `24:613` (`Rewards · Tiers`)
 * and web `RewardsTiersView`. Tapping any tier expands its point range and description.
 */
export function RewardsTiersList({
  tiers,
  userPoints,
  isAuthenticated,
  isLoading,
}: RewardsTiersListProps) {
  const currentTier = isAuthenticated
    ? resolveTierForPoints(tiers, userPoints)
    : null;
  const [expandedTierId, setExpandedTierId] = useState<string | null>(null);

  if (isLoading && tiers.length === 0) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator color={colors.textOnLight} size="small" />
        <Text style={styles.mutedText}>Loading tiers…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tierList}>
        {tiers.map((tier, index) => {
          const isCurrent = currentTier?.id === tier.id;
          const isExpanded = expandedTierId === tier.id || isCurrent;
          const backgroundColor = isCurrent
            ? colors.accent
            : TIER_ROW_TONES[index % TIER_ROW_TONES.length];

          return (
            <Pressable
              key={tier.id}
              accessibilityLabel={`${tier.title} tier`}
              accessibilityRole="button"
              accessibilityState={{ expanded: isExpanded }}
              onPress={() =>
                setExpandedTierId((prev) => (prev === tier.id ? null : tier.id))
              }
              style={({ pressed }) => [
                styles.tierCard,
                { backgroundColor },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.tierHeaderRow}>
                <View style={styles.tierTitleStack}>
                  <Text style={styles.tierTitle}>{tier.title}</Text>
                  {isCurrent ? (
                    <Text style={styles.yourTierBadge}>
                      {`YOUR TIER · ${userPoints.toLocaleString('en-US')} PTS`}
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.chevron}>{isExpanded ? '⌄' : '›'}</Text>
              </View>

              {isExpanded ? (
                <View style={styles.tierDetails}>
                  <Text style={styles.pointRange}>
                    {formatTierPointRange(tier)}
                  </Text>
                  {tier.description ? (
                    <Text style={styles.tierDescription}>
                      {tier.description}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.earnSection}>
        <Text style={styles.earnHeading}>How to earn points</Text>
        <Text style={styles.earnBody}>
          You earn IRL Points by checking into participating venues, attending
          eligible events, and completing activities in the app.
        </Text>

        <View style={styles.earnLinks}>
          <Pressable
            accessibilityRole="link"
            onPress={() => void openWebPath('/interactive-map')}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Text style={styles.earnLinkText}>Check in on the map →</Text>
          </Pressable>

          <Pressable
            accessibilityRole="link"
            onPress={() => void openWebPath('/faq#earn-points')}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Text style={styles.earnLinkText}>
              How do I earn more points? →
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 20,
    backgroundColor: colors.surfaceLight,
  },
  loadingBox: {
    paddingVertical: 56,
    alignItems: 'center',
    gap: 10,
  },
  mutedText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
  },
  tierList: {
    gap: 13,
  },
  tierCard: {
    minHeight: 87,
    paddingHorizontal: 16,
    paddingVertical: 20,
    justifyContent: 'center',
    gap: 10,
  },
  tierHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  tierTitleStack: {
    flex: 1,
    gap: 4,
  },
  tierTitle: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 24,
    lineHeight: 29,
  },
  yourTierBadge: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  chevron: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 22,
    lineHeight: 24,
  },
  tierDetails: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(21, 21, 21, 0.16)',
  },
  pointRange: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  tierDescription: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 19,
  },
  earnSection: {
    borderTopWidth: 1,
    borderTopColor: colors.dividerLight,
    paddingTop: 18,
    gap: 10,
  },
  earnHeading: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 21,
    lineHeight: 27,
  },
  earnBody: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  earnLinks: {
    gap: 10,
    paddingTop: 4,
  },
  earnLinkText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.78,
  },
});
