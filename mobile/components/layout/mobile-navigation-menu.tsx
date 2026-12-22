import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ArrowRightIcon, IrlLogoWhite } from '@/components/icons/irl-icons';
import { MOBILE_NAV_ITEMS, type MobileNavItem } from '@/lib/navigation-items';
import { colors, typography } from '@/lib/theme';

export interface MobileNavigationMenuProps {
  isOpen: boolean;
  isAuthenticated: boolean;
  isLoggingOut?: boolean;
  onClose: () => void;
  onNavigate: (route: MobileNavItem['route']) => void;
  onLogin: () => void;
  onLogout: () => void;
}

function CloseIcon({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Path
        d="M5 5L23 23M23 5L5 23"
        stroke="#FFFFFF"
        strokeWidth={2.6}
        strokeLinecap="square"
      />
    </Svg>
  );
}

/**
 * Full-screen dark navigation overlay matching Figma node 6:35.
 * Renders enabled `MOBILE_NAV_ITEMS` as 33px bold white rows with `#FFF450` arrows.
 */
export function MobileNavigationMenu({
  isOpen,
  isAuthenticated,
  isLoggingOut = false,
  onClose,
  onNavigate,
  onLogin,
  onLogout,
}: MobileNavigationMenuProps) {
  const insets = useSafeAreaInsets();

  const visibleItems = MOBILE_NAV_ITEMS.filter(
    (item) => !item.hidden && (!item.requiresAuth || isAuthenticated)
  );

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent={false}
      visible={isOpen}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
      >
        {/* Top bar: IRL logo + Close */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="IRL Home"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              onClose();
              onNavigate('/');
            }}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <IrlLogoWhite width={70} height={56} />
          </Pressable>

          <Pressable
            accessibilityLabel="Close navigation menu"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
            ]}
          >
            <CloseIcon size={26} />
          </Pressable>
        </View>

        {/* Destination rows */}
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {visibleItems.map((item) => (
            <Pressable
              key={item.label}
              accessibilityLabel={item.label}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onNavigate(item.route);
              }}
              style={({ pressed }) => [styles.navRow, pressed && styles.pressed]}
            >
              <Text style={styles.navLabel}>{item.label}</Text>
              <ArrowRightIcon color={colors.accent} size={24} />
            </Pressable>
          ))}
        </ScrollView>

        {/* Bottom auth action */}
        <View style={styles.bottomBar}>
          {isAuthenticated ? (
            <Pressable
              accessibilityLabel="Log out"
              accessibilityRole="button"
              disabled={isLoggingOut}
              onPress={onLogout}
              style={({ pressed }) => [
                styles.authButton,
                (pressed || isLoggingOut) && styles.pressed,
              ]}
            >
              {isLoggingOut ? (
                <ActivityIndicator color={colors.text} size="small" />
              ) : (
                <Text style={styles.authLabel}>Log out</Text>
              )}
            </Pressable>
          ) : (
            <Pressable
              accessibilityLabel="Log in"
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onLogin();
              }}
              style={({ pressed }) => [
                styles.authButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.authLabel}>Log in</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  navRow: {
    height: 65,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.10)',
  },
  navLabel: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.4,
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
  },
  authButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  authLabel: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.72,
  },
});
