import { getApiBaseUrl, type CardEnvironment } from './config';

export interface MobilePlayer {
  id?: number;
  wallet_address?: string;
  email?: string;
  username?: string;
  total_points?: number;
}

export interface MobilePlayerCard {
  id: number;
  player_id: number;
  card_id: string;
  environment: CardEnvironment;
  chain_id: string;
  asset: string;
  onboarded_at: string;
  updated_at: string;
}

export interface MobileCardSyncInput {
  cardId: string;
  environment: CardEnvironment;
  chainId: string;
  asset: string;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: string;
}

export async function fetchMobileOnboardingStatus(params: {
  accessToken: string;
  environment: CardEnvironment;
}): Promise<{ player: MobilePlayer | null; card: MobilePlayerCard | null }> {
  const url = `${getApiBaseUrl()}/api/mobile/onboarding?environment=${encodeURIComponent(
    params.environment
  )}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
    },
  });

  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    player: MobilePlayer | null;
    card: MobilePlayerCard | null;
  }>;

  if (!response.ok || !json.success || !json.data) {
    throw new Error(json.error || 'Failed to load IRL onboarding status');
  }

  return json.data;
}

export async function syncMobileOnboarding(params: {
  accessToken: string;
  username?: string;
  card?: MobileCardSyncInput;
}): Promise<{
  player: MobilePlayer;
  card: MobilePlayerCard | null;
  created: boolean;
}> {
  const url = `${getApiBaseUrl()}/api/mobile/onboarding`;
  const payload: { username?: string; card?: MobileCardSyncInput } = {};
  if (params.username) payload.username = params.username;
  if (params.card) payload.card = params.card;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    player: MobilePlayer;
    card: MobilePlayerCard | null;
    created: boolean;
  }>;

  if (!response.ok || !json.success || !json.data?.player) {
    throw new Error(
      json.error || 'Unable to sync your IRL profile right now. Please try again.'
    );
  }

  return json.data;
}

export type NewsletterSubscribeResult =
  | { status: 'success'; message: string }
  | { status: 'already-subscribed'; message: string };

export async function subscribeToNewsletter(
  email: string
): Promise<NewsletterSubscribeResult> {
  const trimmed = email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    throw new Error('Please enter a valid email address.');
  }

  const url = `${getApiBaseUrl()}/api/newsletter`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: trimmed }),
  });

  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    alreadySubscribed?: boolean;
  }> & { alreadySubscribed?: boolean };

  if (!response.ok) {
    throw new Error(
      json.error || 'Failed to subscribe. Please try again.'
    );
  }

  const isAlreadySubscribed = Boolean(
    json.data?.alreadySubscribed ?? json.alreadySubscribed
  );
  if (isAlreadySubscribed) {
    return {
      status: 'already-subscribed',
      message: 'You are already subscribed!',
    };
  }

  return {
    status: 'success',
    message: 'Thanks for subscribing!',
  };
}
