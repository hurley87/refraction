import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';

import { fetchEvent } from '@/lib/dice/client';
import type { DiceEvent } from '@/lib/dice/schemas';
import { listHomepageFeaturedRows } from '@/lib/db/homepage-featured-events';
import {
  sortFeaturedCards,
  toDiceFeaturedCard,
  toManualFeaturedCard,
  type HomepageFeaturedEventCard,
} from './featured-event-cards';

/** Cache tag for the homepage featured events; revalidate it after any featured change. */
export const HOMEPAGE_FEATURED_EVENTS_TAG = 'homepage-featured-events';

const isPubliclyVisible = (event: DiceEvent): boolean =>
  event.hidden !== true &&
  event.state !== 'DRAFT' &&
  event.state !== 'CANCELLED';

/**
 * Load the featured events (DICE + manual) as ready-to-render cards, soonest first.
 * DICE events are fetched individually by id; failed, hidden, draft and cancelled ones are skipped.
 */
export async function resolveHomepageFeaturedEvents(): Promise<
  HomepageFeaturedEventCard[]
> {
  const rows = await listHomepageFeaturedRows();

  const manualCards = rows.flatMap((row) => {
    const embed = Array.isArray(row.manual_events)
      ? row.manual_events[0]
      : row.manual_events;
    return embed ? [toManualFeaturedCard(embed)] : [];
  });

  const diceIds = rows.flatMap((row) =>
    row.dice_event_id ? [row.dice_event_id] : []
  );
  const diceResults = await Promise.allSettled(diceIds.map(fetchEvent));
  const diceCards = diceResults.flatMap((result, index) => {
    if (result.status === 'rejected') {
      console.error(
        `Failed to load featured DICE event ${diceIds[index]}:`,
        result.reason
      );
      return [];
    }
    return isPubliclyVisible(result.value)
      ? [toDiceFeaturedCard(result.value)]
      : [];
  });

  return sortFeaturedCards([...diceCards, ...manualCards]);
}

/** Cached for 5 minutes; admin feature/unfeature and manual event edits revalidate the tag. */
export const getHomepageFeaturedEvents = unstable_cache(
  resolveHomepageFeaturedEvents,
  ['homepage-featured-events'],
  { revalidate: 300, tags: [HOMEPAGE_FEATURED_EVENTS_TAG] }
);

/** Call from route handlers after featuring, unfeaturing, or editing a featured event. */
export function revalidateHomepageFeaturedEvents(): void {
  revalidateTag(HOMEPAGE_FEATURED_EVENTS_TAG);
  revalidatePath('/');
}
