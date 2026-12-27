import {
  buildDateRangeOptions,
  filterEvents,
  formatEventDateChip,
  formatEventRowEyebrow,
  getHomeTicketActionLabel,
  mergePublicEvents,
  resolveEventMapUrl,
  selectHomepageEvents,
  splitEvents,
} from '@/lib/events';
import type { CityDto, DiceEventDto, ManualEventDto } from '@/lib/api';

const SAMPLE_CITIES: CityDto[] = [
  { id: 'c1', name: 'London', slug: 'london', aliases: ['LDN'] },
  { id: 'c2', name: 'New York', slug: 'new-york', aliases: ['NYC', 'Brooklyn'] },
  { id: 'c3', name: 'Berlin', slug: 'berlin', aliases: [] },
];

const SAMPLE_DICE: DiceEventDto[] = [
  {
    id: 'dice-1',
    name: 'Charli XCX — Apple Music Hall',
    startDatetime: '2026-12-28T20:00:00Z',
    endDatetime: '2026-12-28T23:30:00Z',
    images: [{ url: 'https://cdn.example.com/charli.png', type: 'SQUARE' }],
    venues: [
      {
        name: 'Apple Music Hall',
        city: 'LDN',
        country: 'UK',
        latitude: 51.5072,
        longitude: -0.1276,
      },
    ],
  },
  {
    id: 'dice-draft',
    name: 'Hidden Draft Event',
    state: 'DRAFT',
    startDatetime: '2026-12-29T20:00:00Z',
  },
];

const SAMPLE_MANUAL: ManualEventDto[] = [
  {
    id: 'man-upcoming',
    title: 'RAW CUTS — Ground Basel 2026',
    thumbnailUrl: 'https://cdn.example.com/rawcuts.png',
    date: '2027-01-15',
    endDate: '2027-01-17',
    city: 'Brooklyn',
    mapsLink: 'https://maps.google.com/?q=Ground+Basel',
    rsvpLink: 'https://ra.co/events/123',
    hosted: true,
    isFeatured: false,
  },
  {
    id: 'man-past-irl',
    title: 'IRL Summer Listening Night',
    thumbnailUrl: '',
    date: '2026-06-10',
    city: 'Berlin',
    rsvpLink: 'https://irl.energy/past',
    hosted: true,
    isFeatured: false,
  },
  {
    id: 'man-past-partner',
    title: 'Partner Past Show',
    thumbnailUrl: '',
    date: '2026-06-11',
    city: 'Berlin',
    rsvpLink: 'https://partner.example.com',
    hosted: false,
    isFeatured: false,
  },
];

