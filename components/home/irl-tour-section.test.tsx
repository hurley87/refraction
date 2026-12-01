import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import type { HomepageFeaturedEventCard } from '@/lib/home/featured-event-cards';
import IRLTourSection from './irl-tour-section';

const featuredEvents: HomepageFeaturedEventCard[] = [
  {
    id: 'dice-1',
    title: 'Dice Featured',
    poster: null,
    start: '2026-12-10T20:00:00Z',
    end: null,
    location: 'Berlin, Germany',
    ticketsUrl: 'https://dice.fm/search?q=Dice%20Featured',
    isManual: false,
  },
  {
    id: 'manual-1',
    title: 'Manual Featured One',
    poster: null,
    start: '2026-12-12T00:00:00+00:00',
    end: null,
    location: 'Toronto',
    ticketsUrl: 'https://example.com/one',
    isManual: true,
  },
  {
    id: 'manual-2',
    title: 'Manual Featured Two',
    poster: null,
    start: '2026-12-14T00:00:00+00:00',
    end: null,
    location: 'Miami',
    ticketsUrl: 'https://example.com/two',
    isManual: true,
  },
];

describe('IRLTourSection featured events', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders every featured event immediately without fetching', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(<IRLTourSection featuredEvents={featuredEvents} />);

    for (const event of featuredEvents) {
      expect(screen.getAllByText(event.title).length).toBeGreaterThan(0);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('shows each featured event once when fewer than three are featured', () => {
    const clientWidth = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(1440);

    render(<IRLTourSection featuredEvents={featuredEvents.slice(0, 2)} />);

    // Once in the mobile layout and once in the desktop row.
    expect(screen.getAllByText('Dice Featured')).toHaveLength(2);
    expect(screen.getAllByText('Manual Featured One')).toHaveLength(2);
    clientWidth.mockRestore();
  });

  it('reads manual event dates as calendar dates', () => {
    render(<IRLTourSection featuredEvents={[featuredEvents[1]!]} />);

    expect(screen.getAllByText('DEC 12/26').length).toBeGreaterThan(0);
  });

  it('shows the fallback poster when nothing is featured', () => {
    render(<IRLTourSection featuredEvents={[]} />);

    expect(screen.getByAltText('IRL Tour poster')).toBeTruthy();
  });
});
