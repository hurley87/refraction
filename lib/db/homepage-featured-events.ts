import { supabase } from './client';
import { HOMEPAGE_FEATURED_CAP_ERROR } from '@/lib/home/homepage-featured';

/** Raised when featuring would exceed MAX_HOMEPAGE_FEATURED_EVENTS. */
export class HomepageFeaturedCapError extends Error {
  constructor(message = HOMEPAGE_FEATURED_CAP_ERROR) {
    super(message);
    this.name = 'HomepageFeaturedCapError';
  }
}

/** Message raised by the `homepage_featured_events_cap` trigger. */
const CAP_TRIGGER_MESSAGE = 'homepage_featured_cap_reached';

export interface FeaturedManualEventEmbed {
  id: string;
  title: string;
  thumbnail_url: string;
  date: string;
  end_date: string | null;
  city: string;
  rsvp_link: string;
}

export interface HomepageFeaturedRow {
  id: string;
  dice_event_id: string | null;
  manual_event_id: string | null;
  featured_at: string;
  /** Supabase may type a to-one embed as an array; at runtime it is an object or null. */
  manual_events: FeaturedManualEventEmbed | FeaturedManualEventEmbed[] | null;
}

const TABLE = 'homepage_featured_events';

/** Map the cap trigger's database error to HomepageFeaturedCapError; rethrow anything else. */
export function throwFeaturedWriteError(error: unknown): never {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  if (message.includes(CAP_TRIGGER_MESSAGE)) {
    throw new HomepageFeaturedCapError();
  }
  throw error;
}

/** Featured rows (oldest first) with manual event details joined in. */
export async function listHomepageFeaturedRows(): Promise<
  HomepageFeaturedRow[]
> {
  const { data, error } = await supabase
    .from(TABLE)
    .select(
      'id, dice_event_id, manual_event_id, featured_at, manual_events(id, title, thumbnail_url, date, end_date, city, rsvp_link)'
    )
    .order('featured_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as HomepageFeaturedRow[];
}

/** Featured DICE event ids, oldest featured first. */
export async function listFeaturedDiceIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('dice_event_id')
    .not('dice_event_id', 'is', null)
    .order('featured_at', { ascending: true });

  if (error) throw error;
  return (data as { dice_event_id: string }[]).map((row) => row.dice_event_id);
}

/** Total featured events across DICE and manual sources. */
export async function countHomepageFeaturedEvents(): Promise<number> {
  const { count, error } = await supabase
    .from(TABLE)
    .select('id', { count: 'exact', head: true });

  if (error) throw error;
  return count ?? 0;
}

async function isFeatured(
  column: 'dice_event_id' | 'manual_event_id',
  value: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('id')
    .eq(column, value)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function insertFeatured(
  column: 'dice_event_id' | 'manual_event_id',
  value: string
): Promise<void> {
  if (await isFeatured(column, value)) return;

  const { error } = await supabase.from(TABLE).insert({ [column]: value });
  if (error) throwFeaturedWriteError(error);
}

async function deleteFeatured(
  column: 'dice_event_id' | 'manual_event_id',
  value: string
): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq(column, value);
  if (error) throw error;
}

/** Feature a DICE event (no-op if already featured). Throws HomepageFeaturedCapError at the cap. */
export async function featureDiceEvent(diceEventId: string): Promise<void> {
  await insertFeatured('dice_event_id', diceEventId);
}

/** Unfeature a DICE event. */
export async function unfeatureDiceEvent(diceEventId: string): Promise<void> {
  await deleteFeatured('dice_event_id', diceEventId);
}

/** Feature or unfeature a manual event. Throws HomepageFeaturedCapError at the cap. */
export async function setManualEventFeatured(
  manualEventId: string,
  featured: boolean
): Promise<void> {
  if (featured) {
    await insertFeatured('manual_event_id', manualEventId);
    return;
  }
  await deleteFeatured('manual_event_id', manualEventId);
}
