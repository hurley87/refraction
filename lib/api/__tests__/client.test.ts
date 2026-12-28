import { afterEach, describe, expect, it, vi } from 'vitest';

import { apiClient, ApiError } from '@/lib/api/client';

describe('apiClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('wraps fetch transport failures as ApiError status 0', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch (h4n.app)'))
    );

    await expect(apiClient('/api/tiers')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Network request failed',
    } satisfies Partial<ApiError>);
  });

  it('wraps Node.js fetch failed transport errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    );

    await expect(apiClient('/api/tiers')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Network request failed',
    } satisfies Partial<ApiError>);
  });

  it('rethrows non-network fetch failures unchanged', async () => {
    const syntaxError = new SyntaxError('Unexpected token');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(syntaxError));

    await expect(apiClient('/api/tiers')).rejects.toBe(syntaxError);
  });

  it('wraps empty JSON bodies as ApiError instead of SyntaxError (NEXTJS-2E)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('', {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    await expect(apiClient('/api/tiers')).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      message: 'Empty response body',
    } satisfies Partial<ApiError>);
  });

  it('wraps invalid JSON bodies as ApiError (NEXTJS-2E)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('{', {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    await expect(apiClient('/api/tiers')).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      message: 'Invalid JSON response',
    } satisfies Partial<ApiError>);
  });
});
