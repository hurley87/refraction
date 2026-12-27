import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRightIcon,
  UserSilhouetteIcon,
} from '@/components/icons/irl-icons';
import { resolveGuideAssetUrl } from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface CityGuideLocationCardProps {
  name: string;
  description: string;
  imageSrc: string | null;
  contributorName: string;
  onViewOnMap?: () => void;
  isLast?: boolean;
}

/**
 * Single venue card inside a City Guide article (photo, title, blurb,
 * contributor credit, and `VIEW ON MAP →` native maps action).
 */
export function CityGuideLocationCard({
  name,
  description,
  imageSrc,
  contributorName,
  onViewOnMap,
  isLast = false,
}: CityGuideLocationCardProps) {
  const imageUri = resolveGuideAssetUrl(imageSrc);

  return (
    <View style={[styles.card, isLast && styles.cardLast]}>
      {imageUri ? (
        <View style={styles.imageWrap}>
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFillObject}
          />
        </View>
      ) : null}

      <View style={styles.content}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.description}>{description}</Text>

        <View style={styles.footerRow}>
          <View style={styles.contributorRow}>
            {contributorName ? (
              <>
                <UserSilhouetteIcon color={colors.textOnLight} size={13} />
                <Text numberOfLines={1} style={styles.contributorText}>
                  {contributorName}
                </Text>
              </>
            ) : null}
          </View>

          {onViewOnMap ? (
            <Pressable
              accessibilityLabel={`View ${name} on map`}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onViewOnMap}
              style={({ pressed }) => [
                styles.mapLink,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.mapLinkText}>VIEW ON MAP</Text>
              <ArrowRightIcon color="#313131" size={14} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderTopWidth: 1,
    borderTopColor: '#DBDBDB',
    paddingTop: 22,
    paddingBottom: 22,
    gap: 16,
  },
  cardLast: {
    borderBottomWidth: 1,
    borderBottomColor: '#DBDBDB',
  },
  imageWrap: {
    width: '100%',
    height: 320,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  content: {
    gap: 12,
  },
  name: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 22,
    lineHeight: 27,
  },
  description: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  contributorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contributorText: {
    flex: 1,
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
  },
  mapLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#DBDBDB',
    paddingBottom: 2,
  },
  mapLinkText: {
    color: '#313131',
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.72,
  },
});
