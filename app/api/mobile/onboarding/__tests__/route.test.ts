import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '../route';

vi.mock('@/lib/api/privy', () => ({
  getPrivyUserFromRequest: vi.fn(),
}));

vi.mock('@/lib/privy/resolve-evm-wallet-address', () => ({
  resolvePrivyEvmWalletAddress: vi.fn(),
}));

vi.mock('@/lib/privy/resolve-player-for-privy-user', () => ({
  findExistingPlayerForPrivyUser: vi.fn(),
  resolvePlayerForPrivyUser: vi.fn(),
}));

vi.mock('@/lib/db/players', () => ({
  createOrUpdatePlayer: vi.fn(),
}));

vi.mock('@/lib/db/player-cards', () => ({
  getPlayerCard: vi.fn(),
  upsertPlayerCard: vi.fn(),
}));

vi.mock('@/lib/db/profiles', () => ({
  isUsernameTakenByOther: vi.fn().mockResolvedValue(false),
  isPostgresUniqueUsernameViolation: vi.fn(() => false),
}));

import { getPrivyUserFromRequest } from '@/lib/api/privy';
import { resolvePrivyEvmWalletAddress } from '@/lib/privy/resolve-evm-wallet-address';
import {
  findExistingPlayerForPrivyUser,
  resolvePlayerForPrivyUser,
} from '@/lib/privy/resolve-player-for-privy-user';
import { createOrUpdatePlayer } from '@/lib/db/players';
import { getPlayerCard, upsertPlayerCard } from '@/lib/db/player-cards';
import { isUsernameTakenByOther } from '@/lib/db/profiles';

const TEST_WALLET = '0x1234567890abcdef1234567890abcdef12345678';

function makePostRequest(body?: object, auth = true): NextRequest {
  return new NextRequest('http://localhost:3000/api/mobile/onboarding', {
    method: 'POST',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Authorization: 'Bearer test-token' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

function makeGetRequest(environment = 'sandbox', auth = true): NextRequest {
  return new NextRequest(
    `http://localhost:3000/api/mobile/onboarding?environment=${environment}`,
    {
      method: 'GET',
      headers: auth ? { Authorization: 'Bearer test-token' } : undefined,
    }
  );
}

describe('/api/mobile/onboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isUsernameTakenByOther).mockResolvedValue(false);
  });

  it('GET returns player and environment-scoped card', async () => {
    const player = { id: 42, wallet_address: TEST_WALLET, username: 'alice' };
    const card = {
      id: 1,
      player_id: 42,
      card_id: 'card_sbx_1',
      environment: 'sandbox' as const,
      chain_id: 'eip155:42431',
      asset: 'pathusd',
      onboarded_at: '2026-12-18T10:00:00.000Z',
      updated_at: '2026-12-18T10:00:00.000Z',
    };

    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce({
      id: 'did:privy:1',
    } as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(TEST_WALLET);
    vi.mocked(findExistingPlayerForPrivyUser).mockResolvedValueOnce(
      player as never
    );
    vi.mocked(getPlayerCard).mockResolvedValueOnce(card);

    const res = await GET(makeGetRequest('sandbox'));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(getPlayerCard).toHaveBeenCalledWith(42, 'sandbox');
    expect(json.data).toEqual({ player, card });
  });

  it('POST returns 401 when Privy token is missing or invalid', async () => {
    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce(null);

    const res = await POST(makePostRequest({ username: 'alice' }, false));
    expect(res.status).toBe(401);
  });

  it('POST returns 400 when Privy user has no embedded EVM wallet', async () => {
    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce({
      id: 'did:privy:1',
      email: { address: 'alice@example.com' },
      linkedAccounts: [],
    } as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(undefined);

    const res = await POST(makePostRequest({ username: 'alice' }));
    expect(res.status).toBe(400);
  });

  it('POST returns 409 when username is already taken by another player', async () => {
    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce({
      id: 'did:privy:1',
      email: { address: 'alice@example.com' },
      linkedAccounts: [],
    } as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(TEST_WALLET);
    vi.mocked(isUsernameTakenByOther).mockResolvedValueOnce(true);

    const res = await POST(makePostRequest({ username: 'TakenName' }));
    expect(res.status).toBe(409);
  });

  it('POST creates player and persists Privy email and normalized username', async () => {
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
    vi.mocked(resolvePlayerForPrivyUser).mockResolvedValueOnce({
      player: basePlayer as never,
      created: true,
    });
    vi.mocked(createOrUpdatePlayer).mockResolvedValueOnce(
      updatedPlayer as never
    );

    const res = await POST(makePostRequest({ username: '  Alice_IRL  ' }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.created).toBe(true);
    expect(json.data.player).toEqual(updatedPlayer);
    expect(json.data.card).toBeNull();
    expect(upsertPlayerCard).not.toHaveBeenCalled();
  });

  it('POST upserts environment-scoped player_cards row when card is provided', async () => {
    const privyUser = {
      id: 'did:privy:1',
      email: { address: 'alice@example.com' },
      linkedAccounts: [],
    };
    const existingPlayer = {
      id: 42,
      wallet_address: TEST_WALLET,
      email: 'alice@example.com',
      username: 'alice_irl',
      total_points: 0,
    };
    const savedCard = {
      id: 7,
      player_id: 42,
      card_id: 'card_abc123',
      environment: 'sandbox' as const,
      chain_id: 'eip155:42431',
      asset: 'pathusd',
      onboarded_at: '2026-12-18T10:00:00.000Z',
      updated_at: '2026-12-18T10:00:00.000Z',
    };

    vi.mocked(getPrivyUserFromRequest).mockResolvedValueOnce(privyUser as never);
    vi.mocked(resolvePrivyEvmWalletAddress).mockReturnValueOnce(TEST_WALLET);
    vi.mocked(resolvePlayerForPrivyUser).mockResolvedValueOnce({
      player: existingPlayer as never,
      created: false,
    });
    vi.mocked(upsertPlayerCard).mockResolvedValueOnce(savedCard);

    const res = await POST(
      makePostRequest({
        card: {
          cardId: 'card_abc123',
          environment: 'sandbox',
          chainId: 'eip155:42431',
          asset: 'pathusd',
        },
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(upsertPlayerCard).toHaveBeenCalledWith({
      playerId: 42,
      cardId: 'card_abc123',
      environment: 'sandbox',
      chainId: 'eip155:42431',
      asset: 'pathusd',
    });
    expect(json.data.card).toEqual(savedCard);
  });
});
