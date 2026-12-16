import { getApiBaseUrl } from './config';

export interface MobilePlayer {
  id?: number;
  wallet_address?: string;
  email?: string;
  username?: string;
  total_points?: number;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: string;
}

export async function fetchPlayerByWallet(
  walletAddress: string
): Promise<MobilePlayer | null> {
  const url = `${getApiBaseUrl()}/api/player?walletAddress=${encodeURIComponent(
    walletAddress
  )}`;
  const response = await fetch(url);
  if (response.status === 404) {
    return null;
  }

  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    player?: MobilePlayer;
  }>;
  if (!response.ok) {
    throw new Error(json.error || 'Failed to load IRL player profile');
  }

  return json.data?.player ?? null;
}

export async function syncMobileOnboarding(params: {
  accessToken: string;
  username?: string;
}): Promise<{ player: MobilePlayer; created: boolean }> {
  const url = `${getApiBaseUrl()}/api/mobile/onboarding`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify(
      params.username ? { username: params.username } : {}
    ),
  });

  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    player: MobilePlayer;
    created: boolean;
  }>;

  if (!response.ok || !json.success || !json.data?.player) {
    throw new Error(
      json.error || 'Unable to sync your IRL profile right now. Please try again.'
    );
  }

  return json.data;
}
