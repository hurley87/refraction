import { useCallback, useEffect, useState } from 'react';
import { usePrivy } from '@privy-io/expo';
import {
  fetchPlayerByWallet,
  syncMobileOnboarding,
  type MobilePlayer,
} from '@/lib/api';
import {
  getCachedPlayer,
  setCachedPlayer,
  type CachedPlayerState,
} from '@/lib/storage';

export function usePlayerSync(walletAddress?: string) {
  const { getAccessToken } = usePrivy();
  const [player, setPlayer] = useState<MobilePlayer | null>(null);
  const [cached, setCached] = useState<CachedPlayerState | null>(null);
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!walletAddress) {
      setPlayer(null);
      setCached(null);
      return;
    }

    const load = async () => {
      setIsLoadingPlayer(true);
      try {
        const local = await getCachedPlayer();
        if (
          active &&
          local &&
          local.walletAddress.toLowerCase() === walletAddress.toLowerCase()
        ) {
          setCached(local);
        }

        const remote = await fetchPlayerByWallet(walletAddress);
        if (!active) return;

        setPlayer(remote);
        if (remote) {
          const nextCache: CachedPlayerState = {
            walletAddress: remote.wallet_address ?? walletAddress,
            playerId: remote.id,
            email: remote.email,
            username: remote.username,
            syncedToSupabase: true,
            cardId: local?.cardId,
            updatedAt: new Date().toISOString(),
          };
          setCached(nextCache);
          await setCachedPlayer(nextCache);
        }
      } catch {
        // Keep cached state if offline; sync will retry when online.
      } finally {
        if (active) {
          setIsLoadingPlayer(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [walletAddress]);

  const syncPlayer = useCallback(
    async (options?: { username?: string; cardId?: string }) => {
      if (!walletAddress) {
        throw new Error('Wallet is not ready yet');
      }
      setIsSyncing(true);
      setSyncError(null);
      try {
        const accessToken = await getAccessToken();
        if (!accessToken) {
          throw new Error('Missing Privy session token. Please sign in again.');
        }

        const { player: synced } = await syncMobileOnboarding({
          accessToken,
          username: options?.username,
        });

        setPlayer(synced);
        const nextCache: CachedPlayerState = {
          walletAddress: synced.wallet_address ?? walletAddress,
          playerId: synced.id,
          email: synced.email,
          username: synced.username ?? options?.username,
          syncedToSupabase: true,
          cardId: options?.cardId ?? cached?.cardId,
          updatedAt: new Date().toISOString(),
        };
        setCached(nextCache);
        await setCachedPlayer(nextCache);
        return synced;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to sync IRL profile';
        setSyncError(message);
        throw err;
      } finally {
        setIsSyncing(false);
      }
    },
    [walletAddress, getAccessToken, cached?.cardId]
  );

  const effectiveUsername = player?.username || cached?.username || undefined;
  const isSynced = Boolean(player?.id || cached?.syncedToSupabase);

  return {
    player,
    cached,
    effectiveUsername,
    isSynced,
    isLoadingPlayer,
    isSyncing,
    syncError,
    syncPlayer,
  };
}
