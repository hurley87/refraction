import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../route';

vi.mock('@/lib/api/privy', () => ({
  getPrivyUserFromRequest: vi.fn(),
}));

vi.mock('@/lib/privy/resolve-evm-wallet-address', () => ({
  resolvePrivyEvmWalletAddress: vi.fn(),
}));

vi.mock('@/lib/privy/resolve-player-for-privy-user', () => ({
  resolvePlayerForPrivyUser: vi.fn(),
}));

vi.mock('@/lib/db/players', () => ({
  getPlayerByWallet: vi.fn(),
  createOrUpdatePlayer: vi.fn(),
}));

vi.mock('@/lib/db/profiles', () => ({
  isUsernameTakenByOther: vi.fn().mockResolvedValue(false),
  isPostgresUniqueUsernameViolation: vi.fn(() => false),
}));

import { getPrivyUserFromRequest } from '@/lib/api/privy';
import { resolvePrivyEvmWalletAddress } from '@/lib/privy/resolve-evm-wallet-address';
import { resolvePlayerForPrivyUser } from '@/lib/privy/resolve-player-for-privy-user';
import { createOrUpdatePlayer, getPlayerByWallet } from '@/lib/db/players';
import { isUsernameTakenByOther } from '@/lib/db/profiles';

const TEST_WALLET = '0x1234567890abcdef1234567890abcdef12345678';

function makeRequest(body?: object, auth = true): NextRequest {
  return new NextRequest('http://localhost:3000/api/mobile/onboarding', {
    method: 'POST',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Authorization: 'Bearer test-token' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('POST /api/mobile/onboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isUsernameTakenByOther).mockResolvedValue(false);
  });

  it('returns 401 when Privy token is missing or invalid', async () => {
    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce(null);

    const res = await POST(makeRequest({ username: 'alice' }, false));
    expect(res.status).toBe(401);
  });

  it('returns 400 when Privy user has no embedded EVM wallet', async () => {
    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce({
      id: 'did:privy:1',
      email: { address: 'alice@example.com' },
      linkedAccounts: [],
    } as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(undefined);

    const res = await POST(makeRequest({ username: 'alice' }));
    expect(res.status).toBe(400);
  });

  it('returns 409 when username is already taken by another player', async () => {
    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce({
      id: 'did:privy:1',
      email: { address: 'alice@example.com' },
      linkedAccounts: [],
    } as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(TEST_WALLET);
    vi.mocked(isUsernameTakenByOther).mockResolvedValueOnce(true);

    const res = await POST(makeRequest({ username: 'TakenName' }));
    expect(res.status).toBe(409);
  });

  it('creates player and persists Privy email and normalized username', async () => {
    const privyUser = {
      id: 'did:privy:1',
      email: { address: 'Alice@Example.com' },
      linkedAccounts: [],
    };
    const basePlayer = {
      id: 42,
      wallet_address: TEST_WALLET,
      email: undefined,
      username: undefined,
      total_points: 0,
    };
    const updatedPlayer = {
      ...basePlayer,
      email: 'alice@example.com',
      username: 'alice_irl',
    };

    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce(privyUser as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(TEST_WALLET);
    vi.mocked(getPlayerByWallet).mockResolvedValueOnce(null);
    vi.mocked(resolvePlayerForPrivyUser).mockResolvedValueOnce(
      basePlayer as never
    );
    vi.mocked(createOrUpdatePlayer).mockResolvedValueOnce(
      updatedPlayer as never
    );

    const res = await POST(makeRequest({ username: '  Alice_IRL  ' }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.created).toBe(true);
    expect(json.data.player).toEqual(updatedPlayer);
    expect(createOrUpdatePlayer).toHaveBeenCalledWith(
      expect.objectContaining({
        wallet_address: TEST_WALLET,
        email: 'alice@example.com',
        username: 'alice_irl',
      }),
      basePlayer
    );
  });
});
