import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import {
  formatPerkDateLabel,
  formatPerkTypeLabel,
  getPerkImageUrl,
  type PerkDto,
} from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

export interface LatestRewardHeroProps {
  perk: PerkDto;
  onOpenDetails: () => void;
  onClaimPress: () => void;
}

/**
 * Full-bleed `LATEST REWARD` featured card matching Figma nodes `24:504`–`24:517`.
 */
export function LatestRewardHero({
  perk,
  onOpenDetails,
  onClaimPress,
}: LatestRewardHeroProps) {
  const imageUri = getPerkImageUrl(perk, false);
  const typeLabel = formatPerkTypeLabel(perk.type).toUpperCase();
  const dateLabel = formatPerkDateLabel(perk).toUpperCase();

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityLabel={`${perk.title} — view details`}
        accessibilityRole="button"
        onPress={onOpenDetails}
        style={({ pressed }) => [styles.imageWrap, pressed && styles.pressed]}
      >
        {imageUri ? (
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFillObject}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Text style={styles.fallbackText}>IRL REWARDS</Text>
          </View>
        )}
      </Pressable>

      <View style={styles.details}>
        <Text style={styles.eyebrow}>LATEST REWARD</Text>

        <Pressable
          accessibilityLabel={perk.title}
          accessibilityRole="button"
          onPress={onOpenDetails}
          style={({ pressed }) => [styles.titleBlock, pressed && styles.pressed]}
        >
          <Text style={styles.title}>{perk.title}</Text>
          {perk.description ? (
            <Text numberOfLines={3} style={styles.description}>
              {perk.description}
            </Text>
          ) : null}
        </Pressable>

        <View style={styles.tagsRow}>
          <View style={styles.tagsLeft}>
            <View style={styles.typePill}>
              <Text numberOfLines={1} style={styles.typePillText}>
                {typeLabel}
              </Text>
            </View>
            <Text numberOfLines={1} style={styles.dateText}>
              {dateLabel}
            </Text>
          </View>

          <Pressable
            accessibilityLabel={`Details for ${perk.title}`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={onOpenDetails}
            style={({ pressed }) => [
              styles.detailsLink,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.detailsLinkText}>DETAILS</Text>
            <ArrowRightIcon color={colors.textOnLight} size={15} />
          </Pressable>
        </View>

        <Pressable
          accessibilityLabel={`Claim ${perk.title}`}
          accessibilityRole="button"
          onPress={onClaimPress}
          style={({ pressed }) => [styles.claimButton, pressed && styles.pressed]}
        >
          <Text style={styles.claimButtonText}>CLAIM REWARD</Text>
          <ArrowRightIcon color="#FFFFFF" size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: colors.surfaceLight,
    paddingBottom: 14,
  },
  imageWrap: {
    width: '100%',
    height: 322,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  fallbackText: {
    color: colors.accent,
    fontFamily: typography.expanded,
    fontSize: 22,
  },
  details: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 10,
  },
  eyebrow: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  titleBlock: {
    gap: 8,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 27,
    lineHeight: 31,
  },
  description: {
    color: colors.textOnLightSubtle,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 19,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 2,
  },
  tagsLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  typePill: {
    height: 25,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
    justifyContent: 'center',
  },
  typePillText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  dateText: {
    flexShrink: 1,
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  detailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailsLinkText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  claimButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  claimButtonText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
