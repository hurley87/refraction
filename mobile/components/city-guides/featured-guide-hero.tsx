import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { HighlightedTitle } from '@/components/city-guides/highlighted-title';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import {
  formatContributorNames,
  resolveGuideAssetUrl,
  type GuideFeaturedDto,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface FeaturedGuideHeroProps {
  featured: GuideFeaturedDto;
  onPress: () => void;
  onCityPress?: (city: string) => void;
}

/**
 * Full-bleed featured hero matching Figma nodes `24:232`–`24:239`.
 */
export function FeaturedGuideHero({
  featured,
  onPress,
  onCityPress,
}: FeaturedGuideHeroProps) {
  const imageUri = resolveGuideAssetUrl(featured.heroImageSrc);
  const cityLabel = featured.city?.trim() ?? '';
  const readLabel =
    featured.kind === 'editorial' ? 'READ EDITORIAL' : 'READ GUIDE';
  const contributorLine = formatContributorNames(featured.featuredPeople);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityLabel={`${readLabel}: ${featured.titleLine1}`}
        accessibilityRole="button"
        onPress={onPress}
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
            <Text style={styles.fallbackLabel}>IRL</Text>
          </View>
        )}
      </Pressable>

      <View style={styles.summary}>
        {cityLabel ? (
          <Pressable
            accessibilityLabel={`Filter by ${cityLabel}`}
            accessibilityRole="button"
            onPress={() => onCityPress?.(cityLabel)}
            style={({ pressed }) => [
              styles.cityPill,
              pressed && styles.pressed,
            ]}
          >
            <Text numberOfLines={1} style={styles.cityPillText}>
              {cityLabel.toUpperCase()}
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityLabel={`${readLabel}: ${featured.titleLine1}`}
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [styles.textBlock, pressed && styles.pressed]}
        >
          <HighlightedTitle
            highlightWords={featured.titleHighlightWords}
            style={styles.title}
            title={featured.titleLine1}
            uppercase
          />

          {contributorLine ? (
            <Text numberOfLines={2} style={styles.byline}>
              WORDS BY  {contributorLine.toUpperCase()}
            </Text>
          ) : null}

          <View style={styles.ctaRow}>
            <Text style={styles.ctaText}>{readLabel}</Text>
            <ArrowRightIcon color={colors.textOnLight} size={16} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: colors.surfaceLight,
  },
  imageWrap: {
    width: '100%',
    height: 420,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  fallbackLabel: {
    color: colors.accent,
    fontFamily: typography.expanded,
    fontSize: 28,
  },
  summary: {
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 12,
    gap: 8,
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
  textBlock: {
    gap: 8,
  },
  title: {
    fontSize: 24,
    lineHeight: 31,
  },
  byline: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.3,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  ctaText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
