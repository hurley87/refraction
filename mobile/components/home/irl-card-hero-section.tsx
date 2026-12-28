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
  IrlLogoWhite,
  WelcomeEllipse,
} from '@/components/icons/irl-icons';
import { isPlaceholderPrivyConfig } from '@/lib/config';
import { colors, typography } from '@/lib/theme';

const HERO_CARD_IMAGE = require('@/assets/images/irl-card-hero.jpg');

/**
 * Reusable editorial card matching Figma node `89:2` (`Card introduction editorial hero`,
 * first panel right below `Overview & setup` in `IRL Card · iOS design`).
 */
export function IrlCardEditorialHero() {
  return (
    <View style={styles.cardFrame}>
      <Image
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        source={HERO_CARD_IMAGE}
        style={styles.cardImage}
      />

      {/* Subtle full-card contrast layer + bottom headline scrim */}
      <View style={styles.fullOverlay} />
      <View style={styles.bottomScrim} />

      {/* Foreground card chrome */}
      <View style={styles.cardContent}>
        <View style={styles.cardTopRow}>
          <View style={styles.membershipBadge}>
            <Text style={styles.membershipBadgeText}>IRL MEMBERSHIP</Text>
          </View>
          <IrlLogoWhite width={70} height={56} />
        </View>

        <View style={styles.cardHeadlineBlock}>
          <Text style={styles.cardHeadlineLight}>The Card for</Text>
          <View style={styles.cardHeadlineHighlight}>
            <Text style={styles.cardHeadlineDark}>Going Out</Text>
          </View>
        </View>
      </View>

      {/* Signature 4px #FFF450 bottom edge */}
      <View style={styles.cardBottomStripe} />
    </View>
  );
}

export interface IrlCardHeroSectionProps {
  isAuthenticated: boolean;
  isLoggingIn: boolean;
  error: string | null;
  onPrimaryAction: () => void;
}

/**
 * Editorial IRL Card hero section matching Figma nodes 83:13 / 89:2
 * (`IRL Card · iOS design`) paired with the IRL Card value proposition and CTA.
 */
export function IrlCardHeroSection({
  isAuthenticated,
  isLoggingIn,
  error,
  onPrimaryAction,
}: IrlCardHeroSectionProps) {
  const ctaLabel = isAuthenticated
    ? 'Open IRL Card'
    : 'Sign Up / Get IRL Card';

  return (
    <View style={styles.section}>
      {/* Editorial section header */}
      <View style={styles.sectionHeader}>
        <WelcomeEllipse size={18} />
        <Text style={styles.sectionTitle}>IRL Card</Text>
      </View>

      {/* Figma 83:13 / 89:2 editorial preview card */}
      <Pressable
        accessibilityLabel={ctaLabel}
        accessibilityRole="button"
        disabled={isLoggingIn}
        onPress={onPrimaryAction}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <IrlCardEditorialHero />
      </Pressable>

      {/* Core IRL Card value proposition */}
      <Text style={styles.valueProp}>
        Spend with IRL, earn points on eligible purchases, and unlock more at
        IRL venues.
      </Text>

      {/* Primary full-width yellow CTA */}
      <Pressable
        accessibilityLabel={ctaLabel}
        accessibilityRole="button"
        disabled={isLoggingIn}
        onPress={onPrimaryAction}
        style={({ pressed }) => [
          styles.ctaButton,
          (pressed || isLoggingIn) && styles.ctaButtonPressed,
        ]}
      >
        <Text style={styles.ctaText}>{ctaLabel}</Text>
        {isLoggingIn ? (
          <ActivityIndicator color={colors.accentText} size="small" />
        ) : (
          <ArrowRightIcon color={colors.accentText} size={20} />
        )}
      </Pressable>

      {isPlaceholderPrivyConfig ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            Sandbox placeholder Privy keys detected. Add your Privy App ID and
            Mobile Client ID in mobile/.env before testing live sign-in.
          </Text>
        </View>
      ) : null}

      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 19,
    lineHeight: 24,
  },
  cardFrame: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.cardDark,
    position: 'relative',
  },
  cardImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  fullOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 20, 20, 0.31)',
  },
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 132,
    backgroundColor: 'rgba(20, 20, 20, 0.53)',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 18,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  membershipBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    height: 23,
    justifyContent: 'center',
    marginTop: 4,
  },
  membershipBadgeText: {
    color: colors.accentText,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  cardHeadlineBlock: {
    gap: 4,
  },
  cardHeadlineLight: {
    color: colors.text,
    fontFamily: typography.expanded,
    fontSize: 29,
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  cardHeadlineHighlight: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 2,
  },
  cardHeadlineDark: {
    color: colors.accentText,
    fontFamily: typography.expanded,
    fontSize: 29,
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  cardBottomStripe: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: colors.accent,
  },
  valueProp: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 18,
    lineHeight: 25,
  },
  ctaButton: {
    height: 49,
    borderRadius: 12,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaButtonPressed: {
    opacity: 0.85,
  },
  ctaText: {
    color: colors.accentText,
    fontFamily: typography.bold,
    fontSize: 16,
    letterSpacing: 0.2,
  },
  noticeBox: {
    backgroundColor: '#1E1B10',
    borderColor: '#524916',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    color: '#FDE68A',
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: colors.danger,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.9,
  },
});
