import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import {
  formatContributorNames,
  resolveGuideAssetUrl,
  type GuideHubItemDto,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface GuideFeedCardProps {
  item: GuideHubItemDto;
  onPress: () => void;
  onCityPress?: (city: string) => void;
}

/**
 * Published guide/editorial feed card matching Figma nodes `25:73`–`25:80`
 * (City Guides) and `25:109`–`25:115` (Editorial).
 */
export function GuideFeedCard({
  item,
  onPress,
  onCityPress,
}: GuideFeedCardProps) {
  const imageUri = resolveGuideAssetUrl(item.imageSrc);
  const cityLabel = item.city?.trim() ?? '';
  const ctaLabel =
    item.kind === 'editorial' ? 'READ EDITORIAL' : 'READ MORE';
  const authorLine = formatContributorNames(item.authors);

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityLabel={`${ctaLabel}: ${item.title}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.coverWrap, pressed && styles.pressed]}
      >
        {imageUri ? (
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFillObject}
          />
        ) : (
          <View style={styles.coverFallback}>
            <Text style={styles.coverFallbackText}>IRL</Text>
          </View>
        )}
      </Pressable>

      {cityLabel ? (
        <Pressable
          accessibilityLabel={`Filter by ${cityLabel}`}
          accessibilityRole="button"
          onPress={() => onCityPress?.(cityLabel)}
          style={({ pressed }) => [styles.cityPill, pressed && styles.pressed]}
        >
          <Text numberOfLines={1} style={styles.cityPillText}>
            {cityLabel.toUpperCase()}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        accessibilityLabel={item.title}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.textStack, pressed && styles.pressed]}
      >
        <Text style={styles.title}>{item.title}</Text>

        {item.preview ? (
          <Text numberOfLines={3} style={styles.preview}>
            {item.preview}
          </Text>
        ) : null}

        {authorLine ? (
          <Text numberOfLines={1} style={styles.byline}>
            WORDS BY  {authorLine.toUpperCase()}
          </Text>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityLabel={`${ctaLabel}: ${item.title}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.ctaButton, pressed && styles.pressed]}
      >
        <Text style={styles.ctaText}>{ctaLabel}</Text>
        <ArrowRightIcon color="#FFFFFF" size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 22,
    gap: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dividerLight,
    backgroundColor: colors.surfaceLight,
  },
  coverWrap: {
    width: '100%',
    height: 256,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  coverFallbackText: {
    color: colors.accent,
    fontFamily: typography.expanded,
    fontSize: 22,
  },
  cityPill: {
    alignSelf: 'flex-start',
    minWidth: 72,
    height: 25,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.dividerLight,
    justifyContent: 'center',
  },
  cityPillText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  textStack: {
    gap: 8,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 24,
    lineHeight: 28,
  },
  preview: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  byline: {
    color: colors.textOnLightSubtle,
    fontFamily: typography.bold,
    fontSize: 10,
    letterSpacing: 0.3,
  },
  ctaButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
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
