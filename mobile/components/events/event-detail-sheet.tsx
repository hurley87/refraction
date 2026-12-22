import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import {
  ArrowRightIcon,
  DiagonalArrowIcon,
} from '@/components/icons/irl-icons';
import {
  formatEventDateChip,
  getTicketPlatformLabel,
  isTodayOrFuture,
  type PublicEvent,
} from '@/lib/events';
import { colors, typography } from '@/lib/theme';

export interface EventDetailSheetProps {
  event: PublicEvent | null;
  onClose: () => void;
  onRegisterPress: (event: PublicEvent) => void;
  onMapPress: (event: PublicEvent) => void;
}

function CloseDarkIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 5L19 19M19 5L5 19"
        stroke={colors.textOnLight}
        strokeWidth={2.4}
        strokeLinecap="square"
      />
    </Svg>
  );
}

/**
 * Event quick-view & registration sheet styled after Figma node `24:820`
 * (`Events · Featured event`) when tapping any row in the Upcoming or Past feed.
 */
export function EventDetailSheet({
  event,
  onClose,
  onRegisterPress,
  onMapPress,
}: EventDetailSheetProps) {
  const insets = useSafeAreaInsets();

  if (!event) {
    return null;
  }

  const isUpcoming = isTodayOrFuture(event.end ?? event.start);
  const platformLabel = getTicketPlatformLabel(event.ticketsUrl, event.isManual);

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={Boolean(event)}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityLabel="Close event details"
          onPress={onClose}
          style={StyleSheet.absoluteFillObject}
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
        >
          <View style={styles.topRow}>
            <View style={styles.grabber} />
            <Pressable
              accessibilityLabel="Close event details"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <CloseDarkIcon size={20} />
            </Pressable>
          </View>

          <ScrollView
            bounces={false}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            {event.poster ? (
              <Image
                accessibilityIgnoresInvertColors
                resizeMode="cover"
                source={{ uri: event.poster }}
                style={styles.poster}
              />
            ) : null}

            <Text style={styles.eyebrow}>
              {isUpcoming ? 'UPCOMING EVENT' : 'PAST IRL EVENT'}
            </Text>

            <Text style={styles.title}>{event.title}</Text>

            <View style={styles.metaRow}>
              <View style={styles.pillsRow}>
                <View style={styles.pill}>
                  <Text numberOfLines={1} style={styles.pillText}>
                    {formatEventDateChip(event.start, event.end)}
                  </Text>
                </View>
                <View style={[styles.pill, styles.cityPill]}>
                  <Text numberOfLines={1} style={styles.pillText}>
                    {event.location.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityLabel={`Open map for ${event.title}`}
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => onMapPress(event)}
                style={({ pressed }) => [
                  styles.mapButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.mapLabel}>MAP</Text>
                <DiagonalArrowIcon color={colors.textOnLight} size={14} />
              </Pressable>
            </View>

            {event.description ? (
              <Text numberOfLines={4} style={styles.description}>
                {event.description.trim()}
              </Text>
            ) : null}

            <Pressable
              accessibilityLabel={`Register for ${event.title} on ${platformLabel}`}
              accessibilityRole="button"
              onPress={() => onRegisterPress(event)}
              style={({ pressed }) => [
                styles.registerButton,
                pressed && styles.registerButtonPressed,
              ]}
            >
              <Text style={styles.registerLabel}>
                {isUpcoming ? 'REGISTER' : 'VIEW EVENT'}
              </Text>
              <ArrowRightIcon color={colors.surfaceLight} size={20} />
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    maxHeight: '86%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    marginBottom: 8,
  },
  grabber: {
    width: 32,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.grabberLight,
  },
  closeButton: {
    position: 'absolute',
    right: 0,
    width: 36,
    height: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  body: {
    gap: 14,
    paddingBottom: 8,
  },
  poster: {
    width: '100%',
    height: 210,
    backgroundColor: colors.surfaceLightMuted,
  },
  eyebrow: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pill: {
    height: 25,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.dividerLight,
    justifyContent: 'center',
    flexShrink: 0,
  },
  cityPill: {
    flexShrink: 1,
  },
  pillText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.3,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
  },
  mapLabel: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 15,
  },
  description: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  registerButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  registerButtonPressed: {
    opacity: 0.85,
  },
  registerLabel: {
    color: colors.surfaceLight,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.72,
  },
});
