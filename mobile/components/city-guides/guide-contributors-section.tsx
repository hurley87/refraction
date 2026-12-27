import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { InstagramIcon } from '@/components/icons/irl-icons';
import {
  resolveGuideAssetUrl,
  type GuideContributorDto,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface GuideContributorsSectionProps {
  contributors: readonly GuideContributorDto[];
}

async function openExternalUrl(url: string) {
  if (!url) return;
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    void Linking.openURL(url).catch(() => {});
  }
}

/**
 * Contributor bio rows matching web `GuideArticleContributorsSection`.
 */
export function GuideContributorsSection({
  contributors,
}: GuideContributorsSectionProps) {
  if (contributors.length === 0) return null;

  return (
    <View style={styles.container}>
      {contributors.length > 1 ? (
        <Text style={styles.heading}>Contributor(s)</Text>
      ) : null}

      {contributors.map((contributor, index) => {
        const photoUri = resolveGuideAssetUrl(contributor.photoSrc);
        const initial = contributor.name.trim().charAt(0).toUpperCase() || '?';

        return (
          <View key={`${contributor.name}-${index}`} style={styles.row}>
            <View style={styles.portraitWrap}>
              {photoUri ? (
                <Image
                  accessibilityIgnoresInvertColors
                  resizeMode="cover"
                  source={{ uri: photoUri }}
                  style={StyleSheet.absoluteFillObject}
                />
              ) : (
                <View style={styles.portraitFallback}>
                  <Text style={styles.portraitInitial}>{initial}</Text>
                </View>
              )}
            </View>

            <View style={styles.info}>
              <Text style={styles.name}>{contributor.name}</Text>
              {contributor.bio ? (
                <Text style={styles.bio}>{contributor.bio}</Text>
              ) : null}
            </View>

            {contributor.instagramHref ? (
              <Pressable
                accessibilityLabel={`${contributor.name} on Instagram`}
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => void openExternalUrl(contributor.instagramHref)}
                style={({ pressed }) => [
                  styles.instagramButton,
                  pressed && styles.pressed,
                ]}
              >
                <InstagramIcon color={colors.textOnLight} size={20} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    paddingTop: 12,
  },
  heading: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 22,
    lineHeight: 28,
    paddingBottom: 6,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: '#454545',
    paddingTop: 20,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  portraitWrap: {
    width: 66,
    height: 96,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  portraitFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLightPill,
  },
  portraitInitial: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 24,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  name: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  bio: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  instagramButton: {
    width: 30,
    height: 30,
    borderRadius: 3,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
