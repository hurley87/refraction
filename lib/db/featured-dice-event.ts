import {
  HOMEPAGE_FEATURED_CAP_ERROR,
  MAX_HOMEPAGE_FEATURED_EVENTS,
} from '@/lib/home/homepage-featured';
import {
  countHomepageFeaturedEvents,
  featureDiceEvent,
  HomepageFeaturedCapError,
  listFeaturedDiceIds,
  unfeatureDiceEvent,
} from './homepage-featured-events';

export {
  MAX_HOMEPAGE_FEATURED_EVENTS,
  HOMEPAGE_FEATURED_CAP_ERROR,
  HomepageFeaturedCapError,
  countHomepageFeaturedEvents,
};

/** Returns all featured DICE event ids, oldest featured first. */
export async function listFeaturedDiceEventIds(): Promise<string[]> {
  return listFeaturedDiceIds();
}

/** Add a DICE event to the homepage featured list (no-op if already featured). */
export async function addFeaturedDiceEvent(diceEventId: string): Promise<void> {
  await featureDiceEvent(diceEventId);
}

/** Remove one featured DICE event. */
export async function removeFeaturedDiceEvent(
  diceEventId: string
): Promise<void> {
  await unfeatureDiceEvent(diceEventId);
}
