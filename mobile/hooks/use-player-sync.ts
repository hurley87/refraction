import { useCallback, useEffect, useState } from 'react';
import { usePrivy } from '@privy-io/expo';
import {
  fetchMobileOnboardingStatus,
  syncMobileOnboarding,
  type MobilePlayer,
  type MobilePlayerCard,
} from '@/lib/api';
import { CARD_ASSET, CARD_CHAIN_ID, CARD_ENVIRONMENT } from '@/lib/config';
import {
  getCachedPlayer,
  setCachedPlayer,
  type CachedPlayerState,
} from '@/lib/storage';

export function usePlayerSync(walletAddress?: string) {
  const { getAccessToken } = usePrivy();
  const [player, setPlayer] = useState<MobilePlayer | null>(null);
  const [serverCard, setServerCard] = useState<MobilePlayerCard | null>(null);
  const [cached, setCached] = useState<CachedPlayerState | null>(null);
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!walletAddress) {
      setPlayer(null);
      setServerCard(null);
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

        const accessToken = await getAccessToken();
        if (!accessToken || !active) return;

        const { player: remotePlayer, card: remoteCard } =
          await fetchMobileOnboardingStatus({
            accessToken,
            environment: CARD_ENVIRONMENT,
          });
        if (!active) return;

        setPlayer(remotePlayer);
        setServerCard(remoteCard);

        if (remotePlayer) {
          const nextCache: CachedPlayerState = {
            walletAddress: remotePlayer.wallet_address ?? walletAddress,
            playerId: remotePlayer.id,
            email: remotePlayer.email,
            username: remotePlayer.username,
            syncedToSupabase: true,
            cardId: remoteCard?.card_id ?? undefined,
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
  }, [walletAddress, getAccessToken]);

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

        const { player: syncedPlayer, card: syncedCard } =
          await syncMobileOnboarding({
            accessToken,
            username: options?.username,
            card: options?.cardId
              ? {
                  cardId: options.cardId,
                  environment: CARD_ENVIRONMENT,
                  chainId: CARD_CHAIN_ID,
                  asset: CARD_ASSET,
                }
              : undefined,
          });

        setPlayer(syncedPlayer);
        if (syncedCard) {
          setServerCard(syncedCard);
        }

        const nextCache: CachedPlayerState = {
          walletAddress: syncedPlayer.wallet_address ?? walletAddress,
          playerId: syncedPlayer.id,
          email: syncedPlayer.email,
          username: syncedPlayer.username ?? options?.username,
          syncedToSupabase: true,
          cardId: syncedCard?.card_id ?? serverCard?.card_id ?? cached?.cardId,
          updatedAt: new Date().toISOString(),
        };
        setCached(nextCache);
        await setCachedPlayer(nextCache);
        return syncedPlayer;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to sync IRL profile';
        setSyncError(message);
        throw err;
      } finally {
        setIsSyncing(false);
      }
    },
    [walletAddress, getAccessToken, serverCard?.card_id, cached?.cardId]
  );

  const effectiveUsername = player?.username || cached?.username || undefined;
  const serverCardId = serverCard?.card_id || undefined;
  const syncedCardId = serverCard?.card_id || cached?.cardId || undefined;
  const isSynced = Boolean(player?.id || cached?.syncedToSupabase);

  return {
    player,
    serverCard,
    cached,
    effectiveUsername,
    serverCardId,
    syncedCardId,
    isSynced,
    isLoadingPlayer,
    isSyncing,
    syncError,
    syncPlayer,
  };
}
