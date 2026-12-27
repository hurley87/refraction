import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeftIcon,
  HamburgerIcon,
  IrlLogoBlack,
} from '@/components/icons/irl-icons';
import { colors, typography } from '@/lib/theme';

export interface CityGuidesHeaderProps {
  variant: 'hub' | 'article';
  profileInitial?: string;
  onLeftAction: () => void;
  onProfilePress: () => void;
  onMenuPress: () => void;
}

/**
 * Light-surface top navigation for City Guides & Editorial screens:
 * - `hub` matches Figma node `24:224` (`IRL logo` + square profile pill + menu).
 * - `article` matches Figma nodes `24:366` & `24:428` (circular back button + circular avatar + menu).
 */
export function CityGuidesHeader({
  variant,
  profileInitial,
  onLeftAction,
  onProfilePress,
  onMenuPress,
}: CityGuidesHeaderProps) {
  const insets = useSafeAreaInsets();
  const isArticle = variant === 'article';

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top }]}>
      <View style={[styles.topBar, isArticle && styles.articleTopBar]}>
        {isArticle ? (
          <Pressable
            accessibilityLabel="Back to City Guides"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onLeftAction}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <ChevronLeftIcon color={colors.textOnLight} size={22} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel="IRL Home"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onLeftAction}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <IrlLogoBlack width={70} height={56} />
          </Pressable>
        )}

        <View style={styles.rightActions}>
          <Pressable
            accessibilityLabel="Account Profile"
            accessibilityRole="button"
            hitSlop={6}
            onPress={onProfilePress}
            style={({ pressed }) => [
              isArticle ? styles.articleProfileAvatar : styles.hubProfileButton,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={
                isArticle
                  ? styles.articleProfileText
                  : styles.hubProfileText
              }
            >
              {profileInitial ? profileInitial.toUpperCase() : '?'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Open navigation menu"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onMenuPress}
            style={({ pressed }) => [
              styles.menuButton,
              pressed && styles.pressed,
            ]}
          >
            <HamburgerIcon
              color={colors.textOnLight}
              height={12}
              width={22}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surfaceLight,
    zIndex: 20,
  },
  topBar: {
    height: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceLight,
  },
  articleTopBar: {
    height: 69,
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F4F4F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  hubProfileButton: {
    width: 40,
    height: 42,
    borderRadius: 4,
    backgroundColor: colors.surfaceLightMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubProfileText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 14,
    lineHeight: 18,
  },
  articleProfileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceLightPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  articleProfileText: {
    color: '#50545B',
    fontFamily: typography.bold,
    fontSize: 20,
    lineHeight: 24,
  },
  menuButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
