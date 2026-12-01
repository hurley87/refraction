import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockMaybeSingle = vi.fn();
const mockSelectEq = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockSelect = vi.fn(() => ({ eq: mockSelectEq }));
const mockInsert = vi.fn();
const mockDeleteEq = vi.fn();
const mockDelete = vi.fn(() => ({ eq: mockDeleteEq }));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  insert: mockInsert,
  delete: mockDelete,
}));

vi.mock('@/lib/db/client', () => ({
  supabase: { from: (table: string) => mockFrom(table) },
}));

import {
  HomepageFeaturedCapError,
  featureDiceEvent,
  setManualEventFeatured,
  throwFeaturedWriteError,
} from '../homepage-featured-events';

describe('homepage featured events data layer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockInsert.mockResolvedValue({ error: null });
    mockDeleteEq.mockResolvedValue({ error: null });
  });

  it('features a manual event by inserting a row', async () => {
    await setManualEventFeatured('manual-1', true);

    expect(mockFrom).toHaveBeenCalledWith('homepage_featured_events');
    expect(mockSelectEq).toHaveBeenCalledWith('manual_event_id', 'manual-1');
    expect(mockInsert).toHaveBeenCalledWith({ manual_event_id: 'manual-1' });
  });

  it('does not insert again when the event is already featured', async () => {
    mockMaybeSingle.mockResolvedValue({ data: { id: 'row-1' }, error: null });

    await setManualEventFeatured('manual-1', true);

    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('unfeatures a manual event by deleting its row', async () => {
    await setManualEventFeatured('manual-1', false);

    expect(mockDeleteEq).toHaveBeenCalledWith('manual_event_id', 'manual-1');
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('maps the cap trigger error to HomepageFeaturedCapError', async () => {
    mockInsert.mockResolvedValue({
      error: { code: 'P0001', message: 'homepage_featured_cap_reached' },
    });

    await expect(featureDiceEvent('dice-1')).rejects.toBeInstanceOf(
      HomepageFeaturedCapError
    );
    expect(mockInsert).toHaveBeenCalledWith({ dice_event_id: 'dice-1' });
  });

  it('rethrows other write errors unchanged', () => {
    const error = { code: '23505', message: 'duplicate key value' };

    expect(() => throwFeaturedWriteError(error)).toThrow();
    try {
      throwFeaturedWriteError(error);
    } catch (thrown) {
      expect(thrown).toBe(error);
    }
  });
});
