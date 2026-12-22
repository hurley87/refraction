import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HamburgerIcon, IrlLogoWhite } from '@/components/icons/irl-icons';
import { colors, typography } from '@/lib/theme';

export interface MobileHeaderProps {
  isAuthenticated: boolean;
  isLoggingIn?: boolean;
  isScrolled?: boolean;
  onLogoPress: () => void;
  onMenuPress: () => void;
  onSignUpPress: () => void;
  onProfilePress: () => void;
  onCardPress: () => void;
}

/**
 * Sticky editorial top header matching Figma node 6:12 (`IRL iOS — Production baseline`).
 * Signed-out: IRL logo left, Hamburger + `SIGN UP` right.
 * Signed-in: IRL logo left, `Profile` + Hamburger + `IRL CARD` right (standing in for `MAP` until Map ships).
 */
export function MobileHeader({
  isAuthenticated,
  isLoggingIn = false,
  isScrolled = false,
  onLogoPress,
  onMenuPress,
  onSignUpPress,
  onProfilePress,
  onCardPress,
}: MobileHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        { paddingTop: insets.top },
        isScrolled && styles.wrapperScrolled,
      ]}
    >
      <View style={styles.bar}>
        <Pressable
          accessibilityLabel="IRL Home"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onLogoPress}
          style={({ pressed }) => [styles.logoButton, pressed && styles.pressed]}
        >
          <IrlLogoWhite width={70} height={56} />
        </Pressable>

        <View style={styles.actions}>
          {isAuthenticated ? (
            <>
              <Pressable
                accessibilityLabel="Profile"
                accessibilityRole="button"
                hitSlop={6}
                onPress={onProfilePress}
                style={({ pressed }) => [
                  styles.textAction,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.profileLabel}>Profile</Text>
              </Pressable>

              <Pressable
                accessibilityLabel="Open navigation menu"
                accessibilityRole="button"
                hitSlop={6}
                onPress={onMenuPress}
                style={({ pressed }) => [
                  styles.iconAction,
                  pressed && styles.pressed,
                ]}
              >
                <HamburgerIcon width={34} height={18} />
              </Pressable>

              <Pressable
                accessibilityLabel="Open IRL Card"
                accessibilityRole="button"
                hitSlop={6}
                onPress={onCardPress}
                style={({ pressed }) => [
                  styles.textAction,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.primaryLabel}>IRL CARD</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                accessibilityLabel="Open navigation menu"
                accessibilityRole="button"
                hitSlop={6}
                onPress={onMenuPress}
                style={({ pressed }) => [
                  styles.iconAction,
                  pressed && styles.pressed,
                ]}
              >
                <HamburgerIcon width={34} height={18} />
              </Pressable>

              <Pressable
                accessibilityLabel="Sign up or log in"
                accessibilityRole="button"
                disabled={isLoggingIn}
                hitSlop={6}
                onPress={onSignUpPress}
                style={({ pressed }) => [
                  styles.textAction,
                  (pressed || isLoggingIn) && styles.pressed,
                ]}
              >
                {isLoggingIn ? (
                  <ActivityIndicator color={colors.text} size="small" />
                ) : (
                  <Text style={styles.primaryLabel}>SIGN UP</Text>
                )}
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
    zIndex: 20,
  },
  wrapperScrolled: {
    backgroundColor: 'rgba(21, 21, 21, 0.94)',
    borderBottomColor: 'rgba(255, 255, 255, 0.10)',
  },
  bar: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoButton: {
    height: 56,
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  textAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  iconAction: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileLabel: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.2,
  },
  primaryLabel: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 16,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.72,
  },
});