describe('mobile events helpers', () => {
  const fixedNow = new Date(2026, 11, 22, 12, 0, 0); // Dec 22, 2026

  it('merges DICE + manual events, drops drafts, and matches city aliases', () => {
    const merged = mergePublicEvents(SAMPLE_DICE, SAMPLE_MANUAL, SAMPLE_CITIES);
    expect(merged.map((e) => e.id)).toEqual([
      'dice-1',
      'man-upcoming',
      'man-past-irl',
      'man-past-partner',
    ]);
    expect(merged[0].citySlug).toBe('london');
    expect(merged[1].citySlug).toBe('new-york');
    expect(merged[2].citySlug).toBe('berlin');
  });

  it('formats single-day, same-month, cross-month, and TBA date chips', () => {
    expect(formatEventDateChip(null, null)).toBe('DATE TBA');
    expect(formatEventDateChip(new Date(2026, 11, 2), null)).toBe('DEC 2/26');
    expect(
      formatEventDateChip(new Date(2026, 4, 22), new Date(2026, 4, 24))
    ).toBe('MAY 22–24/26');
    expect(
      formatEventDateChip(new Date(2026, 4, 30), new Date(2026, 5, 1))
    ).toBe('MAY 30–JUN 1/26');
    expect(formatEventRowEyebrow(new Date(2026, 11, 2), null)).toBe(
      'DECEMBER · DEC 2/26'
    );
  });

  it('splits featured, upcoming, and past IRL-hosted events accurately', () => {
    const merged = mergePublicEvents(SAMPLE_DICE, SAMPLE_MANUAL, SAMPLE_CITIES);
    const { featuredEvents, upcomingEvents, pastIrlEvents } = splitEvents(
      merged,
      ['dice-1'],
      'asc',
      fixedNow
    );

    expect(featuredEvents.map((e) => e.id)).toEqual(['dice-1']);
    expect(upcomingEvents.map((e) => e.id)).toEqual(['man-upcoming']);
    // Only hostedByIrl past events should appear
    expect(pastIrlEvents.map((e) => e.id)).toEqual(['man-past-irl']);
  });

  it('filters by city and pure-JS date presets', () => {
    const merged = mergePublicEvents(SAMPLE_DICE, SAMPLE_MANUAL, SAMPLE_CITIES);

    const londonOnly = filterEvents(
      merged,
      { citySlug: 'london', dateRange: 'all' },
      fixedNow
    );
    expect(londonOnly.map((e) => e.id)).toEqual(['dice-1']);

    const thisWeek = filterEvents(
      merged,
      { citySlug: 'all', dateRange: 'this-week' },
      fixedNow
    );
    expect(thisWeek.map((e) => e.id)).toEqual(['dice-1']);

    const janMonth = filterEvents(
      merged,
      { citySlug: 'all', dateRange: 'month:2027-01' },
      fixedNow
    );
    expect(janMonth.map((e) => e.id)).toEqual(['man-upcoming']);

    const options = buildDateRangeOptions(merged, fixedNow);
    expect(options.some((opt) => opt.value === 'month:2027-01')).toBe(true);
  });

  it('resolves external mapsLink or platform-native Apple/Google Maps URLs', () => {
    const merged = mergePublicEvents(SAMPLE_DICE, SAMPLE_MANUAL, SAMPLE_CITIES);
    const diceEvt = merged[0];
    const manualEvt = merged[1];

    expect(resolveEventMapUrl(manualEvt, 'ios')).toBe(
      'https://maps.google.com/?q=Ground+Basel'
    );
    expect(resolveEventMapUrl(diceEvt, 'ios')).toContain(
      'https://maps.apple.com/?ll=51.5072,-0.1276'
    );
    expect(resolveEventMapUrl(diceEvt, 'android')).toContain(
      'https://www.google.com/maps/search/?api=1&query=51.5072,-0.1276'
    );
  });

  it('selects hero event and carousel events without duplicates', () => {
    const merged = mergePublicEvents(SAMPLE_DICE, SAMPLE_MANUAL, SAMPLE_CITIES);
    const [first, second, third] = merged;

    // When multiple featured events exist, hero is first and carousel holds the rest.
    const multiFeatured = selectHomepageEvents([first, second, third], []);
    expect(multiFeatured.heroEvent?.id).toBe(first.id);
    expect(multiFeatured.carouselEvents.map((e) => e.id)).toEqual([
      second.id,
      third.id,
    ]);

    // When only one featured event exists, carousel falls back to upcoming events.
    const singleFeatured = selectHomepageEvents([first], [first, second, third]);
    expect(singleFeatured.heroEvent?.id).toBe(first.id);
    expect(singleFeatured.carouselEvents.map((e) => e.id)).toEqual([
      second.id,
      third.id,
    ]);
  });

  it('formats homepage ticket action labels for RA, DICE, and generic RSVP links', () => {
    expect(getHomeTicketActionLabel('https://ra.co/events/123', true)).toBe(
      'VIEW ON RA'
    );
    expect(getHomeTicketActionLabel('https://dice.fm/event/abc', false)).toBe(
      'VIEW ON DICE'
    );
    expect(getHomeTicketActionLabel('https://irl.energy/rsvp', true)).toBe(
      'VIEW'
    );
  });
});
