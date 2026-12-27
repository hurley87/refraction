import { getDiceEventPosterUrl } from '@shared/dice/get-poster';
import { getDiceEventTicketsUrl } from '@shared/dice/links';
import { MAX_HOMEPAGE_FEATURED_EVENTS } from '@shared/home/homepage-featured';
import { buildCityMatcher } from '@shared/utils/normalize-city';
import type { CityDto, DiceEventDto, DiceVenueDto, ManualEventDto } from './api';

export type EventSortOrder = 'asc' | 'desc';

/**
 * Pure-JS date range filter value:
 * - `'all'` — no date bound
 * - `'this-week'` — today through +7 days
 * - `'this-month'` — today through end of current calendar month
 * - `'next-3-months'` — today through +90 days
 * - `'month:YYYY-MM'` — specific calendar month (01..12)
 */
export type DateRangePreset =
  | 'all'
  | 'this-week'
  | 'this-month'
  | 'next-3-months'
  | `month:${string}`;

export interface DateRangeOption {
  value: DateRangePreset;
  label: string;
}

export interface EventFilterState {
  citySlug: string; // 'all' or canonical city slug
  dateRange: DateRangePreset;
  sortOrder: EventSortOrder;
}

export interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  start: Date | null;
  end: Date | null;
  poster: string | null;
  location: string;
  venueName: string | null;
  latitude: number | null;
  longitude: number | null;
  ticketsUrl: string;
  mapsUrl: string | null;
  isManual: boolean;
  hostedByIrl: boolean;
  citySlug: string | null;
  isFeatured: boolean;
}

export interface SplitEventsResult {
  featuredEvents: PublicEvent[];
  upcomingEvents: PublicEvent[];
  pastIrlEvents: PublicEvent[];
}

export const DEFAULT_EVENT_FILTERS: EventFilterState = {
  citySlug: 'all',
  dateRange: 'all',
  sortOrder: 'asc',
};

export function parseEventDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Manual events store calendar dates (often at UTC midnight). Read YYYY-MM-DD
 * as a local calendar date so today's events are never shifted into yesterday.
 */
export function parseManualEventDate(
  value: string | null | undefined
): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return parseEventDate(value);
  const [, year, month, day] = match;
  const parsed = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const MONTH_ABBR = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

const MONTH_FULL = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
] as const;

function monthAbbr(date: Date): string {
  return MONTH_ABBR[date.getMonth()] ?? 'TBA';
}

