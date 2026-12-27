import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowRightIcon,
  DiagonalArrowIcon,
  WelcomeEllipse,
} from '@/components/icons/irl-icons';
import { useEvents } from '@/hooks/use-events';
import {
  formatEventDateChip,
  getHomeTicketActionLabel,
  selectHomepageEvents,
  type PublicEvent,
} from '@/lib/events';
import { colors, typography } from '@/lib/theme';

const CAROUSEL_CARD_WIDTH = 214;
const CAROUSEL_CARD_GAP = 21;

export interface EventsOnHomeSectionProps {
  onExploreEvents: () => void;
}

/**
 * Dark-surface Home Events section ("IRL Picks") matching the web homepage
 * mobile layout (`components/home/irl-tour-section.tsx`):
 * - Full-width 4:5 featured hero event with metadata & ticket link
 * - Horizontal snap carousel of additional featured / upcoming events below
 * - Full-width white `EXPLORE EVENTS →` CTA linking to `/events`
 */
export function EventsOnHomeSection({
  onExploreEvents,
}: EventsOnHomeSectionProps) {
  const { featuredEvents, upcomingEvents, isLoading, error } = useEvents();
  const { heroEvent, carouselEvents } = selectHomepageEvents(
    featuredEvents,
    upcomingEvents
  );

  const handleEventPress = async (event: PublicEvent) => {
    const url = event.ticketsUrl?.trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      onExploreEvents();
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      void Linking.openURL(url).catch(() => onExploreEvents());
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.paddedBlock}>
        <View style={styles.eyebrowRow}>
          <WelcomeEllipse size={16} />
          <Text style={styles.eyebrowText}>IRL Picks</Text>
        </View>

        <Text style={styles.introHeadline}>
          A curated global resource for the best clubs.
        </Text>
      </View>

      {/* Full-width featured hero event */}
      <View style={styles.paddedBlock}>
        {heroEvent ? (
          <Pressable
            accessibilityLabel={`${heroEvent.title} — ${getHomeTicketActionLabel(
              heroEvent.ticketsUrl,
              heroEvent.isManual
            )}`}
            accessibilityRole="button"
            onPress={() => void handleEventPress(heroEvent)}
            style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
          >
            <View style={styles.heroPoster}>
              {heroEvent.poster ? (
                <Image
                  accessibilityIgnoresInvertColors
                  resizeMode="cover"
                  source={{ uri: heroEvent.poster }}
                  style={StyleSheet.absoluteFillObject}
                />
              ) : (
                <View style={styles.placeholder}>
                  <Text style={styles.placeholderBadge}>IRL EVENT</Text>
                </View>
              )}
            </View>

            <View style={styles.heroDetails}>
              <Text style={styles.nextEventLabel}>NEXT EVENT</Text>
              <Text numberOfLines={3} style={styles.heroTitle}>
                {heroEvent.title}
              </Text>

              <View style={styles.heroMetaRow}>
                <Text numberOfLines={1} style={styles.heroMetaText}>
                  {formatEventDateChip(heroEvent.start, heroEvent.end)} ·{' '}
                  {heroEvent.location}
                </Text>

                <View style={styles.ticketLinkBadge}>
                  <Text style={styles.ticketLinkText}>
                    {getHomeTicketActionLabel(
                      heroEvent.ticketsUrl,
                      heroEvent.isManual
                    )}
                  </Text>
                  <DiagonalArrowIcon color="#DBDBDB" size={13} />
                </View>
              </View>
            </View>
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel="Explore Events"
            accessibilityRole="button"
            onPress={onExploreEvents}
            style={({ pressed }) => [
              styles.heroPoster,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.placeholder}>
              {isLoading ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <>
                  <Text style={styles.placeholderBadge}>IRL EVENTS</Text>
                  <Text style={styles.placeholderSubtext}>
                    {error
                      ? `Could not load events (${error})`
                      : 'Discover upcoming nights & listening sessions'}
                  </Text>
                </>
              )}
            </View>
          </Pressable>
        )}
      </View>

      {/* Horizontal swipeable carousel of additional events */}
      {carouselEvents.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.carouselContent}
          decelerationRate="fast"
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToAlignment="start"
          snapToInterval={CAROUSEL_CARD_WIDTH + CAROUSEL_CARD_GAP}
        >
          {carouselEvents.map((event) => (
            <Pressable
              key={event.id}
              accessibilityLabel={`${event.title} — ${formatEventDateChip(
                event.start,
                event.end
              )}`}
              accessibilityRole="button"
              onPress={() => void handleEventPress(event)}
              style={({ pressed }) => [
                styles.carouselCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.carouselPoster}>
                {event.poster ? (
                  <Image
                    accessibilityIgnoresInvertColors
                    resizeMode="cover"
                    source={{ uri: event.poster }}
                    style={StyleSheet.absoluteFillObject}
                  />
                ) : (
                  <View style={styles.placeholder}>
                    <Text style={styles.placeholderBadge}>IRL</Text>
                  </View>
                )}
              </View>

              <Text numberOfLines={2} style={styles.carouselTitle}>
                {event.title}
              </Text>

              <Text numberOfLines={1} style={styles.carouselMeta}>
                {formatEventDateChip(event.start, event.end)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {/* Full-width white Explore Events CTA */}
      <View style={styles.paddedBlock}>
        <Pressable
          accessibilityLabel="Explore Events"
          accessibilityRole="button"
          onPress={onExploreEvents}
          style={({ pressed }) => [styles.ctaButton, pressed && styles.pressed]}
        >
          <Text style={styles.ctaButtonText}>EXPLORE EVENTS</Text>
          <ArrowRightIcon color={colors.textOnLight} size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingTop: 34,
    paddingBottom: 32,
    gap: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  paddedBlock: {
    paddingHorizontal: 16,
    gap: 12,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyebrowText: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 19,
    lineHeight: 24,
  },
  introHeadline: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 28,
    lineHeight: 33,
  },
  heroCard: {
    width: '100%',
  },
  heroPoster: {
    width: '100%',
    aspectRatio: 4 / 5,
    backgroundColor: '#1A1A1A',
    overflow: 'hidden',
  },
  heroDetails: {
    paddingTop: 14,
    gap: 10,
  },
  nextEventLabel: {
    color: '#DBDBDB',
    fontFamily: typography.bold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.44,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 23,
    lineHeight: 28,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroMetaText: {
    flex: 1,
    color: '#DBDBDB',
    fontFamily: typography.regular,
    fontSize: 12,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  ticketLinkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#DBDBDB',
    paddingBottom: 1,
  },
  ticketLinkText: {
    color: '#DBDBDB',
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  carouselContent: {
    paddingHorizontal: 16,
    gap: CAROUSEL_CARD_GAP,
  },
  carouselCard: {
    width: CAROUSEL_CARD_WIDTH,
    gap: 10,
  },
  carouselPoster: {
    width: CAROUSEL_CARD_WIDTH,
    aspectRatio: 3 / 4,
    backgroundColor: '#1A1A1A',
    overflow: 'hidden',
  },
  carouselTitle: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  carouselMeta: {
    color: '#DBDBDB',
    fontFamily: typography.regular,
    fontSize: 12,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 8,
    backgroundColor: '#1A1A1A',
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
  ctaButton: {
    height: 44,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaButtonText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.78,
  },
});
