import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  IRL_INSTAGRAM_URL,
  IRL_TELEGRAM_URL,
  IRL_X_URL,
} from '@shared/seo/site-identity';
import {
  InstagramIcon,
  IrlLogoYellow,
  TelegramIcon,
  XIcon,
} from '@/components/icons/irl-icons';
import { NewsletterJoiner } from '@/components/layout/newsletter-joiner';
import { colors, typography } from '@/lib/theme';

const SOCIAL_LINKS = [
  { label: 'Follow IRL on X', url: IRL_X_URL, Icon: XIcon },
  { label: 'Follow IRL on Instagram', url: IRL_INSTAGRAM_URL, Icon: InstagramIcon },
  { label: 'Follow IRL on Telegram', url: IRL_TELEGRAM_URL, Icon: TelegramIcon },
] as const;

/**
 * Mobile footer matching Figma node 21:183 (`IRL iOS — Production baseline`):
 * NewsletterJoiner, FOLLOW social icons, yellow IRL wordmark, and copyright line.
 */
export function MobileFooter() {
  const insets = useSafeAreaInsets();

  const handleOpenExternal = (url: string) => {
    void Linking.openURL(url).catch(() => {
      // Ignore if device cannot handle URL scheme.
    });
  };

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 28) },
      ]}
    >
      <NewsletterJoiner />

      <View style={styles.followBlock}>
        <Text style={styles.followLabel}>FOLLOW</Text>
        <View style={styles.socialRow}>
          {SOCIAL_LINKS.map(({ label, url, Icon }) => (
            <Pressable
              key={label}
              accessibilityLabel={label}
              accessibilityRole="link"
              onPress={() => handleOpenExternal(url)}
              style={({ pressed }) => [
                styles.socialButton,
                pressed && styles.pressed,
              ]}
            >
              <Icon size={32} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.brandBlock}>
        <IrlLogoYellow width={133} height={71} />
        <Text style={styles.copyright}>© Copyright IRL 2026</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 40,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    gap: 36,
  },
  followBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  followLabel: {
    color: '#EDEDED',
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  socialButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
    paddingTop: 4,
  },
  copyright: {
    color: colors.textSubtle,
    fontFamily: typography.expanded,
    fontSize: 10,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
