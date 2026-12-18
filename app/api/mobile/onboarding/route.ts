import { NextRequest } from 'next/server';
import { z } from 'zod';
import type { User } from '@privy-io/server-auth';
import { getPrivyUserFromRequest } from '@/lib/api/privy';
import { apiError, apiSuccess, apiValidationError } from '@/lib/api/response';
import { createOrUpdatePlayer } from '@/lib/db/players';
import { getPlayerCard, upsertPlayerCard } from '@/lib/db/player-cards';
import {
  isPostgresUniqueUsernameViolation,
  isUsernameTakenByOther,
} from '@/lib/db/profiles';
import { resolvePrivyEvmWalletAddress } from '@/lib/privy/resolve-evm-wallet-address';
import {
  findExistingPlayerForPrivyUser,
  resolvePlayerForPrivyUser,
} from '@/lib/privy/resolve-player-for-privy-user';
import type { PlayerCard, PlayerCardEnvironment } from '@/lib/types';

export const dynamic = 'force-dynamic';

const cardEnvironmentSchema = z.enum(['sandbox', 'production']);

const mobileOnboardingBodySchema = z.object({
  username: z
    .string()
    .trim()
    .transform((value) => value.toLowerCase())
    .refine(
      (value) => value.length >= 3 && value.length <= 30,
      'Username must be 3–30 characters'
    )
    .refine(
      (value) => /^[a-z0-9._-]+$/.test(value),
      'Username can only contain letters, numbers, dots, underscores, and hyphens'
    )
    .optional(),
  card: z
    .object({
      cardId: z.string().trim().min(1).max(128),
      environment: cardEnvironmentSchema,
      chainId: z.string().trim().min(1).max(64),
      asset: z.string().trim().min(1).max(32),
    })
    .optional(),
});

function extractPrivyEmail(user: User): string | undefined {
  const direct = user.email?.address?.trim().toLowerCase();
  if (direct) return direct;

  for (const account of user.linkedAccounts ?? []) {
    if (!account || typeof account !== 'object') continue;
    if ('type' in account && account.type === 'email' && 'address' in account) {
      const addr = (account as { address?: unknown }).address;
      if (typeof addr === 'string' && addr.trim()) {
        return addr.trim().toLowerCase();
      }
    }
    if ('email' in account) {
      const raw = (account as { email?: unknown }).email;
      if (typeof raw === 'string' && raw.trim()) {
        return raw.trim().toLowerCase();
      }
    }
  }

  return undefined;
}

/**
 * GET /api/mobile/onboarding?environment=sandbox|production
 * Returns the authenticated player and their environment-scoped `player_cards` row.
 */
export async function GET(request: NextRequest) {
  const privyUser = await getPrivyUserFromRequest(request);
  if (!privyUser) {
    return apiError('Unauthorized', 401);
  }

  const rawEnv = request.nextUrl.searchParams.get('environment') ?? 'sandbox';
  const parsedEnv = cardEnvironmentSchema.safeParse(rawEnv);
  if (!parsedEnv.success) {
    return apiError('Invalid environment', 400);
  }

  const evmWallet = resolvePrivyEvmWalletAddress(privyUser as never);

  try {
    const player = await findExistingPlayerForPrivyUser(
      evmWallet ?? null,
      privyUser
    );
    if (!player?.id) {
      return apiSuccess({ player: null, card: null });
    }

    const card = await getPlayerCard(
      player.id,
      parsedEnv.data as PlayerCardEnvironment
    );
    return apiSuccess({ player, card });
  } catch (error) {
    console.error('Mobile onboarding GET error:', error);
    return apiError('Failed to load mobile onboarding status', 500);
  }
}

/**
 * POST /api/mobile/onboarding
 * Authenticates the caller via Privy Bearer token, resolves or creates their
 * Supabase `players` row, persists their Privy email and chosen username, and
 * upserts their environment-scoped `player_cards` row when `card` is provided.
 */
export async function POST(request: NextRequest) {
  const privyUser = await getPrivyUserFromRequest(request);
  if (!privyUser) {
    return apiError('Unauthorized', 401);
  }

  let rawBody: unknown = {};
  const text = await request.text();
  if (text.trim().length > 0) {
    try {
      rawBody = JSON.parse(text);
    } catch {
      return apiError('Invalid JSON body', 400);
    }
  }

  const parsed = mobileOnboardingBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const evmWallet = resolvePrivyEvmWalletAddress(privyUser as never);
  if (!evmWallet) {
    return apiError('Embedded EVM wallet is required before onboarding', 400);
  }

  const normalizedUsername = parsed.data.username;
  const cardInput = parsed.data.card;
  if (normalizedUsername) {
    const taken = await isUsernameTakenByOther(normalizedUsername, evmWallet);
    if (taken) {
      return apiError('Username is already taken', 409);
    }
  }

  try {
    const resolved = await resolvePlayerForPrivyUser(evmWallet, privyUser);
    let player = resolved.player;
    const created = resolved.created;

    const privyEmail = extractPrivyEmail(privyUser);
    const needsEmailUpdate = Boolean(privyEmail && !player.email?.trim());
    const needsUsernameUpdate = Boolean(
      normalizedUsername && player.username !== normalizedUsername
    );

    if (needsEmailUpdate || needsUsernameUpdate) {
      try {
        player = await createOrUpdatePlayer(
          {
            wallet_address: player.wallet_address ?? evmWallet,
            email: player.email || privyEmail,
            username: normalizedUsername ?? player.username,
            total_points: player.total_points ?? 0,
          },
          player
        );
      } catch (err: unknown) {
        if (isPostgresUniqueUsernameViolation(err)) {
          return apiError('Username is already taken', 409);
        }
        throw err;
      }
    }

    let card: PlayerCard | null = null;
    if (cardInput && player.id != null) {
      card = await upsertPlayerCard({
        playerId: player.id,
        cardId: cardInput.cardId,
        environment: cardInput.environment,
        chainId: cardInput.chainId,
        asset: cardInput.asset,
      });
    }

    return apiSuccess({ player, card, created });
  } catch (error) {
    console.error('Mobile onboarding API error:', error);
    return apiError('Failed to complete mobile onboarding', 500);
  }
}