function twoDigitYear(date: Date): string {
  return String(date.getFullYear()).slice(-2);
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfDayMs(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function isTodayOrFuture(date: Date | null, now = new Date()): boolean {
  if (!date) return true;
  return startOfDayMs(date) >= startOfDayMs(now);
}

/**
 * Compact date chip matching Figma `21:25` (`DEC 2/26`, `MAY 22–24/26`, `DATE TBA`).
 */
export function formatEventDateChip(
  start: Date | null,
  end: Date | null
): string {
  if (!start) return 'DATE TBA';
  const singleDay = `${monthAbbr(start)} ${start.getDate()}/${twoDigitYear(start)}`;
  if (!end || isSameCalendarDay(start, end)) return singleDay;

  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  if (sameMonth) {
    return `${monthAbbr(start)} ${start.getDate()}–${end.getDate()}/${twoDigitYear(end)}`;
  }
  if (sameYear) {
    return `${monthAbbr(start)} ${start.getDate()}–${monthAbbr(end)} ${end.getDate()}/${twoDigitYear(end)}`;
  }
  const endDay = `${monthAbbr(end)} ${end.getDate()}/${twoDigitYear(end)}`;
  return `${singleDay}–${endDay}`;
}

/**
 * Editorial month/date eyebrow for upcoming feed rows (Figma `24:749`, e.g. `DECEMBER · DEC 2/26`).
 */
export function formatEventRowEyebrow(
  start: Date | null,
  end: Date | null
): string {
  if (!start) return 'DATE TBA';
  const month = MONTH_FULL[start.getMonth()] ?? '';
  const chip = formatEventDateChip(start, end);
  return month ? `${month} · ${chip}` : chip;
}

function getVenueLocation(venue: DiceVenueDto | undefined): string {
  if (!venue) return 'Location TBA';
  const cityCountry = [venue.city, venue.country].filter(Boolean).join(', ');
  return cityCountry || venue.name || 'Location TBA';
}

export function mergePublicEvents(
  diceEvents: DiceEventDto[],
  manualEvents: ManualEventDto[],
  cities: CityDto[]
): PublicEvent[] {
  const matchCity = buildCityMatcher(
    cities.map((city) => ({
      slug: city.slug,
      name: city.name,
      aliases: city.aliases ?? [],
    }))
  );

  const dicePublic: PublicEvent[] = diceEvents
    .filter(
      (event) =>
        event.hidden !== true &&
        event.state !== 'DRAFT' &&
        event.state !== 'CANCELLED'
    )
    .map((event) => {
      const venue = event.venues?.[0];
      return {
        id: event.id,
        title: event.name,
        description: event.description ?? null,
        start: parseEventDate(event.startDatetime),
        end: parseEventDate(event.endDatetime),
        poster: getDiceEventPosterUrl(
          event.images?.map((img) => ({
            url: img.url,
            type: img.type ?? null,
          }))
        ),
        location: getVenueLocation(venue),
        venueName: venue?.name ?? null,
        latitude: venue?.latitude ?? null,
        longitude: venue?.longitude ?? null,
        ticketsUrl: getDiceEventTicketsUrl(event.name),
        mapsUrl: null,
        isManual: false,
        hostedByIrl: false,
        citySlug: matchCity(venue?.city),
        isFeatured: false,
      };
    });

  const manualPublic: PublicEvent[] = manualEvents.map((event, index) => ({
    id: event.id ?? `manual-${index}-${event.title}`,
    title: event.title,
    description: null,
    start: parseManualEventDate(event.date),
    end: parseManualEventDate(event.endDate),
    poster: event.thumbnailUrl || null,
    location: event.city || 'Location TBA',
    venueName: null,
    latitude: null,
    longitude: null,
    ticketsUrl: event.rsvpLink,
    mapsUrl: event.mapsLink || null,
    isManual: true,
    hostedByIrl: event.hosted ?? false,
    citySlug: event.citySlug ?? matchCity(event.city),
    isFeatured: event.isFeatured ?? false,
  }));

  return [...dicePublic, ...manualPublic];
}

export function getDateRangeBounds(
  preset: DateRangePreset,
  now = new Date()
): { fromMs: number | null; toMs: number | null } {
  const todayMs = startOfDayMs(now);

  if (preset === 'all') {
    return { fromMs: null, toMs: null };
  }

  if (preset === 'this-week') {
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
    return { fromMs: todayMs, toMs: startOfDayMs(end) };
  }

  if (preset === 'this-month') {
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { fromMs: todayMs, toMs: startOfDayMs(end) };
  }

  if (preset === 'next-3-months') {
    const end = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
    return { fromMs: todayMs, toMs: startOfDayMs(end) };
  }

  const monthMatch = /^month:(\d{4})-(\d{2})$/.exec(preset);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const monthIndex = Number(monthMatch[2]) - 1;
    const from = new Date(year, monthIndex, 1);
    const to = new Date(year, monthIndex + 1, 0);
    return { fromMs: startOfDayMs(from), toMs: startOfDayMs(to) };
  }

  return { fromMs: null, toMs: null };
}

export function buildDateRangeOptions(
  events: PublicEvent[],
  now = new Date()
): DateRangeOption[] {
  const base: DateRangeOption[] = [
    { value: 'all', label: 'Any date' },
    { value: 'this-week', label: 'This week' },
    { value: 'this-month', label: 'This month' },
    { value: 'next-3-months', label: 'Next 3 months' },
  ];

  // Collect distinct upcoming calendar months present in the event list.
  const monthKeys = new Set<string>();
  for (const event of events) {
    if (!event.start || !isTodayOrFuture(event.end ?? event.start, now)) continue;
    const year = event.start.getFullYear();
    const month = String(event.start.getMonth() + 1).padStart(2, '0');
    monthKeys.add(`${year}-${month}`);
  }

  const sortedMonths = Array.from(monthKeys).sort();
  const monthOptions: DateRangeOption[] = sortedMonths.map((key) => {
    const [yearStr, monthStr] = key.split('-');
    const monthName = MONTH_FULL[Number(monthStr) - 1] ?? monthStr;
    const titleMonth =
      monthName.charAt(0) + monthName.slice(1).toLowerCase();
    return {
      value: `month:${key}` as DateRangePreset,
      label: `${titleMonth} ${yearStr}`,
    };
  });

  return [...base, ...monthOptions];
}

export function getDateRangeLabel(
  preset: DateRangePreset,
  options: DateRangeOption[]
): string {
  const match = options.find((opt) => opt.value === preset);
  if (match) return match.label;
  if (preset === 'all') return 'Date Range';
  return preset.replace(/^month:/, '');
}

export function filterEvents(
  events: PublicEvent[],
  filters: Pick<EventFilterState, 'citySlug' | 'dateRange'>,
  now = new Date()
): PublicEvent[] {
  const { fromMs, toMs } = getDateRangeBounds(filters.dateRange, now);

  return events.filter((event) => {
    if (filters.citySlug !== 'all' && event.citySlug !== filters.citySlug) {
      return false;
    }

    if (fromMs !== null || toMs !== null) {
      if (!event.start) return false;
      const startMs = startOfDayMs(event.start);
      const endMs = event.end ? startOfDayMs(event.end) : startMs;
      if (fromMs !== null && endMs < fromMs) return false;
      if (toMs !== null && startMs > toMs) return false;
    }

    return true;
  });
}

function compareEvents(
  a: PublicEvent,
  b: PublicEvent,
  sortOrder: EventSortOrder
): number {
  let cmp = 0;
  if (!a.start && !b.start) cmp = a.title.localeCompare(b.title);
  else if (!a.start) cmp = 1;
  else if (!b.start) cmp = -1;
  else cmp = a.start.getTime() - b.start.getTime();

  return sortOrder === 'asc' ? cmp : -cmp;
}

/**
 * Matches web Events page (`app/events/page.tsx`) split:
 * - `featuredEvents`: up to 3 featured upcoming events (fallback: soonest upcoming)
 * - `upcomingEvents`: remaining upcoming events sorted by `sortOrder`
 * - `pastIrlEvents`: past events hosted by IRL (`hostedByIrl === true`)
 */
export function splitEvents(
  visibleEvents: PublicEvent[],
  featuredDiceEventIds: string[],
  sortOrder: EventSortOrder,
  now = new Date()
): SplitEventsResult {
  const upcomingWithDate = visibleEvents
    .filter((event) => event.start && isTodayOrFuture(event.start, now))
    .sort((a, b) => a.start!.getTime() - b.start!.getTime());

  const featuredDiceSet = new Set(featuredDiceEventIds);
  const featured = upcomingWithDate
    .filter(
      (event) =>
        featuredDiceSet.has(event.id) || (event.isManual && event.isFeatured)
    )
    .slice(0, MAX_HOMEPAGE_FEATURED_EVENTS);

  const featuredEvents =
    featured.length > 0 ? featured : upcomingWithDate.slice(0, 1);
  const featuredIds = new Set(featuredEvents.map((event) => event.id));

  const upcomingEvents = visibleEvents
    .filter((event) => isTodayOrFuture(event.end ?? event.start, now))
    .filter((event) => !featuredIds.has(event.id))
    .sort((a, b) => compareEvents(a, b, sortOrder));

  const pastIrlEvents = visibleEvents
    .filter(
      (event) =>
        event.start !== null &&
        !isTodayOrFuture(event.end ?? event.start, now) &&
        event.hostedByIrl
    )
    .sort((a, b) => compareEvents(a, b, sortOrder));

  return { featuredEvents, upcomingEvents, pastIrlEvents };
}

/**
 * Resolve a native maps link for `MAP ↗`:
 * - Uses an explicit external `mapsUrl` if provided on manual events
 * - Otherwise opens Apple Maps (iOS) or Google Maps (Android) at the venue coordinates or query
 */
export function resolveEventMapUrl(
  event: Pick<
    PublicEvent,
    'mapsUrl' | 'latitude' | 'longitude' | 'venueName' | 'location' | 'title'
  >,
  platform: 'ios' | 'android' | 'web' = 'ios'
): string | null {
  if (event.mapsUrl && /^https?:\/\//i.test(event.mapsUrl.trim())) {
    return event.mapsUrl.trim();
  }

  const queryParts = [event.venueName, event.location].filter(
    (part): part is string => Boolean(part && part !== 'Location TBA')
  );
  const query = queryParts.join(', ') || event.title;
  const encodedQuery = encodeURIComponent(query);

  if (event.latitude != null && event.longitude != null) {
    const coords = `${event.latitude},${event.longitude}`;
    return platform === 'ios'
      ? `https://maps.apple.com/?ll=${coords}&q=${encodedQuery}`
      : `https://www.google.com/maps/search/?api=1&query=${coords}`;
  }

  if (!query.trim()) return null;

  return platform === 'ios'
    ? `https://maps.apple.com/?q=${encodedQuery}`
    : `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
}

/** Compact ticket label for accessibility & detail context. */
export function getTicketPlatformLabel(
  ticketsUrl: string,
  isManual: boolean
): string {
  const lower = ticketsUrl.toLowerCase();
  if (lower.includes('ra.co') || lower.includes('residentadvisor')) {
    return 'Resident Advisor';
  }
  if (lower.includes('dice.fm') || !isManual) {
    return 'DICE';
  }
  return 'RSVP';
}

/** Uppercase ticket action label matching web `IRLTourSection`. */
export function getHomeTicketActionLabel(
  ticketsUrl: string,
  isManual: boolean
): string {
  const lower = ticketsUrl.toLowerCase();
  if (lower.includes('ra.co') || lower.includes('residentadvisor')) {
    return 'VIEW ON RA';
  }
  if (lower.includes('dice.fm') || !isManual) {
    return 'VIEW ON DICE';
  }
  return 'VIEW';
}

/**
 * Selects the homepage hero event and the horizontal carousel events below it.
 * Mirrors web `IRLTourSection` when multiple featured events exist (no duplicates);
 * falls back to upcoming events for the carousel when 0–1 events are featured.
 */
export function selectHomepageEvents(
  featuredEvents: readonly PublicEvent[],
  upcomingEvents: readonly PublicEvent[],
  maxFallbackCarousel = 5
): {
  heroEvent: PublicEvent | null;
  carouselEvents: PublicEvent[];
} {
  const heroEvent = featuredEvents[0] ?? upcomingEvents[0] ?? null;
  if (!heroEvent) {
    return { heroEvent: null, carouselEvents: [] };
  }

  const remainingFeatured = featuredEvents.filter(
    (event) => event.id !== heroEvent.id
  );
  if (remainingFeatured.length > 0) {
    return {
      heroEvent,
      carouselEvents: remainingFeatured,
    };
  }

  return {
    heroEvent,
    carouselEvents: upcomingEvents
      .filter((event) => event.id !== heroEvent.id)
      .slice(0, maxFallbackCarousel),
  };
}
