import { getApiBaseUrl, type CardEnvironment } from './config';
import type {
  CityGuidesHubResponseDto,
  CityGuideUnlockLocationsDto,
  GuideDetailResponseDto,
} from './guides';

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

export interface DiceVenueDto {
  name: string;
  city?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface DiceImageDto {
  url: string;
  type?: string | null;
}

export interface DiceEventDto {
  id: string;
  name: string;
  description?: string | null;
  startDatetime?: string | null;
  endDatetime?: string | null;
  images?: DiceImageDto[] | null;
  venues?: DiceVenueDto[] | null;
  hidden?: boolean | null;
  state?: string | null;
}

export interface ManualEventDto {
  id?: string;
  title: string;
  thumbnailUrl: string;
  date: string;
  endDate?: string | null;
  city: string;
  mapsLink?: string | null;
  rsvpLink: string;
  hosted?: boolean;
  isFeatured?: boolean;
  citySlug?: string | null;
}

export interface CityDto {
  id: string;
  name: string;
  slug: string;
  aliases?: string[];
}

export async function fetchDiceEvents(): Promise<DiceEventDto[]> {
  const url = `${getApiBaseUrl()}/api/dice/events`;
  const response = await fetch(url);
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    events?: DiceEventDto[];
  }>;
  if (!response.ok || !json.success) {
    const message = json.error || `HTTP ${response.status} loading DICE events`;
    console.warn(`[events] GET ${url} failed:`, message);
    throw new Error(message);
  }
  return Array.isArray(json.data?.events) ? json.data.events : [];
}

export async function fetchManualEvents(): Promise<ManualEventDto[]> {
  const url = `${getApiBaseUrl()}/api/manual-events`;
  const response = await fetch(url);
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<
    ManualEventDto[]
  >;
  if (!response.ok || !json.success) {
    const message = json.error || `HTTP ${response.status} loading manual events`;
    console.warn(`[events] GET ${url} failed:`, message);
    throw new Error(message);
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchFeaturedDiceEventIds(): Promise<string[]> {
  const url = `${getApiBaseUrl()}/api/dice/featured`;
  const response = await fetch(url);
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<{
    diceEventIds?: string[];
  }>;
  if (!response.ok || !json.success) {
    console.warn(
      `[events] GET ${url} failed:`,
      json.error || `HTTP ${response.status}`
    );
    return [];
  }
  return Array.isArray(json.data?.diceEventIds) ? json.data.diceEventIds : [];
}

export async function fetchActiveCities(): Promise<CityDto[]> {
  const url = `${getApiBaseUrl()}/api/cities`;
  const response = await fetch(url);
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<
    CityDto[]
  >;
  if (!response.ok || !json.success) {
    console.warn(
      `[events] GET ${url} failed:`,
      json.error || `HTTP ${response.status}`
    );
    return [];
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchCityGuidesHub(): Promise<CityGuidesHubResponseDto> {
  const url = `${getApiBaseUrl()}/api/city-guides`;
  const response = await fetch(url);
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<
    CityGuidesHubResponseDto
  >;
  if (!response.ok || !json.success || !json.data) {
    const message = json.error || `HTTP ${response.status} loading city guides`;
    console.warn(`[guides] GET ${url} failed:`, message);
    throw new Error(message);
  }
  return {
    featured: json.data.featured ?? null,
    guides: Array.isArray(json.data.guides) ? json.data.guides : [],
  };
}

export async function fetchGuideDetail(
  slug: string,
  accessToken?: string | null
): Promise<GuideDetailResponseDto> {
  const url = `${getApiBaseUrl()}/api/city-guides/${encodeURIComponent(slug)}`;
  const response = await fetch(url, {
    headers: accessToken
      ? { Authorization: `Bearer ${accessToken}` }
      : undefined,
  });
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<
    GuideDetailResponseDto
  >;
  if (!response.ok || !json.success || !json.data) {
    const message = json.error || `HTTP ${response.status} loading guide`;
    console.warn(`[guides] GET ${url} failed:`, message);
    throw new Error(message);
  }
  return json.data;
}

export async function unlockCityGuideLocations(params: {
  slug: string;
  accessToken: string;
  fromGate?: boolean;
}): Promise<CityGuideUnlockLocationsDto> {
  const query = params.fromGate
    ? `?from_gate=1&guide_slug=${encodeURIComponent(params.slug)}`
    : '';
  const url = `${getApiBaseUrl()}/api/city-guides/${encodeURIComponent(
    params.slug
  )}/locations${query}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
    },
  });
  const json = (await response.json().catch(() => ({}))) as ApiEnvelope<
    CityGuideUnlockLocationsDto
  >;
  if (!response.ok || !json.success || !json.data) {
    const message =
      json.error || `HTTP ${response.status} unlocking city guide locations`;
    console.warn(`[guides] GET ${url} failed:`, message);
    throw new Error(message);
  }
  return json.data;
}
