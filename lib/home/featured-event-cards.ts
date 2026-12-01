import { getDiceEventPosterUrl } from '@/lib/dice/get-poster';
import { getDiceEventTicketsUrl } from '@/lib/dice/links';
import type { DiceEvent, DiceVenue } from '@/lib/dice/schemas';
import { MAX_HOMEPAGE_FEATURED_EVENTS } from './homepage-featured';

/**
 * Serializable homepage featured event. `start`/`end` stay as the source strings so
 * manual (calendar-date) events can be read as local dates in the browser.
 */
export type HomepageFeaturedEventCard = {
  id: string;
  title: string;
  poster: string | null;
  start: string | null;
  end: string | null;
  location: string;
  ticketsUrl: string;
  isManual: boolean;
};

export type FeaturedManualEventSource = {
  id: string;
  title: string;
  thumbnail_url: string;
  date: string;
  end_date: string | null;
  city: string;
  rsvp_link: string;
};

export const parseEventDate = (
  value: string | null | undefined
): Date | null => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/** Manual events are calendar dates; read the YYYY-MM-DD prefix as a local date. */
export const parseManualEventDate = (
  value: string | null | undefined
): Date | null => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return parseEventDate(value);
  const [, year, month, day] = match;
  const parsed = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const parseCardDate = (
  card: Pick<HomepageFeaturedEventCard, 'isManual'>,
  value: string | null
): Date | null =>
  card.isManual ? parseManualEventDate(value) : parseEventDate(value);

const getVenueLocation = (venue: DiceVenue | undefined): string => {
  if (!venue) return 'Location TBA';
  const cityCountry = [venue.city, venue.country].filter(Boolean).join(', ');
  return cityCountry || venue.name || 'Location TBA';
};

export const toDiceFeaturedCard = (
  event: DiceEvent
): HomepageFeaturedEventCard => ({
  id: event.id,
  title: event.name,
  poster: getDiceEventPosterUrl(event.images),
  start: event.startDatetime ?? null,
  end: event.endDatetime ?? null,
  location: getVenueLocation(event.venues?.[0]),
  ticketsUrl: getDiceEventTicketsUrl(event.name),
  isManual: false,
});

export const toManualFeaturedCard = (
  event: FeaturedManualEventSource
): HomepageFeaturedEventCard => ({
  id: event.id,
  title: event.title,
  poster: event.thumbnail_url || null,
  start: event.date,
  end: event.end_date,
  location: event.city,
  ticketsUrl: event.rsvp_link,
  isManual: true,
});

/** Soonest first; undated events last, by title. Capped at MAX_HOMEPAGE_FEATURED_EVENTS. */
export function sortFeaturedCards(
  cards: HomepageFeaturedEventCard[]
): HomepageFeaturedEventCard[] {
  return [...cards]
    .sort((a, b) => {
      const aStart = parseCardDate(a, a.start);
      const bStart = parseCardDate(b, b.start);
      if (!aStart && !bStart) return a.title.localeCompare(b.title);
      if (!aStart) return 1;
      if (!bStart) return -1;
      return aStart.getTime() - bStart.getTime();
    })
    .slice(0, MAX_HOMEPAGE_FEATURED_EVENTS);
}
