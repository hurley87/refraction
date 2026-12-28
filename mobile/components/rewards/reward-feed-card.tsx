import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import {
  formatPerkDateLabel,
  formatPerkTypeLabel,
  getPerkImageUrl,
  type PerkDto,
} from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

export interface RewardFeedCardProps {
  perk: PerkDto;
  onPress: () => void;
}

/**
 * Reward feed card matching Figma nodes `24:558`–`24:565` (`Browse and filter`).
 */
export function RewardFeedCard({ perk, onPress }: RewardFeedCardProps) {
  const imageUri = getPerkImageUrl(perk, true);
  const typeLabel = formatPerkTypeLabel(perk.type).toUpperCase();
  const dateLabel = formatPerkDateLabel(perk).toUpperCase();
  const cityLabel = perk.location?.trim().toUpperCase();

  return (
    <View style={styles.card}>
      {imageUri ? (
        <Pressable
          accessibilityLabel={perk.title}
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [styles.imageWrap, pressed && styles.pressed]}
        >
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFillObject}
          />
        </Pressable>
      ) : null}

      <Pressable
        accessibilityLabel={perk.title}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <View style={styles.metaRow}>
          <View style={styles.tagPill}>
            <Text style={styles.tagText}>{typeLabel}</Text>
          </View>
          {cityLabel ? (
            <View style={styles.tagPill}>
              <Text style={styles.tagText}>{cityLabel}</Text>
            </View>
          ) : null}
          <Text numberOfLines={1} style={styles.dateText}>
            {dateLabel}
          </Text>
        </View>

        <Text style={styles.title}>{perk.title}</Text>

        {perk.description ? (
          <Text numberOfLines={3} style={styles.description}>
            {perk.description}
          </Text>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityLabel={`Details for ${perk.title}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.detailsButton,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.detailsButtonText}>DETAILS</Text>
        <ArrowRightIcon color={colors.textOnLight} size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 22,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dividerLight,
    backgroundColor: colors.surfaceLight,
  },
  imageWrap: {
    width: '100%',
    height: 239,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  body: {
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  tagPill: {
    height: 23,
    paddingHorizontal: 7,
    borderWidth: 1,
    borderColor: colors.dividerLight,
    justifyContent: 'center',
  },
  tagText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  dateText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 24,
    lineHeight: 28,
  },
  description: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  detailsButton: {
    height: 44,
    backgroundColor: colors.surfaceLightMuted,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailsButtonText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
