import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import { useEvents } from '@/hooks/use-events';
import { formatEventDateChip } from '@/lib/events';
import { colors, typography } from '@/lib/theme';

export interface EventsOnHomeSectionProps {
  onExploreEvents: () => void;
}

/**
 * Dark-surface Home Events preview matching Figma node `21:207` (`Events on Home`).
 * Displays the lead featured upcoming event and links into `/events`.
 */
export function EventsOnHomeSection({
  onExploreEvents,
}: EventsOnHomeSectionProps) {
  const { featuredEvents, upcomingEvents, isLoading, error } = useEvents();
  const leadEvent = featuredEvents[0] ?? upcomingEvents[0] ?? null;

  return (
    <View style={styles.section}>
      <Text style={styles.introHeadline}>
        A curated global resource for the best clubs.
      </Text>

      <Pressable
        accessibilityLabel={
          leadEvent ? `${leadEvent.title} — Explore Events` : 'Explore Events'
        }
        accessibilityRole="button"
        onPress={onExploreEvents}
        style={({ pressed }) => [
          styles.artworkCard,
          pressed && styles.pressed,
        ]}
      >
        {isLoading ? (
          <View style={styles.placeholder}>
            <ActivityIndicator color={colors.accent} size="small" />
          </View>
        ) : leadEvent?.poster ? (
          <Image
            accessibilityIgnoresInvertColors
            resizeMode="cover"
            source={{ uri: leadEvent.poster }}
            style={StyleSheet.absoluteFillObject}
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderBadge}>IRL EVENTS</Text>
            <Text style={styles.placeholderSubtext}>
              {error
                ? `Could not load events (${error})`
                : 'Discover upcoming nights & listening sessions'}
            </Text>
          </View>
        )}
      </Pressable>

      {leadEvent ? (
        <Pressable
          accessibilityLabel={leadEvent.title}
          accessibilityRole="button"
          onPress={onExploreEvents}
          style={({ pressed }) => [styles.titleBlock, pressed && styles.pressed]}
        >
          <Text numberOfLines={2} style={styles.eventTitle}>
            {leadEvent.title}
          </Text>
          <Text style={styles.eventMeta}>
            {formatEventDateChip(leadEvent.start, leadEvent.end)} ·{' '}
            {leadEvent.location}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        accessibilityLabel="Explore Events"
        accessibilityRole="button"
        hitSlop={8}
        onPress={onExploreEvents}
        style={({ pressed }) => [styles.ctaRow, pressed && styles.pressed]}
      >
        <Text style={styles.ctaText}>EXPLORE EVENTS</Text>
        <ArrowRightIcon color={colors.accent} size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    paddingTop: 28,
    paddingBottom: 28,
    gap: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  introHeadline: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 23,
    lineHeight: 28,
  },
  artworkCard: {
    height: 220,
    width: '100%',
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 8,
    backgroundColor: colors.surface,
  },
  placeholderBadge: {
    color: colors.accent,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 1.2,
  },
  placeholderSubtext: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    textAlign: 'center',
  },
  titleBlock: {
    gap: 4,
  },
  eventTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 21,
    lineHeight: 26,
  },
  eventMeta: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  ctaText: {
    color: colors.accent,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
