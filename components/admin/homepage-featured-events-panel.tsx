'use client';

import Image from 'next/image';
import { Calendar, Loader2, Star } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { getDiceEventPosterUrl, type DiceEvent } from '@/lib/dice';
import { isOptimizableImageSrc } from '@/lib/images/optimizable-image';
import { MAX_HOMEPAGE_FEATURED_EVENTS } from '@/lib/home/homepage-featured';
import { parseManualEventDate } from '@/lib/home/featured-event-cards';

export type FeaturedPanelItem = {
  /** DICE event id or manual event id. */
  id: string;
  source: 'dice' | 'manual';
  title: string;
  poster: string | null;
  start: Date | null;
  /** True when a featured DICE id is not in the loaded DICE events list. */
  isUnresolved: boolean;
};

type FeaturedManualEvent = {
  id: string;
  title: string;
  thumbnailUrl: string;
  date: string;
  isFeatured: boolean;
};

const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/** Featured DICE and manual events, soonest first (matching the homepage), undated last. */
export function buildFeaturedPanelItems(
  featuredDiceEventIds: string[],
  diceEvents: DiceEvent[],
  manualEvents: FeaturedManualEvent[]
): FeaturedPanelItem[] {
  const diceById = new Map(diceEvents.map((event) => [event.id, event]));

  const diceItems = featuredDiceEventIds.map((id): FeaturedPanelItem => {
    const event = diceById.get(id);
    return event
      ? {
          id,
          source: 'dice',
          title: event.name,
          poster: getDiceEventPosterUrl(event.images),
          start: parseDate(event.startDatetime),
          isUnresolved: false,
        }
      : {
          id,
          source: 'dice',
          title: 'DICE event not in the loaded list',
          poster: null,
          start: null,
          isUnresolved: true,
        };
  });

  const manualItems = manualEvents
    .filter((event) => event.isFeatured)
    .map(
      (event): FeaturedPanelItem => ({
        id: event.id,
        source: 'manual',
        title: event.title,
        poster: event.thumbnailUrl || null,
        start: parseManualEventDate(event.date),
        isUnresolved: false,
      })
    );

  return [...diceItems, ...manualItems].sort((a, b) => {
    if (!a.start && !b.start) return a.title.localeCompare(b.title);
    if (!a.start) return 1;
    if (!b.start) return -1;
    return a.start.getTime() - b.start.getTime();
  });
}

const formatStart = (start: Date | null): string =>
  start
    ? start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Date TBA';

interface HomepageFeaturedEventsPanelProps {
  items: FeaturedPanelItem[];
  isLoading?: boolean;
  /** Id of the item currently being unfeatured, if any. */
  pendingId?: string | null;
  onUnfeature: (item: FeaturedPanelItem) => void;
}

/** Admin summary of the events currently featured in the homepage IRL Picks section. */
export function HomepageFeaturedEventsPanel({
  items,
  isLoading = false,
  pendingId = null,
  onUnfeature,
}: HomepageFeaturedEventsPanelProps) {
  const emptySlots = Math.max(0, MAX_HOMEPAGE_FEATURED_EVENTS - items.length);

  return (
    <section
      aria-labelledby="homepage-featured-heading"
      className="mb-8 rounded-2xl border border-amber-200 bg-amber-50/60 p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="homepage-featured-heading"
          className="flex items-center gap-2 text-lg font-semibold text-gray-900"
        >
          <Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden />
          Featured on the homepage
        </h2>
        <p className="text-sm text-amber-800">
          {items.length}/{MAX_HOMEPAGE_FEATURED_EVENTS} slots used · shown
          soonest first
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Loading featured events...
        </div>
      ) : (
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {items.map((item, index) => (
            <li
              key={`${item.source}-${item.id}`}
              className="flex gap-3 rounded-xl border border-gray-200 bg-white p-3"
            >
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {item.poster ? (
                  <Image
                    src={item.poster}
                    unoptimized={!isOptimizableImageSrc(item.poster)}
                    alt={item.title}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Calendar className="h-6 w-6 text-gray-300" aria-hidden />
                  </div>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="mb-1 flex items-center gap-2 text-xs font-medium text-gray-500">
                  <span>#{index + 1}</span>
                  <span className="rounded-full border border-gray-200 px-2 py-0.5">
                    {item.source === 'dice' ? 'DICE' : 'Manual'}
                  </span>
                </div>
                <p
                  className="line-clamp-2 text-sm font-semibold text-gray-900"
                  title={item.isUnresolved ? item.id : item.title}
                >
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-gray-500">
                  {item.isUnresolved ? item.id : formatStart(item.start)}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-auto self-start"
                  disabled={pendingId !== null}
                  onClick={() => onUnfeature(item)}
                >
                  {pendingId === item.id ? 'Removing...' : 'Unfeature'}
                </Button>
              </div>
            </li>
          ))}
          {Array.from({ length: emptySlots }, (_, index) => (
            <li
              key={`empty-${index}`}
              className="flex min-h-[104px] items-center justify-center rounded-xl border border-dashed border-amber-300 p-3 text-sm text-amber-700"
            >
              Empty slot — feature an event below
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
