import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { HomepageFeaturedRow } from '@/lib/db/homepage-featured-events';
import type { DiceEvent } from '@/lib/dice/schemas';

const mockListRows = vi.fn<() => Promise<HomepageFeaturedRow[]>>();
const mockFetchEvent = vi.fn<(id: string) => Promise<DiceEvent>>();

vi.mock('next/cache', () => ({
  unstable_cache: <T>(fn: T) => fn,
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/db/homepage-featured-events', () => ({
  listHomepageFeaturedRows: () => mockListRows(),
}));

vi.mock('@/lib/dice/client', () => ({
  fetchEvent: (id: string) => mockFetchEvent(id),
}));

import { resolveHomepageFeaturedEvents } from '../homepage-featured-events';

const diceRow = (id: string): HomepageFeaturedRow => ({
  id: `row-${id}`,
  dice_event_id: id,
  manual_event_id: null,
  featured_at: '2026-11-01T00:00:00Z',
  manual_events: null,
});

const manualRow = (
  id: string,
  title: string,
  date: string
): HomepageFeaturedRow => ({
  id: `row-${id}`,
  dice_event_id: null,
  manual_event_id: id,
  featured_at: '2026-11-01T00:00:00Z',
  manual_events: {
    id,
    title,
    thumbnail_url: '',
    date,
    end_date: null,
    city: 'Toronto',
    rsvp_link: 'https://ra.co/events/1',
  },
});

const diceEvent = (
  id: string,
  name: string,
  startDatetime: string,
  extra: Partial<DiceEvent> = {}
): DiceEvent =>
  ({
    id,
    name,
    startDatetime,
    endDatetime: null,
    images: [{ type: 'SQUARE', url: `https://img/${id}.jpg` }],
    venues: [{ name: 'Club', city: 'Berlin', country: 'Germany' }],
    ...extra,
  }) as DiceEvent;

describe('resolveHomepageFeaturedEvents', () => {
  beforeEach(() => {
    mockListRows.mockReset();
    mockFetchEvent.mockReset();
  });

  it('merges DICE and manual events, soonest first', async () => {
    mockListRows.mockResolvedValue([
      diceRow('d-late'),
      manualRow('m-1', 'Manual Mid', '2026-12-10T00:00:00+00:00'),
      diceRow('d-early'),
    ]);
    mockFetchEvent.mockImplementation(async (id) =>
      id === 'd-late'
        ? diceEvent(id, 'Dice Late', '2026-12-20T22:00:00Z')
        : diceEvent(id, 'Dice Early', '2026-12-05T22:00:00Z')
    );

    const cards = await resolveHomepageFeaturedEvents();

    expect(cards.map((card) => card.title)).toEqual([
      'Dice Early',
      'Manual Mid',
      'Dice Late',
    ]);
    expect(cards[0]).toMatchObject({
      id: 'd-early',
      poster: 'https://img/d-early.jpg',
      location: 'Berlin, Germany',
      isManual: false,
    });
    expect(cards[1]).toMatchObject({
      id: 'm-1',
      location: 'Toronto',
      ticketsUrl: 'https://ra.co/events/1',
      isManual: true,
    });
  });

  it('fetches each featured DICE event by id, so events outside the first page still appear', async () => {
    mockListRows.mockResolvedValue([diceRow('RXZlbnQ6OTk5OTk=')]);
    mockFetchEvent.mockResolvedValue(
      diceEvent('RXZlbnQ6OTk5OTk=', 'Far Future', '2027-06-01T22:00:00Z')
    );

    const cards = await resolveHomepageFeaturedEvents();

    expect(mockFetchEvent).toHaveBeenCalledWith('RXZlbnQ6OTk5OTk=');
    expect(cards.map((card) => card.title)).toEqual(['Far Future']);
  });

  it('skips DICE events that fail to load or are hidden, draft or cancelled', async () => {
    mockListRows.mockResolvedValue([
      diceRow('failed'),
      diceRow('hidden'),
      diceRow('draft'),
      diceRow('cancelled'),
      diceRow('ok'),
    ]);
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    mockFetchEvent.mockImplementation(async (id) => {
      if (id === 'failed') throw new Error('DICE down');
      if (id === 'hidden')
        return diceEvent(id, 'Hidden', '2026-12-01T00:00:00Z', {
          hidden: true,
        });
      if (id === 'draft')
        return diceEvent(id, 'Draft', '2026-12-01T00:00:00Z', {
          state: 'DRAFT',
        });
      if (id === 'cancelled')
        return diceEvent(id, 'Cancelled', '2026-12-01T00:00:00Z', {
          state: 'CANCELLED',
        });
      return diceEvent(id, 'Visible', '2026-12-01T00:00:00Z');
    });

    const cards = await resolveHomepageFeaturedEvents();

    expect(cards.map((card) => card.title)).toEqual(['Visible']);
    consoleError.mockRestore();
  });

  it('returns at most three events, with undated ones last', async () => {
    mockListRows.mockResolvedValue([
      manualRow('m-a', 'A', '2026-12-04T00:00:00+00:00'),
      manualRow('m-b', 'B', '2026-12-03T00:00:00+00:00'),
      diceRow('undated'),
      manualRow('m-c', 'C', '2026-12-02T00:00:00+00:00'),
    ]);
    mockFetchEvent.mockResolvedValue(
      diceEvent('undated', 'Undated', '', { startDatetime: null })
    );

    const cards = await resolveHomepageFeaturedEvents();

    expect(cards.map((card) => card.title)).toEqual(['C', 'B', 'A']);
  });

  it('returns an empty list when nothing is featured', async () => {
    mockListRows.mockResolvedValue([]);

    await expect(resolveHomepageFeaturedEvents()).resolves.toEqual([]);
    expect(mockFetchEvent).not.toHaveBeenCalled();
  });
});
