import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CHUNK_RELOAD_SESSION_KEY,
  isChunkLoadError,
  isNextStaticChunkUrl,
  markChunkReloadAttempted,
  registerChunkLoadRecovery,
  shouldAttemptChunkReload,
} from '@/lib/monitoring/chunk-load-recovery';

describe('isChunkLoadError', () => {
  it('detects webpack ChunkLoadError by name', () => {
    const error = new Error('Loading chunk 4069 failed.');
    error.name = 'ChunkLoadError';
    expect(isChunkLoadError(error)).toBe(true);
  });

  it('detects "Loading chunk N failed" messages', () => {
    expect(isChunkLoadError(new Error('Loading chunk 4069 failed.'))).toBe(
      true
    );
    expect(isChunkLoadError('Error: Loading chunk app-page failed.')).toBe(
      true
    );
  });

  it('detects dynamic import failure messages', () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module')
      )
    ).toBe(true);
    expect(
      isChunkLoadError(new Error('Importing a module script failed.'))
    ).toBe(true);
  });

  it('ignores unrelated errors', () => {
    expect(isChunkLoadError(new Error('TypeError: fetch failed'))).toBe(false);
    expect(isChunkLoadError(new Error('Unauthorized'))).toBe(false);
  });

  it('detects SyntaxError on Next static chunk URLs (JAVASCRIPT-NEXTJS-2F)', () => {
    const error = new SyntaxError('Invalid or unexpected token');
    const chunkUrl =
      'https://www.irl.energy/_next/static/chunks/app/dashboard/page-abc123.js';

    expect(isNextStaticChunkUrl(chunkUrl)).toBe(true);
    expect(isChunkLoadError(error, chunkUrl)).toBe(true);
  });

  it('ignores SyntaxError without a chunk script URL', () => {
    const error = new SyntaxError('Invalid or unexpected token');
    expect(isChunkLoadError(error, 'https://www.irl.energy/events')).toBe(
      false
    );
    expect(isChunkLoadError(error)).toBe(false);
  });
});

describe('shouldAttemptChunkReload', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('allows reload when no prior attempt is recorded', () => {
    expect(shouldAttemptChunkReload(20_000)).toBe(true);
  });

  it('blocks reload within the cooldown window', () => {
    markChunkReloadAttempted(10_000);
    expect(shouldAttemptChunkReload(15_000)).toBe(false);
  });

  it('allows reload after the cooldown window', () => {
    markChunkReloadAttempted(10_000);
    expect(shouldAttemptChunkReload(25_000)).toBe(true);
  });
});

describe('registerChunkLoadRecovery', () => {
  const reload = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    reload.mockReset();
    vi.stubGlobal('location', { ...window.location, reload });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reloads once on chunk load unhandled rejections', () => {
    registerChunkLoadRecovery();

    const event = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.defineProperty(event, 'reason', {
      value: new Error('Loading chunk 4069 failed.'),
    });
    Object.defineProperty(event, 'preventDefault', {
      value: vi.fn(),
    });

    window.dispatchEvent(event);

    expect(reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(CHUNK_RELOAD_SESSION_KEY)).not.toBeNull();
  });

  it('reloads once on chunk SyntaxError script errors', () => {
    registerChunkLoadRecovery();

    const error = new SyntaxError('Invalid or unexpected token');
    const event = new ErrorEvent('error', {
      error,
      message: error.message,
      filename: 'https://www.irl.energy/_next/static/chunks/webpack-abc123.js',
    });
    Object.defineProperty(event, 'preventDefault', {
      value: vi.fn(),
    });

    window.dispatchEvent(event);

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload twice within the cooldown window', () => {
    registerChunkLoadRecovery();

    const dispatchChunkFailure = () => {
      const event = new Event('unhandledrejection') as PromiseRejectionEvent;
      Object.defineProperty(event, 'reason', {
        value: new Error('Loading chunk 4069 failed.'),
      });
      Object.defineProperty(event, 'preventDefault', {
        value: vi.fn(),
      });
      window.dispatchEvent(event);
    };

    dispatchChunkFailure();
    dispatchChunkFailure();

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
