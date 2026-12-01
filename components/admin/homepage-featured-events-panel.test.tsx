import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import type { DiceEvent } from '@/lib/dice';
import {
  buildFeaturedPanelItems,
  HomepageFeaturedEventsPanel,
} from './homepage-featured-events-panel';

const diceEvents = [
  {
    id: 'dice-late',
    name: 'Dice Late',
    startDatetime: '2026-12-20T22:00:00Z',
    images: [],
  },
  {
    id: 'dice-not-featured',
    name: 'Not Featured',
    startDatetime: '2026-12-01T22:00:00Z',
    images: [],
  },
] as unknown as DiceEvent[];

const manualEvents = [
  {
    id: 'manual-early',
    title: 'Manual Early',
    thumbnailUrl: '',
    date: '2026-12-05T00:00:00+00:00',
    isFeatured: true,
  },
  {
    id: 'manual-off',
    title: 'Manual Off',
    thumbnailUrl: '',
    date: '2026-12-02T00:00:00+00:00',
    isFeatured: false,
  },
];

describe('buildFeaturedPanelItems', () => {
  it('lists only featured events, soonest first, with unknown DICE ids last', () => {
    const items = buildFeaturedPanelItems(
      ['dice-late', 'dice-missing'],
      diceEvents,
      manualEvents
    );

    expect(items.map((item) => [item.source, item.id])).toEqual([
      ['manual', 'manual-early'],
      ['dice', 'dice-late'],
      ['dice', 'dice-missing'],
    ]);
    expect(items[2]).toMatchObject({ isUnresolved: true });
  });
});

describe('HomepageFeaturedEventsPanel', () => {
  it('shows featured events, empty slots, and unfeatures on click', () => {
    const items = buildFeaturedPanelItems(
      ['dice-late'],
      diceEvents,
      manualEvents
    );
    const onUnfeature = vi.fn();

    render(
      <HomepageFeaturedEventsPanel items={items} onUnfeature={onUnfeature} />
    );

    expect(
      screen.getByText('2/3 slots used · shown soonest first')
    ).toBeTruthy();
    expect(screen.getByText('Manual Early')).toBeTruthy();
    expect(screen.getByText('Dice Late')).toBeTruthy();
    expect(screen.getAllByText(/Empty slot/)).toHaveLength(1);

    fireEvent.click(screen.getAllByRole('button', { name: 'Unfeature' })[1]!);
    expect(onUnfeature).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'dice-late', source: 'dice' })
    );
  });
});
