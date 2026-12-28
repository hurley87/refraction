import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowRightIcon,
  WelcomeEllipse,
} from '@/components/icons/irl-icons';
import { useRewards } from '@/hooks/use-rewards';
import { getPerkImageUrl, type PerkDto } from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

const CAROUSEL_CARD_WIDTH = 214;
const CAROUSEL_CARD_GAP = 21;

export interface RewardsOnHomeSectionProps {
  onExploreRewards: () => void;
  onOpenPerk: (perkId: string) => void;
}

/**
 * Dark-surface Home Rewards preview combining Figma node `21:200`
 * (`Membership unlocks the world of IRL`) with the web homepage mobile layout
 * (`components/home/rewards-section.tsx`): square hero perk + horizontal carousel
 * + full-width `VIEW ALL REWARDS →` CTA.
 */
export function RewardsOnHomeSection({
  onExploreRewards,
  onOpenPerk,
}: RewardsOnHomeSectionProps) {
  const { homepagePerks, isLoadingPerks, error } = useRewards();
  const heroPerk: PerkDto | null = homepagePerks[0] ?? null;
  const carouselPerks = homepagePerks.slice(1);
  const heroImageUri = heroPerk ? getPerkImageUrl(heroPerk, true) : null;

  return (
    <View style={styles.section}>
      <View style={styles.paddedBlock}>
        <View style={styles.eyebrowRow}>
          <WelcomeEllipse size={16} />
          <Text style={styles.eyebrowText}>
            Membership unlocks the world of IRL
          </Text>
        </View>

        <Text style={styles.headline}>
          From welcome drinks to guest list spots and hotel discounts, we got
          you.
        </Text>
      </View>

      {/* Square hero perk */}
      <View style={styles.paddedBlock}>
        {heroPerk ? (
          <Pressable
            accessibilityLabel={`${heroPerk.title} — Read more`}
            accessibilityRole="button"
            onPress={() => onOpenPerk(heroPerk.id)}
            style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
          >
            {heroImageUri ? (
              <Image
                accessibilityIgnoresInvertColors
                resizeMode="cover"
                source={{ uri: heroImageUri }}
                style={StyleSheet.absoluteFillObject}
              />
            ) : (
              <View style={styles.placeholder}>
                <Text style={styles.placeholderBadge}>IRL REWARDS</Text>
              </View>
            )}

            <View style={styles.heroScrim}>
              <Text numberOfLines={3} style={styles.heroTitle}>
                {heroPerk.title}
              </Text>
              <View style={styles.readMoreRow}>
                <Text style={styles.readMoreText}>READ MORE</Text>
                <ArrowRightIcon color="#FFFFFF" size={15} />
              </View>
            </View>
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel="Explore Rewards"
            accessibilityRole="button"
            onPress={onExploreRewards}
            style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
          >
            <View style={styles.placeholder}>
              {isLoadingPerks ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <>
                  <Text style={styles.placeholderBadge}>IRL REWARDS</Text>
                  <Text style={styles.placeholderSubtext}>
                    {error
                      ? `Could not load rewards (${error})`
                      : 'Member perks across the IRL Venue Network'}
                  </Text>
                </>
              )}
            </View>
          </Pressable>
        )}
      </View>

      {/* Horizontal snap carousel of additional venue perks */}
      {carouselPerks.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.carouselContent}
          decelerationRate="fast"
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToAlignment="start"
          snapToInterval={CAROUSEL_CARD_WIDTH + CAROUSEL_CARD_GAP}
        >
          {carouselPerks.map((perk) => {
            const uri = getPerkImageUrl(perk, true);
            return (
              <Pressable
                key={perk.id}
                accessibilityLabel={`${perk.title} — Read more`}
                accessibilityRole="button"
                onPress={() => onOpenPerk(perk.id)}
                style={({ pressed }) => [
                  styles.carouselCard,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.carouselThumb}>
                  {uri ? (
                    <Image
                      accessibilityIgnoresInvertColors
                      resizeMode="cover"
                      source={{ uri }}
                      style={StyleSheet.absoluteFillObject}
                    />
                  ) : (
                    <View style={styles.placeholder}>
                      <Text style={styles.placeholderBadge}>IRL</Text>
                    </View>
                  )}
                </View>

                <Text numberOfLines={2} style={styles.carouselTitle}>
                  {perk.title}
                </Text>

                <View style={styles.readMoreRow}>
                  <Text style={styles.readMoreText}>READ MORE</Text>
                  <ArrowRightIcon color="#FFFFFF" size={14} />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Full-width View All Rewards CTA */}
      <View style={styles.paddedBlock}>
        <Pressable
          accessibilityLabel="View All Rewards"
          accessibilityRole="button"
          onPress={onExploreRewards}
          style={({ pressed }) => [styles.ctaButton, pressed && styles.pressed]}
        >
          <Text style={styles.ctaButtonText}>VIEW ALL REWARDS</Text>
          <ArrowRightIcon color="#FFFFFF" size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingTop: 34,
    paddingBottom: 32,
    gap: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  paddedBlock: {
    paddingHorizontal: 16,
    gap: 12,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    flex: 1,
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 23,
  },
  headline: {
    color: colors.text,
    fontFamily: typography.regular,
    fontSize: 30,
    lineHeight: 35,
  },
  heroCard: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#1A1A1A',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  heroScrim: {
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
    gap: 10,
  },
  heroTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 25,
    lineHeight: 30,
  },
  readMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF',
    paddingBottom: 2,
  },
  readMoreText: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  carouselContent: {
    paddingHorizontal: 16,
    gap: CAROUSEL_CARD_GAP,
  },
  carouselCard: {
    width: CAROUSEL_CARD_WIDTH,
    gap: 10,
  },
  carouselThumb: {
    width: CAROUSEL_CARD_WIDTH,
    aspectRatio: 1,
    backgroundColor: '#1A1A1A',
    overflow: 'hidden',
  },
  carouselTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 17,
    lineHeight: 21,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 8,
    backgroundColor: '#1A1A1A',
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
  ctaButton: {
    height: 44,
    backgroundColor: '#454545',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
