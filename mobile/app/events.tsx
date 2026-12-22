import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Href, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { usePrivy } from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import { EventDetailSheet } from '@/components/events/event-detail-sheet';
import { EventsFilterSheet } from '@/components/events/events-filter-sheet';
import { EventsHeader } from '@/components/events/events-header';
import { FeaturedEventCarousel } from '@/components/events/featured-event-carousel';
import { UpcomingEventRow } from '@/components/events/upcoming-event-row';
import { MobileNavigationMenu } from '@/components/layout/mobile-navigation-menu';
import { useEvents } from '@/hooks/use-events';
import {
  DEFAULT_EVENT_FILTERS,
  getDateRangeLabel,
  resolveEventMapUrl,
  type EventFilterState,
  type PublicEvent,
} from '@/lib/events';
import type { MobileNavItem } from '@/lib/navigation-items';
import { clearCachedPlayer } from '@/lib/storage';
import { colors, typography } from '@/lib/theme';

export default function EventsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const { user, logout } = usePrivy();
  const { login } = useLogin();

  const [filters, setFilters] = useState<EventFilterState>(
    DEFAULT_EVENT_FILTERS
  );
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [filterInitialSection, setFilterInitialSection] = useState<
    'city' | 'date' | null
  >(null);
  const [selectedEvent, setSelectedEvent] = useState<PublicEvent | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isAuthenticated = Boolean(user);

  const profileInitial = useMemo(() => {
    const emailAccount = user?.linked_accounts?.find(
      (account) => account.type === 'email'
    );
    const address =
      emailAccount && 'address' in emailAccount && typeof emailAccount.address === 'string'
        ? emailAccount.address
        : null;
    return address?.trim().charAt(0) || undefined;
  }, [user]);

  const {
    featuredEvents,
    upcomingEvents,
    pastIrlEvents,
    cities,
    dateRangeOptions,
    isLoading,
    isRefetching,
    error,
    refetchAll,
  } = useEvents(filters);

  const selectedCityName = useMemo(() => {
    if (filters.citySlug === 'all') return null;
    return (
      cities.find((city) => city.slug === filters.citySlug)?.name ??
      filters.citySlug
    );
  }, [cities, filters.citySlug]);

  const activeFilterCount =
    (filters.citySlug !== 'all' ? 1 : 0) +
    (filters.dateRange !== 'all' ? 1 : 0) +
    (filters.sortOrder !== 'asc' ? 1 : 0);

  const hasAnyUpcoming =
    featuredEvents.length > 0 || upcomingEvents.length > 0;

  const openFilterSheet = (section: 'city' | 'date' | null) => {
    setFilterInitialSection(section);
    setFilterSheetOpen(true);
  };

  const handleOpenRegistration = async (event: PublicEvent) => {
    const url = event.ticketsUrl?.trim();
    if (!url) return;
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      void Linking.openURL(url).catch(() => {});
    }
  };

  const handleOpenMap = (event: PublicEvent) => {
    const platform =
      Platform.OS === 'ios'
        ? 'ios'
        : Platform.OS === 'android'
          ? 'android'
          : 'web';
    const url = resolveEventMapUrl(event, platform);
    if (!url) return;
    void Linking.openURL(url).catch(() => {});
  };

  const handleLogin = async () => {
    try {
      const session = await login({ loginMethods: ['email'] });
      if (session?.user) {
        router.push('/(tabs)/card');
      }
    } catch {
      // User dismissed login modal.
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await clearCachedPlayer();
      await logout();
      setIsMenuOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleNavigate = (route: MobileNavItem['route']) => {
    if (route === '/events') {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (route === '/') {
      router.replace('/');
      return;
    }
    router.push(route as Href);
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_EVENT_FILTERS);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <EventsHeader
        onLogoPress={() => router.replace('/')}
        onMenuPress={() => setIsMenuOpen(true)}
        onProfilePress={() => {
          if (isAuthenticated) {
            router.push('/(tabs)/account');
          } else {
            void handleLogin();
          }
        }}
        profileInitial={profileInitial}
      />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 32) },
        ]}
        refreshControl={
          <RefreshControl
            onRefresh={() => void refetchAll()}
            refreshing={isRefetching && !isLoading}
            tintColor={colors.textOnLight}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator color={colors.textOnLight} size="large" />
            <Text style={styles.stateSubtext}>Loading events…</Text>
          </View>
        ) : error ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateTitle}>Unable to load events</Text>
            <Text style={styles.stateSubtext}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void refetchAll()}
              style={({ pressed }) => [
                styles.retryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.retryButtonText}>TRY AGAIN</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Featured event carousel (Figma 21:15–21:32) */}
            <FeaturedEventCarousel
              events={featuredEvents}
              onMapPress={handleOpenMap}
              onRegisterPress={(event) => void handleOpenRegistration(event)}
            />

            {/* Filter & Sort bar (Figma 21:34 / 24:745) */}
            <View style={styles.feedContainer}>
              <View style={styles.filterRow}>
                <Pressable
                  accessibilityLabel="Choose your city"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => openFilterSheet('city')}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <Text style={styles.chooseCityText}>
                    {selectedCityName
                      ? selectedCityName.toUpperCase()
                      : 'CHOOSE YOUR CITY'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityLabel="Filter and sort events"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => openFilterSheet(null)}
                  style={({ pressed }) => [
                    styles.filterAction,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.filterSortText}>
                    {activeFilterCount > 0
                      ? `Filter and sort (${activeFilterCount})`
                      : 'Filter and sort'}
                  </Text>
                </Pressable>
              </View>

              {/* Active filter summary pills */}
              {activeFilterCount > 0 ? (
                <View style={styles.activeFiltersRow}>
                  {selectedCityName ? (
                    <View style={styles.activeChip}>
                      <Text style={styles.activeChipText}>
                        {selectedCityName.toUpperCase()}
                      </Text>
                    </View>
                  ) : null}
                  {filters.dateRange !== 'all' ? (
                    <View style={styles.activeChip}>
                      <Text style={styles.activeChipText}>
                        {getDateRangeLabel(
                          filters.dateRange,
                          dateRangeOptions
                        ).toUpperCase()}
                      </Text>
                    </View>
                  ) : null}
                  {filters.sortOrder === 'desc' ? (
                    <View style={styles.activeChip}>
                      <Text style={styles.activeChipText}>NEWEST FIRST</Text>
                    </View>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={handleClearFilters}
                    style={({ pressed }) => [pressed && styles.pressed]}
                  >
                    <Text style={styles.clearLink}>Clear</Text>
                  </Pressable>
                </View>
              ) : null}

              {/* Upcoming events section (Figma 21:37 & 24:728) */}
              <Text style={styles.sectionHeading}>Upcoming events</Text>

              {upcomingEvents.length > 0 ? (
                <View>
                  {upcomingEvents.map((event) => (
                    <UpcomingEventRow
                      key={event.id}
                      event={event}
                      onMapPress={handleOpenMap}
                      onPress={setSelectedEvent}
                    />
                  ))}
                </View>
              ) : !hasAnyUpcoming ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>No upcoming events</Text>
                  <Text style={styles.emptySubtext}>
                    {activeFilterCount > 0
                      ? 'No events match your current city or date filter.'
                      : 'Check back soon for new IRL nights and listening sessions.'}
                  </Text>
                  {activeFilterCount > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={handleClearFilters}
                      style={({ pressed }) => [
                        styles.retryButton,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.retryButtonText}>CLEAR FILTERS</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <Text style={styles.onlyFeaturedNote}>
                  More upcoming events will be announced soon.
                </Text>
              )}

              {/* Dimmed Past IRL-hosted events section (user preference) */}
              {pastIrlEvents.length > 0 ? (
                <View style={styles.pastSection}>
                  <Text style={styles.pastHeading}>Past IRL events</Text>
                  {pastIrlEvents.map((event) => (
                    <UpcomingEventRow
                      key={event.id}
                      dimmed
                      event={event}
                      onMapPress={handleOpenMap}
                      onPress={setSelectedEvent}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      <EventsFilterSheet
        cities={cities}
        dateRangeOptions={dateRangeOptions}
        filters={filters}
        initialSection={filterInitialSection}
        isOpen={filterSheetOpen}
        onApply={setFilters}
        onClose={() => setFilterSheetOpen(false)}
      />

      <EventDetailSheet
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onMapPress={handleOpenMap}
        onRegisterPress={(event) => {
          setSelectedEvent(null);
          void handleOpenRegistration(event);
        }}
      />

      <MobileNavigationMenu
        isAuthenticated={isAuthenticated}
        isLoggingOut={isLoggingOut}
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onLogin={() => void handleLogin()}
        onLogout={() => void handleLogout()}
        onNavigate={handleNavigate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
  },
  scrollContent: {
    flexGrow: 1,
  },
  stateContainer: {
    paddingHorizontal: 24,
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateTitle: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 20,
    textAlign: 'center',
  },
  stateSubtext: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 4,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: colors.surfaceLight,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.5,
  },
  feedContainer: {
    paddingHorizontal: 16,
    paddingTop: 22,
  },
  filterRow: {
    height: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  chooseCityText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 14,
    letterSpacing: 0.3,
  },
  filterAction: {
    paddingVertical: 6,
  },
  filterSortText: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 13,
  },
  activeFiltersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  activeChip: {
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
  },
  activeChipText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  clearLink: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 13,
    textDecorationLine: 'underline',
    marginLeft: 4,
  },
  sectionHeading: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 22,
    lineHeight: 28,
    marginBottom: 4,
  },
  emptyBox: {
    paddingVertical: 32,
    gap: 10,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    color: colors.textOnLight,
    fontFamily: typography.expanded,
    fontSize: 22,
    lineHeight: 26,
  },
  emptySubtext: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  onlyFeaturedNote: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    paddingVertical: 14,
  },
  pastSection: {
    marginTop: 32,
  },
  pastHeading: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 24,
    marginBottom: 4,
  },
  pressed: {
    opacity: 0.72,
  },
});
