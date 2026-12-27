import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowRightIcon,
  WelcomeEllipse,
} from '@/components/icons/irl-icons';
import { useCityGuidesHub } from '@/hooks/use-guides';
import {
  guideMobileRoute,
  resolveGuideAssetUrl,
  type GuideHubItemDto,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface CityGuidesOnHomeSectionProps {
  onExploreGuides: () => void;
  onOpenGuide: (route: string) => void;
}

/**
 * Dark-surface Home City Guides preview matching Figma nodes `6:20` (`City Guides`)
 * and `6:24` (`Featured city guides`).
 */
export function CityGuidesOnHomeSection({
  onExploreGuides,
  onOpenGuide,
}: CityGuidesOnHomeSectionProps) {
  const { featured, guides, isLoading, error } = useCityGuidesHub();

  const cityGuidesOnly = guides.filter((g) => g.kind === 'city_guide');
  const leadGuide: {
    title: string;
    imageSrc: string;
    route: string;
    id: string;
  } | null = cityGuidesOnly[0]
    ? {
        id: cityGuidesOnly[0].id,
        title: cityGuidesOnly[0].title,
        imageSrc: cityGuidesOnly[0].imageSrc,
        route: guideMobileRoute(cityGuidesOnly[0].slug, cityGuidesOnly[0].kind),
      }
    : featured
      ? {
          id: featured.id,
          title: featured.titleLine1,
          imageSrc: featured.heroImageSrc,
          route: guideMobileRoute(featured.slug, featured.kind),
        }
      : null;

  const secondaryGuides: GuideHubItemDto[] = (
    cityGuidesOnly.length > 1 ? cityGuidesOnly : guides
  )
    .filter((item) => item.id !== leadGuide?.id)
    .slice(0, 2);

  const leadImageUri = resolveGuideAssetUrl(leadGuide?.imageSrc);

  return (
    <View style={styles.section}>
      <View style={styles.introBlock}>
        <View style={styles.eyebrowRow}>
          <WelcomeEllipse size={16} />
          <Text style={styles.eyebrowText}>City Guides</Text>
        </View>

        <Text style={styles.headline}>
          {'Where to go out,\nfrom the people\nwho know.'}
        </Text>

        <Text style={styles.subtitle}>
          Local knowledge for days out and nights that follow, around the world.
        </Text>
      </View>

      <View style={styles.cardsBlock}>
        <Pressable
          accessibilityLabel={
            leadGuide
              ? `${leadGuide.title} — Read more`
              : 'Explore City Guides'
          }
          accessibilityRole="button"
          onPress={() =>
            leadGuide ? onOpenGuide(leadGuide.route) : onExploreGuides()
          }
          style={({ pressed }) => [styles.leadCard, pressed && styles.pressed]}
        >
          {isLoading ? (
            <View style={styles.placeholder}>
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          ) : leadImageUri ? (
            <Image
              accessibilityIgnoresInvertColors
              resizeMode="cover"
              source={{ uri: leadImageUri }}
              style={StyleSheet.absoluteFillObject}
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderBadge}>CITY GUIDES</Text>
              <Text style={styles.placeholderSubtext}>
                {error
                  ? `Could not load guides (${error})`
                  : 'Curated local spots & cultural editorials'}
              </Text>
            </View>
          )}

          {leadGuide ? (
            <View style={styles.leadScrim}>
              <Text numberOfLines={3} style={styles.leadTitle}>
                {leadGuide.title}
              </Text>
              <View style={styles.leadCtaRow}>
                <Text style={styles.leadCtaText}>READ MORE</Text>
                <ArrowRightIcon color="#FFFFFF" size={16} />
              </View>
            </View>
          ) : null}
        </Pressable>

        {secondaryGuides.length > 0 ? (
          <View style={styles.secondaryRow}>
            {secondaryGuides.map((guide) => {
              const uri = resolveGuideAssetUrl(guide.imageSrc);
              return (
                <Pressable
                  key={guide.id}
                  accessibilityLabel={guide.title}
                  accessibilityRole="button"
                  onPress={() =>
                    onOpenGuide(guideMobileRoute(guide.slug, guide.kind))
                  }
                  style={({ pressed }) => [
                    styles.secondaryCard,
                    pressed && styles.pressed,
                  ]}
                >
                  {uri ? (
                    <Image
                      accessibilityIgnoresInvertColors
                      resizeMode="cover"
                      source={{ uri }}
                      style={StyleSheet.absoluteFillObject}
                    />
                  ) : (
                    <View style={styles.placeholder} />
                  )}
                  <View style={styles.secondaryScrim}>
                    <Text numberOfLines={2} style={styles.secondaryTitle}>
                      {guide.city || guide.title}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Pressable
          accessibilityLabel="Explore City Guides"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onExploreGuides}
          style={({ pressed }) => [styles.exploreRow, pressed && styles.pressed]}
        >
          <Text style={styles.exploreText}>EXPLORE CITY GUIDES</Text>
          <ArrowRightIcon color={colors.accent} size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    paddingTop: 34,
    paddingBottom: 28,
    gap: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  introBlock: {
    gap: 12,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 19,
    lineHeight: 24,
  },
  headline: {
    color: colors.text,
    fontFamily: typography.regular,
    fontSize: 39,
    lineHeight: 42,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 18,
    lineHeight: 24,
  },
  cardsBlock: {
    gap: 14,
  },
  leadCard: {
    width: '100%',
    height: 349,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  leadScrim: {
    backgroundColor: 'rgba(21, 21, 21, 0.62)',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
    gap: 10,
  },
  leadTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 28,
    lineHeight: 33,
  },
  leadCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leadCtaText: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 11,
  },
  secondaryCard: {
    flex: 1,
    height: 145,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  secondaryScrim: {
    backgroundColor: 'rgba(21, 21, 21, 0.56)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  secondaryTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 8,
    backgroundColor: colors.surface,
  },
  placeholderBadge: {
    color: colors.accent,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 1.2,
  },
  placeholderSubtext: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    textAlign: 'center',
  },
  exploreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  exploreText: {
    color: colors.accent,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
