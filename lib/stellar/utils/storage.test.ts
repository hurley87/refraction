// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';

import storage from '@/lib/stellar/utils/storage';

describe('stellar TypedStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns null for corrupted JSON instead of throwing (NEXTJS-2E)', () => {
    localStorage.setItem('walletId', '"wallet_connect');

    expect(storage.getItem('walletId')).toBeNull();
  });
});
