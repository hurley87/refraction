import { NextRequest } from 'next/server';
import { z } from 'zod';
import type { User } from '@privy-io/server-auth';
import { getPrivyUserFromRequest } from '@/lib/api/privy';
import { apiError, apiSuccess, apiValidationError } from '@/lib/api/response';
import { createOrUpdatePlayer, getPlayerByWallet } from '@/lib/db/players';
import {
  isPostgresUniqueUsernameViolation,
  isUsernameTakenByOther,
} from '@/lib/db/profiles';
import { resolvePrivyEvmWalletAddress } from '@/lib/privy/resolve-evm-wallet-address';
import { resolvePlayerForPrivyUser } from '@/lib/privy/resolve-player-for-privy-user';

export const dynamic = 'force-dynamic';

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
 * POST /api/mobile/onboarding
 * Authenticates the caller via Privy Bearer token, resolves or creates their
 * Supabase `players` row (linked by EVM wallet or existing web account), and
 * persists their Privy email and chosen username.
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
  if (normalizedUsername) {
    const taken = await isUsernameTakenByOther(normalizedUsername, evmWallet);
    if (taken) {
      return apiError('Username is already taken', 409);
    }
  }

  try {
    const existingByWallet = await getPlayerByWallet(evmWallet);
    const created = !existingByWallet;

    let player = await resolvePlayerForPrivyUser(evmWallet, privyUser);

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

    return apiSuccess({ player, created });
  } catch (error) {
    console.error('Mobile onboarding API error:', error);
    return apiError('Failed to complete mobile onboarding', 500);
  }
}
