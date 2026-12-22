import { subscribeToNewsletter } from '@/lib/api';

describe('subscribeToNewsletter', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('rejects invalid email addresses before calling fetch', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(subscribeToNewsletter('not-an-email')).rejects.toThrow(
      'Please enter a valid email address.'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns success when the newsletter API accepts a new email', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { subscribed: true } }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await subscribeToNewsletter('  fan@irl.energy  ');

    expect(result).toEqual({
      status: 'success',
      message: 'Thanks for subscribing!',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/newsletter$/),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'fan@irl.energy' }),
      })
    );
  });

  it('returns already-subscribed when data.alreadySubscribed is true', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { alreadySubscribed: true },
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await subscribeToNewsletter('fan@irl.energy');

    expect(result).toEqual({
      status: 'already-subscribed',
      message: 'You are already subscribed!',
    });
  });

  it('throws the server error message when the request fails', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        success: false,
        error: 'Newsletter service unavailable',
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(subscribeToNewsletter('fan@irl.energy')).rejects.toThrow(
      'Newsletter service unavailable'
    );
  });
});
