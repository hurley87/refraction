import { supabase } from './client';
import type { Player } from '../types';
import { tryNormalizeEvmAddress } from '../utils/wallets';

type PlayerLookupField =
  | 'wallet_address'
  | 'solana_wallet_address'
  | 'stellar_wallet_address'
  | 'aptos_wallet_address'
  | 'email';

function isUniqueViolation(error: unknown): boolean {
  return postgresCode(error) === '23505';
}

function postgresCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return undefined;
  }
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

async function getPlayerAfterWalletUniqueViolation(
  error: unknown,
  wallet: string
): Promise<Player | null> {
  if (!isUniqueViolation(error)) return null;
  return getPlayerByWallet(wallet);
}

// Select only the columns we need for Player type
const PLAYER_COLUMNS = `
  id,
  wallet_address,
  solana_wallet_address,
  stellar_wallet_address,
  stellar_wallet_id,
  aptos_wallet_address,
  aptos_wallet_id,
  email,
  username,
  total_points,
  created_at,
  updated_at
`;

/**
 * Generic helper to get player by any lookup field
 * @param field - The field to search by
 * @param value - The value to search for
 * @returns Player data or null if not found
 */
async function getPlayerByField(
  field: PlayerLookupField,
  value: string
): Promise<Player | null> {
  const { data, error } = await supabase
    .from('players')
    .select(PLAYER_COLUMNS)
    .eq(field, value)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Create or update a player by wallet address.
 * If player exists, updates email and username if provided.
 */
export const createOrUpdatePlayer = async (
  player: Omit<Player, 'id' | 'created_at' | 'updated_at'>,
  existingPlayerHint?: Player | null
) => {
  const normalizedWallet =
    tryNormalizeEvmAddress(player.wallet_address) ??
    player.wallet_address.trim();
  const existingPlayer =
    existingPlayerHint ?? (await getPlayerByWallet(normalizedWallet));

  if (existingPlayer) {
    const { data, error } = await supabase
      .from('players')
      .update({
        email: player.email || existingPlayer.email,
        username: player.username || existingPlayer.username,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingPlayer.id)
      .select(PLAYER_COLUMNS)
      .single();

    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('players')
    .insert({
      ...player,
      wallet_address: normalizedWallet,
    })
    .select(PLAYER_COLUMNS)
    .single();

  if (!error) return data;

  const walletOwner = await getPlayerAfterWalletUniqueViolation(
    error,
    normalizedWallet
  );
  if (walletOwner) {
    const needsEmailBackfill =
      !walletOwner.email?.trim() && Boolean(player.email?.trim());
    const needsUsernameBackfill =
      !walletOwner.username?.trim() && Boolean(player.username?.trim());
    if (needsEmailBackfill || needsUsernameBackfill) {
      const { data: updated, error: updateError } = await supabase
        .from('players')
        .update({
          email: player.email || walletOwner.email,
          username: player.username || walletOwner.username,
          updated_at: new Date().toISOString(),
        })
        .eq('id', walletOwner.id)
        .select(PLAYER_COLUMNS)
        .single();
      if (!updateError && updated) return updated;
    }
    return walletOwner;
  }
  throw error;
};

/**
 * Assigns an authenticated EVM wallet to a player. If another request wins
 * the unique-key race, returns the player that now owns that wallet.
 */
export async function assignEvmWalletToPlayer(
  playerId: number,
  walletAddress: string
): Promise<Player> {
  const wallet =
    tryNormalizeEvmAddress(walletAddress.trim()) ?? walletAddress.trim();
  const { data, error } = await supabase
    .from('players')
    .update({
      wallet_address: wallet,
      updated_at: new Date().toISOString(),
    })
    .eq('id', playerId)
    .select(PLAYER_COLUMNS)
    .single();

  if (!error) return data;

  const walletOwner = await getPlayerAfterWalletUniqueViolation(error, wallet);
  if (walletOwner) return walletOwner;
  throw error;
}

/**
 * Get player by EVM wallet address
 */
export const getPlayerByWallet = async (walletAddress: string) => {
  const t = walletAddress.trim();
  if (!t) return null;

  const candidates: string[] = [];
  const evm = tryNormalizeEvmAddress(t);
  if (evm) {
    const lower = evm.toLowerCase();
    if (!candidates.includes(evm)) candidates.push(evm);
    if (lower !== evm && !candidates.includes(lower)) candidates.push(lower);
    if (t !== evm && t !== lower && !candidates.includes(t)) candidates.push(t);
  } else {
    candidates.push(t);
  }

  for (const addr of candidates) {
    const player = await getPlayerByField('wallet_address', addr);
    if (player) return player;
  }
  return null;
};

/**
 * Primary EVM `wallet_address` for a player, when set (trimmed non-empty).
 * Used by activation settlement to ensure venue payouts never target the attendee wallet.
 */
export async function getPlayerEvmWalletAddressById(
  playerId: number
): Promise<string | null> {
  const { data, error } = await supabase
    .from('players')
    .select('wallet_address')
    .eq('id', playerId)
    .maybeSingle();

  if (error) {
    console.error('getPlayerEvmWalletAddressById:', error);
    throw new Error(error.message || 'Failed to load player wallet');
  }
  const w = data?.wallet_address;
  if (typeof w !== 'string') return null;
  const t = w.trim();
  return t.length > 0 ? t : null;
}

/**
 * Resolve `players.id` for a wallet string. Tries EIP-55 form and the raw
 * trimmed value so lookups work whether the row stores checksummed or
 * all-lowercase EVM addresses.
 */
export async function getPlayerIdByWalletAddress(
  walletAddress: string
): Promise<number | null> {
  const t = walletAddress.trim();
  if (!t) return null;

  const candidates: string[] = [];
  const evm = tryNormalizeEvmAddress(t);
  if (evm) {
    const lower = evm.toLowerCase();
    candidates.push(evm);
    if (lower !== evm) candidates.push(lower);
    if (t !== evm && t !== lower) candidates.push(t);
  } else {
    candidates.push(t);
  }

  for (const addr of candidates) {
    const { data, error } = await supabase
      .from('players')
      .select('id')
      .eq('wallet_address', addr)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') throw error;
    if (data?.id != null) return data.id;
  }

  return null;
}

/**
 * Get player by Solana wallet address
 */
export const getPlayerBySolanaWallet = async (solanaWalletAddress: string) => {
  return getPlayerByField('solana_wallet_address', solanaWalletAddress);
};

/**
 * Get player by Stellar wallet address
 */
export const getPlayerByStellarWallet = async (
  stellarWalletAddress: string
) => {
  return getPlayerByField(
    'stellar_wallet_address',
    stellarWalletAddress.trim()
  );
};

export async function getPlayersByEvmWalletCaseInsensitive(
  walletAddress: string
): Promise<Player[]> {
  // Note: once duplicate lowercased wallet groups are merged, a partial unique
  // index on `lower(trim(wallet_address))` would prevent parallel EVM rows.
  const t = walletAddress.trim();
  if (!t) return [];
  const evm = tryNormalizeEvmAddress(t);
  if (!evm) return [];

  const { data, error } = await supabase
    .from('players')
    .select(PLAYER_COLUMNS)
    .ilike('wallet_address', evm)
    .order('id', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function updatePlayerStellarWalletMetadata(
  playerId: number,
  input: {
    stellarWalletAddress?: string;
    stellarWalletId?: string;
  }
): Promise<Player> {
  type Patch = {
    updated_at: string;
    stellar_wallet_address?: string;
    stellar_wallet_id?: string;
  };
  const updates: Patch = {
    updated_at: new Date().toISOString(),
  };
  const stellarWalletAddress = input.stellarWalletAddress?.trim();
  const stellarWalletId = input.stellarWalletId?.trim();
  if (stellarWalletAddress) {
    updates.stellar_wallet_address = stellarWalletAddress;
  }
  if (stellarWalletId) {
    updates.stellar_wallet_id = stellarWalletId;
  }

  const { data, error } = await supabase
    .from('players')
    .update(updates)
    .eq('id', playerId)
    .select(PLAYER_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get player by Aptos wallet address
 */
export const getPlayerByAptosWallet = async (aptosWalletAddress: string) => {
  return getPlayerByField('aptos_wallet_address', aptosWalletAddress);
};

/**
 * Get player by email address
 */
export const getPlayerByEmail = async (email: string) => {
  return getPlayerByField('email', email);
};

/**
 * Get multiple players by email addresses in a single query.
 * Returns only players that match — callers should diff against
 * the input list to find unmatched emails.
 */
export const getPlayersByEmails = async (
  emails: string[]
): Promise<Player[]> => {
  if (emails.length === 0) return [];
  const { data, error } = await supabase
    .from('players')
    .select(PLAYER_COLUMNS)
    .in('email', emails);
  if (error) throw error;
  return data ?? [];
};

/**
 * Generic helper to create or update a player for alternative chain checkins.
 * Links by email if the player already exists (from other chain checkins).
 */
async function createOrUpdatePlayerForChain(
  walletField:
    | 'solana_wallet_address'
    | 'stellar_wallet_address'
    | 'aptos_wallet_address',
  walletAddress: string,
  email?: string,
  additionalFields?: Record<string, string>
) {
  // First, try to find an existing player by chain wallet
  const existingByChain = await getPlayerByField(walletField, walletAddress);
  if (existingByChain) {
    // Update email/additional fields if provided and not already set
    const updates: Record<string, string> = {};
    if (email && !existingByChain.email) updates.email = email;
    if (additionalFields) {
      Object.entries(additionalFields).forEach(([key, value]) => {
        if (!(existingByChain as any)[key]) {
          updates[key] = value;
        }
      });
    }

    if (Object.keys(updates).length > 0) {
      const { data, error } = await supabase
        .from('players')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingByChain.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return existingByChain;
  }

  // If email provided, try to find existing player by email (link accounts)
  if (email) {
    const existingByEmail = await getPlayerByEmail(email);
    if (existingByEmail) {
      // Link chain wallet to existing player
      const updateData: Record<string, string> = {
        [walletField]: walletAddress,
        updated_at: new Date().toISOString(),
      };
      if (additionalFields) {
        Object.assign(updateData, additionalFields);
      }

      const { data, error } = await supabase
        .from('players')
        .update(updateData)
        .eq('id', existingByEmail.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  }

  // Create new player with chain wallet only
  // Note: wallet_address may have EVM format constraint, so leave it null for chain-only players
  const insertData: Record<string, string | number | undefined> = {
    [walletField]: walletAddress,
    email: email || undefined,
    total_points: 0,
  };
  if (additionalFields) {
    Object.assign(insertData, additionalFields);
  }

  const { data, error } = await supabase
    .from('players')
    .insert(insertData)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Create or update a player for Solana checkins.
 * Links by email if the player already exists (from EVM checkins).
 */
export const createOrUpdatePlayerForSolana = async (
  solanaWalletAddress: string,
  email?: string
) => {
  return createOrUpdatePlayerForChain(
    'solana_wallet_address',
    solanaWalletAddress,
    email
  );
};

/**
 * Create or update a player for Stellar checkins.
 * Links by email if the player already exists (from EVM or Solana checkins).
 */
export const createOrUpdatePlayerForStellar = async (
  stellarWalletAddress: string,
  email?: string,
  stellarWalletId?: string
) => {
  const additionalFields = stellarWalletId
    ? { stellar_wallet_id: stellarWalletId }
    : undefined;
  return createOrUpdatePlayerForChain(
    'stellar_wallet_address',
    stellarWalletAddress,
    email,
    additionalFields
  );
};

/**
 * Create or update a player for Aptos checkins.
 * Links by email if the player already exists (from EVM, Solana, or Stellar checkins).
 */
export const createOrUpdatePlayerForAptos = async (
  aptosWalletAddress: string,
  email?: string,
  aptosWalletId?: string
) => {
  const additionalFields = aptosWalletId
    ? { aptos_wallet_id: aptosWalletId }
    : undefined;
  return createOrUpdatePlayerForChain(
    'aptos_wallet_address',
    aptosWalletAddress,
    email,
    additionalFields
  );
};

export class AdminPlayerConflictError extends Error {
  readonly field: 'email' | 'username' | 'wallet_address';

  constructor(field: 'email' | 'username' | 'wallet_address', message: string) {
    super(message);
    this.name = 'AdminPlayerConflictError';
    this.field = field;
  }
}

/** Thrown when Postgres still requires a non-null EVM wallet on `players`. */
export class AdminPlayerWalletRequiredError extends Error {
  constructor() {
    super(
      'The database still requires a wallet address. Apply database/allow-null-player-wallet.sql, or provide an EVM wallet.'
    );
    this.name = 'AdminPlayerWalletRequiredError';
  }
}

async function playerExistsByEmail(email: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('players')
    .select('id')
    .ilike('email', email)
    .limit(1)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') throw error;
  return data?.id != null;
}

async function playerExistsByUsername(username: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('players')
    .select('id')
    .eq('username', username)
    .limit(1)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') throw error;
  return data?.id != null;
}

export type CreateAdminPlayerInput = {
  email: string;
  username: string;
  walletAddress?: string;
  totalPoints: number;
  name?: string;
  bio?: string;
  website?: string;
  profilePictureUrl?: string;
  twitterHandle?: string;
  instagramHandle?: string;
  telegramHandle?: string;
  farcasterHandle?: string;
  townsHandle?: string;
  /** Resolved geo location; legacy `city` / `country` text is kept in sync. */
  location?: {
    countryId: string;
    geoCityId: string;
    cityName: string;
    countryName: string;
  };
};

/**
 * Insert a player from the admin UI. Does not upsert existing accounts.
 */
export async function createAdminPlayer(
  input: CreateAdminPlayerInput
): Promise<Player> {
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();
  const wallet = input.walletAddress
    ? (tryNormalizeEvmAddress(input.walletAddress) ??
      input.walletAddress.trim())
    : undefined;

  if (await playerExistsByEmail(email)) {
    throw new AdminPlayerConflictError(
      'email',
      'A player with this email already exists'
    );
  }

  if (await playerExistsByUsername(username)) {
    throw new AdminPlayerConflictError(
      'username',
      'That username is already taken'
    );
  }

  if (wallet) {
    const existingWallet = await getPlayerByWallet(wallet);
    if (existingWallet) {
      throw new AdminPlayerConflictError(
        'wallet_address',
        'A player with this wallet already exists'
      );
    }
  }

  const insertRow: Record<string, string | number | null> = {
    email,
    username,
    total_points: input.totalPoints,
    wallet_address: wallet ?? null,
  };

  const optionalColumns: Array<[string, string | undefined]> = [
    ['name', input.name],
    ['bio', input.bio],
    ['website', input.website],
    ['profile_picture_url', input.profilePictureUrl],
    ['twitter_handle', input.twitterHandle],
    ['instagram_handle', input.instagramHandle],
    ['telegram_handle', input.telegramHandle],
    ['farcaster_handle', input.farcasterHandle],
    ['towns_handle', input.townsHandle],
  ];
  for (const [column, value] of optionalColumns) {
    if (value) insertRow[column] = value;
  }

  if (input.location) {
    insertRow.country_id = input.location.countryId;
    insertRow.geo_city_id = input.location.geoCityId;
    insertRow.city = input.location.cityName.slice(0, 120);
    insertRow.country = input.location.countryName.slice(0, 120);
  }

  const { data, error } = await supabase
    .from('players')
    .insert(insertRow)
    .select(PLAYER_COLUMNS)
    .single();

  if (!error) return data;

  if (isUniqueViolation(error)) {
    const details =
      `${error.message ?? ''} ${'details' in error ? String(error.details) : ''}`.toLowerCase();
    if (details.includes('username')) {
      throw new AdminPlayerConflictError(
        'username',
        'That username is already taken'
      );
    }
    if (details.includes('wallet')) {
      throw new AdminPlayerConflictError(
        'wallet_address',
        'A player with this wallet already exists'
      );
    }
    throw new AdminPlayerConflictError(
      'email',
      'A player with this email already exists'
    );
  }

  const code = postgresCode(error);
  if (code === '23502' || code === '23514') {
    const message =
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof error.message === 'string'
        ? error.message
        : 'Invalid player row';
    if (message.toLowerCase().includes('wallet')) {
      throw new AdminPlayerWalletRequiredError();
    }
  }

  throw error;
}

/**
 * Update player's total points by adding to current amount.
 * Uses atomic database function to prevent race conditions.
 *
 * Note: Requires the `increment_player_points_by_id` database function.
 * Falls back to non-atomic update if function doesn't exist.
 */
export const updatePlayerPoints = async (
  playerId: number,
  pointsToAdd: number
) => {
  // Try atomic RPC function first (prevents race conditions)
  const { data: rpcResult, error: rpcError } = await supabase.rpc(
    'increment_player_points_by_id',
    { p_player_id: playerId, p_points: pointsToAdd }
  );

  // If RPC succeeded, fetch the full player record
  if (!rpcError && rpcResult && rpcResult.length > 0) {
    const { data, error } = await supabase
      .from('players')
      .select(PLAYER_COLUMNS)
      .eq('id', playerId)
      .single();

    if (error) throw error;
    return data;
  }

  // Fallback: non-atomic update (race condition possible, but maintains backward compatibility)
  // This branch is used if the RPC function hasn't been deployed yet
  const { data: currentPlayer, error: fetchError } = await supabase
    .from('players')
    .select('total_points')
    .eq('id', playerId)
    .single();

  if (fetchError) throw fetchError;

  const newTotalPoints = (currentPlayer.total_points || 0) + pointsToAdd;

  const { data, error } = await supabase
    .from('players')
    .update({
      total_points: newTotalPoints,
      updated_at: new Date().toISOString(),
    })
    .eq('id', playerId)
    .select(PLAYER_COLUMNS)
    .single();

  if (error) throw error;
  return data;
};
