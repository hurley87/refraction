import AsyncStorage from '@react-native-async-storage/async-storage';

const PLAYER_CACHE_KEY = 'irl.mobile.player_cache.v1';

export interface CachedPlayerState {
  walletAddress: string;
  playerId?: number;
  email?: string;
  username?: string;
  syncedToSupabase: boolean;
  cardId?: string;
  updatedAt: string;
}

export async function getCachedPlayer(): Promise<CachedPlayerState | null> {
  try {
    const raw = await AsyncStorage.getItem(PLAYER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedPlayerState;
  } catch {
    return null;
  }
}

export async function setCachedPlayer(
  state: Omit<CachedPlayerState, 'updatedAt'>
): Promise<void> {
  try {
    const payload: CachedPlayerState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(PLAYER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Non-fatal: app can continue without local cache.
  }
}

export async function clearCachedPlayer(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PLAYER_CACHE_KEY);
  } catch {
    // Non-fatal.
  }
}
