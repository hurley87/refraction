import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchActiveCities,
  fetchDiceEvents,
  fetchFeaturedDiceEventIds,
  fetchManualEvents,
  type CityDto,
} from '@/lib/api';
import {
  buildDateRangeOptions,
  DEFAULT_EVENT_FILTERS,
  filterEvents,
  mergePublicEvents,
  splitEvents,
  type DateRangeOption,
  type EventFilterState,
  type PublicEvent,
} from '@/lib/events';

export interface UseEventsResult {
  allEvents: PublicEvent[];
  featuredEvents: PublicEvent[];
  upcomingEvents: PublicEvent[];
  pastIrlEvents: PublicEvent[];
  cities: CityDto[];
  dateRangeOptions: DateRangeOption[];
  isLoading: boolean;
  isRefetching: boolean;
  error: string | null;
  refetchAll: () => Promise<void>;
}

/**
 * Fetches DICE events, manual events, featured DICE IDs, and active cities
 * in parallel, returning filtered and split lists matching the web Events page.
 */
export function useEvents(
  filters: EventFilterState = DEFAULT_EVENT_FILTERS
): UseEventsResult {
  const diceQuery = useQuery({
    queryKey: ['mobile-dice-events'],
    queryFn: fetchDiceEvents,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const manualQuery = useQuery({
    queryKey: ['mobile-manual-events'],
    queryFn: fetchManualEvents,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const featuredQuery = useQuery({
    queryKey: ['mobile-featured-dice-events'],
    queryFn: fetchFeaturedDiceEventIds,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const citiesQuery = useQuery({
    queryKey: ['mobile-cities'],
    queryFn: fetchActiveCities,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const cities = useMemo(() => citiesQuery.data ?? [], [citiesQuery.data]);
  const featuredIds = useMemo(
    () => featuredQuery.data ?? [],
    [featuredQuery.data]
  );

  const allEvents = useMemo(
    () =>
      mergePublicEvents(
        diceQuery.data ?? [],
        manualQuery.data ?? [],
        cities
      ),
    [diceQuery.data, manualQuery.data, cities]
  );

  const dateRangeOptions = useMemo(
    () => buildDateRangeOptions(allEvents),
    [allEvents]
  );

  const visibleEvents = useMemo(
    () => filterEvents(allEvents, filters),
    [allEvents, filters]
  );

  const { featuredEvents, upcomingEvents, pastIrlEvents } = useMemo(
    () => splitEvents(visibleEvents, featuredIds, filters.sortOrder),
    [visibleEvents, featuredIds, filters.sortOrder]
  );

  const isLoading =
    (diceQuery.isLoading && manualQuery.isLoading) ||
    (allEvents.length === 0 &&
      (diceQuery.isLoading || manualQuery.isLoading));

  const isRefetching =
    diceQuery.isRefetching ||
    manualQuery.isRefetching ||
    featuredQuery.isRefetching ||
    citiesQuery.isRefetching;

  // Surface an error whenever nothing loaded and at least one feed failed.
  const error = useMemo(() => {
    if (allEvents.length > 0) return null;
    const firstError = manualQuery.error ?? diceQuery.error;
    if (firstError) {
      return firstError instanceof Error
        ? firstError.message
        : 'Unable to load events right now.';
    }
    return null;
  }, [allEvents.length, diceQuery.error, manualQuery.error]);

  const refetchAll = useCallback(async () => {
    await Promise.all([
      diceQuery.refetch(),
      manualQuery.refetch(),
      featuredQuery.refetch(),
      citiesQuery.refetch(),
    ]);
  }, [diceQuery, manualQuery, featuredQuery, citiesQuery]);

  return {
    allEvents,
    featuredEvents,
    upcomingEvents,
    pastIrlEvents,
    cities,
    dateRangeOptions,
    isLoading,
    isRefetching,
    error,
    refetchAll,
  };
}
