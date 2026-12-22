import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DiagonalArrowIcon } from '@/components/icons/irl-icons';
import { formatEventRowEyebrow, type PublicEvent } from '@/lib/events';
import { colors, typography } from '@/lib/theme';

export interface UpcomingEventRowProps {
  event: PublicEvent;
  dimmed?: boolean;
  onPress: (event: PublicEvent) => void;
  onMapPress: (event: PublicEvent) => void;
}

/**
 * Editorial event feed row matching Figma nodes `24:748`–`24:775` (`Events · Upcoming`).
 * Renders uppercase date/month eyebrow, 21px bold title, city + `MAP ↗`, and `#DCDCD8` divider.
 */
export function UpcomingEventRow({
  event,
  dimmed = false,
  onPress,
  onMapPress,
}: UpcomingEventRowProps) {
  return (
    <Pressable
      accessibilityLabel={`${event.title}, ${event.location}`}
      accessibilityRole="button"
      onPress={() => onPress(event)}
      style={({ pressed }) => [
        styles.row,
        dimmed && styles.dimmed,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.eyebrow}>
        {formatEventRowEyebrow(event.start, event.end)}
      </Text>

      <Text style={styles.title}>{event.title}</Text>

      <View style={styles.footerRow}>
        <Text numberOfLines={1} style={styles.location}>
          {event.location}
        </Text>

        <Pressable
          accessibilityLabel={`Open map for ${event.title}`}
          accessibilityRole="link"
          hitSlop={10}
          onPress={(e) => {
            e.stopPropagation();
            onMapPress(event);
          }}
          style={({ pressed }) => [
            styles.mapLink,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.mapLabel}>MAP</Text>
          <DiagonalArrowIcon color={colors.textOnLight} size={12} />
        </Pressable>
      </View>

      <View style={styles.divider} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingTop: 12,
    gap: 7,
  },
  dimmed: {
    opacity: 0.56,
  },
  eyebrow: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 21,
    lineHeight: 24,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 6,
  },
  location: {
    flex: 1,
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  mapLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  mapLabel: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  divider: {
    height: 1,
    backgroundColor: colors.dividerLight,
  },
  pressed: {
    opacity: 0.72,
  },
});
