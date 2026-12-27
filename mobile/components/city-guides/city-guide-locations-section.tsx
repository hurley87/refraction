import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CityGuideLocationCard } from '@/components/city-guides/city-guide-location-card';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import {
  contributorNameForSpot,
  resolveGuideAssetUrl,
  resolveSpotMapUrl,
  type CityGuideLocationGateDto,
  type CityGuideLocationSectionDto,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface CityGuideLocationsSectionProps {
  mapImageSrc: string | null;
  locationSections: readonly CityGuideLocationSectionDto[];
  locationContributorByPlaceId: Record<string, string>;
  contributorNames: readonly string[];
  locationGate: CityGuideLocationGateDto | null;
  isAuthenticated: boolean;
  isUnlocking: boolean;
  unlockError: string | null;
  onOpenGuideMap: () => void;
  onBecomeMember: () => void;
}

/**
 * `"In This Guide"` map CTA, contributor-grouped venue cards, and member-only
 * gate block matching Figma nodes `24:396`–`24:402` and web `CityGuideLocationsSection`.
 */
export function CityGuideLocationsSection({
  mapImageSrc,
  locationSections,
  locationContributorByPlaceId,
  contributorNames,
  locationGate,
  isAuthenticated,
  isUnlocking,
  unlockError,
  onOpenGuideMap,
  onBecomeMember,
}: CityGuideLocationsSectionProps) {
  const mapImageUri = resolveGuideAssetUrl(mapImageSrc);
  const nonEmptySections = locationSections.filter(
    (section) => section.locations.length > 0
  );
  const totalVisibleCount = nonEmptySections.reduce(
    (sum, section) => sum + section.locations.length,
    0
  );

  const showGateCard = Boolean(locationGate) && !isAuthenticated;
  const gateContributor = locationGate?.primaryContributorName || 'IRL';

  const handleOpenSpotMap = (spot: {
    name: string;
    address?: string | null;
    latitude: number;
    longitude: number;
  }) => {
    const platform =
      Platform.OS === 'ios'
        ? 'ios'
        : Platform.OS === 'android'
          ? 'android'
          : 'web';
    const url = resolveSpotMapUrl(spot, platform);
    if (!url) return;
    void Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionHeading}>In This Guide</Text>

      {mapImageUri ? (
        <Pressable
          accessibilityLabel="Open this guide on the IRL map"
          accessibilityRole="button"
          onPress={onOpenGuideMap}
          style={({ pressed }) => [
            styles.mapImageWrap,
            pressed && styles.pressed,
          ]}
        >
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={{ uri: mapImageUri }}
            style={StyleSheet.absoluteFillObject}
          />
        </Pressable>
      ) : null}

      <Pressable
        accessibilityLabel="Open this guide on the IRL map"
        accessibilityRole="button"
        onPress={onOpenGuideMap}
        style={({ pressed }) => [styles.mapCta, pressed && styles.pressed]}
      >
        <Text style={styles.mapCtaText}>OPEN THIS GUIDE ON THE IRL MAP</Text>
        <ArrowRightIcon color="#FFFFFF" size={18} />
      </Pressable>

      {totalVisibleCount === 0 && !locationGate ? (
        <Text style={styles.emptyText}>
          No venues linked to this guide yet.
        </Text>
      ) : (
        <View style={styles.list}>
          {nonEmptySections.map((section, sectionIndex) => (
            <View
              key={`${section.heading ?? 'section'}-${sectionIndex}`}
              style={styles.sectionGroup}
            >
              {section.heading ? (
                <Text style={styles.contributorGroupHeading}>
                  {section.heading}
                </Text>
              ) : null}

              {section.locations.map((entry, entryIndex) => {
                const location = entry.location;
                const description =
                  entry.quote?.trim() ||
                  location.description?.trim() ||
                  location.address?.trim() ||
                  '—';
                const isVeryLast =
                  sectionIndex === nonEmptySections.length - 1 &&
                  entryIndex === section.locations.length - 1;

                return (
                  <CityGuideLocationCard
                    key={String(entry.membership_id)}
                    contributorName={contributorNameForSpot(
                      location.place_id,
                      locationContributorByPlaceId,
                      section.defaultContributorName,
                      contributorNames
                    )}
                    description={description}
                    imageSrc={location.coin_image_url ?? null}
                    isLast={isVeryLast && !showGateCard}
                    name={location.name}
                    onViewOnMap={() =>
                      handleOpenSpotMap({
                        name: location.name,
                        address: location.address,
                        latitude: location.latitude,
                        longitude: location.longitude,
                      })
                    }
                  />
                );
              })}
            </View>
          ))}
        </View>
      )}

      {showGateCard && locationGate ? (
        <View style={styles.gateCard}>
          <Text style={styles.gateEyebrow}>
            {`${gateContributor.toUpperCase()} • ${locationGate.totalCount} RECCOS`}
          </Text>
          <Text style={styles.gateTitle}>
            THE REST OF THIS LIST IS MEMBERS ONLY
          </Text>
          <Text style={styles.gateBody}>
            Unlock the other {locationGate.hiddenCount} of {gateContributor}
            {"'s"} spots
            {locationGate.teaserSummary
              ? ` including ${locationGate.teaserSummary}.`
              : '.'}
          </Text>
          <Text style={styles.gateSubBody}>
            IRL membership is free, and unlocks every city guide, the full map,
            and member rewards.
          </Text>

          {unlockError ? (
            <Text style={styles.gateError}>{unlockError}</Text>
          ) : null}

          <Pressable
            accessibilityLabel="Become a member"
            accessibilityRole="button"
            disabled={isUnlocking}
            onPress={onBecomeMember}
            style={({ pressed }) => [
              styles.gateCta,
              (pressed || isUnlocking) && styles.pressed,
            ]}
          >
            <Text style={styles.gateCtaText}>
              {isUnlocking ? 'UNLOCKING…' : 'BECOME A MEMBER'}
            </Text>
            {isUnlocking ? (
              <ActivityIndicator color={colors.accentText} size="small" />
            ) : (
              <ArrowRightIcon color={colors.accentText} size={18} />
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  sectionHeading: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 25,
    lineHeight: 32,
  },
  mapImageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  mapCta: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mapCtaText: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  emptyText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
    paddingVertical: 8,
  },
  list: {
    gap: 4,
  },
  sectionGroup: {
    gap: 4,
  },
  contributorGroupHeading: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 24,
    paddingTop: 12,
    paddingBottom: 4,
  },
  gateCard: {
    backgroundColor: '#171717',
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  gateEyebrow: {
    color: '#DBDBDB',
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  gateTitle: {
    color: '#FFFFFF',
    fontFamily: typography.bold,
    fontSize: 22,
    lineHeight: 27,
  },
  gateBody: {
    color: '#FFFFFF',
    fontFamily: typography.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  gateSubBody: {
    color: '#DBDBDB',
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  gateError: {
    color: colors.danger,
    fontFamily: typography.regular,
    fontSize: 13,
  },
  gateCta: {
    height: 44,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  gateCtaText: {
    color: colors.accentText,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
