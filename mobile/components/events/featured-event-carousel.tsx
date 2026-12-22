import { useEffect, useRef, useState } from 'react';
import {
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ArrowRightIcon,
  DiagonalArrowIcon,
} from '@/components/icons/irl-icons';
import { formatEventDateChip, type PublicEvent } from '@/lib/events';
import { colors, typography } from '@/lib/theme';

export interface FeaturedEventCarouselProps {
  events: PublicEvent[];
  onRegisterPress: (event: PublicEvent) => void;
  onMapPress: (event: PublicEvent) => void;
}

/**
 * Full-bleed swipeable featured event carousel + NEXT EVENT detail block
 * matching Figma nodes `21:15`–`21:32` and `24:820`.
 */
export function FeaturedEventCarousel({
  events,
  onRegisterPress,
  onMapPress,
}: FeaturedEventCarouselProps) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Reset active slide when the filtered featured list shrinks/changes.
  useEffect(() => {
    if (activeIndex >= events.length) {
      setActiveIndex(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [activeIndex, events.length]);

  if (events.length === 0) {
    return null;
  }

  const activeEvent = events[activeIndex] ?? events[0];

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / Math.max(screenWidth, 1));
    setActiveIndex(Math.min(events.length - 1, Math.max(0, nextIndex)));
  };

  const handleSelectDot = (index: number) => {
    setActiveIndex(index);
    scrollRef.current?.scrollTo({ x: index * screenWidth, animated: true });
  };

  return (
    <View style={styles.container}>
      {/* Full-bleed swipeable poster carousel */}
      <ScrollView
        ref={scrollRef}
        decelerationRate="fast"
        horizontal
        onMomentumScrollEnd={handleMomentumScrollEnd}
        pagingEnabled
        scrollEnabled={events.length > 1}
        showsHorizontalScrollIndicator={false}
      >
        {events.map((event) => (
          <Pressable
            key={event.id}
            accessibilityLabel={`View registration for ${event.title}`}
            accessibilityRole="button"
            onPress={() => onRegisterPress(event)}
            style={[styles.slide, { width: screenWidth }]}
          >
            {event.poster ? (
              <Image
                accessibilityIgnoresInvertColors
                resizeMode="cover"
                source={{ uri: event.poster }}
                style={StyleSheet.absoluteFillObject}
              />
            ) : (
              <View style={styles.posterFallback}>
                <Text style={styles.posterFallbackText}>IRL EVENT</Text>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>

      {/* Pagination dots (shown when 2+ featured events exist) */}
      {events.length > 1 ? (
        <View
          accessibilityRole="tablist"
          style={styles.paginationRow}
        >
          {events.map((event, index) => {
            const isActive = index === activeIndex;
            return (
              <Pressable
                key={event.id}
                accessibilityLabel={`Featured event ${index + 1} of ${events.length}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                hitSlop={8}
                onPress={() => handleSelectDot(index)}
                style={[styles.dot, isActive && styles.dotActive]}
              />
            );
          })}
        </View>
      ) : (
        <View style={styles.singleSlideSpacer} />
      )}

      {/* NEXT EVENT metadata + actions */}
      <View style={styles.detailsBlock}>
        <Text style={styles.eyebrow}>NEXT EVENT</Text>

        <Text style={styles.title}>{activeEvent.title}</Text>

        <View style={styles.metaRow}>
          <View style={styles.pillsRow}>
            <View style={styles.pill}>
              <Text numberOfLines={1} style={styles.pillText}>
                {formatEventDateChip(activeEvent.start, activeEvent.end)}
              </Text>
            </View>
            <View style={[styles.pill, styles.cityPill]}>
              <Text numberOfLines={1} style={styles.pillText}>
                {activeEvent.location.toUpperCase()}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityLabel={`Open map for ${activeEvent.title}`}
            accessibilityRole="link"
            hitSlop={8}
            onPress={() => onMapPress(activeEvent)}
            style={({ pressed }) => [
              styles.mapButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.mapLabel}>MAP</Text>
            <DiagonalArrowIcon color={colors.textOnLight} size={14} />
          </Pressable>
        </View>

        <Pressable
          accessibilityLabel={`Register for ${activeEvent.title}`}
          accessibilityRole="button"
          onPress={() => onRegisterPress(activeEvent)}
          style={({ pressed }) => [
            styles.registerButton,
            pressed && styles.registerButtonPressed,
          ]}
        >
          <Text style={styles.registerLabel}>REGISTER</Text>
          <ArrowRightIcon color={colors.surfaceLight} size={20} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceLight,
  },
  slide: {
    height: 222,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  posterFallback: {
    flex: 1,
    backgroundColor: '#1F1F22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterFallbackText: {
    color: colors.accent,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 1.2,
  },
  paginationRow: {
    height: 31,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  singleSlideSpacer: {
    height: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DBDBDB',
  },
  dotActive: {
    backgroundColor: colors.textOnLight,
  },
  detailsBlock: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 14,
  },
  eyebrow: {
    color: colors.textOnLightSubtle,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  title: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: -0.4,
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
    borderColor: colors.borderLight,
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
    paddingLeft: 4,
  },
  mapLabel: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 16,
    letterSpacing: 0.3,
  },
  registerButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  registerButtonPressed: {
    opacity: 0.85,
  },
  registerLabel: {
    color: colors.surfaceLight,
    fontFamily: typography.bold,
    fontSize: 16,
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.72,
  },
});
