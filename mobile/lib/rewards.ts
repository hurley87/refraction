import { getApiBaseUrl } from './config';

export type RewardsTab = 'rewards' | 'tiers';

export const GLOBAL_PERK_CITY = 'Global';
export const MAX_HOMEPAGE_PERKS = 6;

export const HOMEPAGE_LOCATION_PERK_TYPES = [
  'bar',
  'cafe',
  'cafes',
  'club',
  'coffee',
  'conference',
  'festival',
  'gallery',
  'hotel',
  'in-between',
  'performance-venue',
  'restaurant',
] as const;

const LOCATION_PERK_TYPE_SET = new Set<string>(HOMEPAGE_LOCATION_PERK_TYPES);

export interface PerkDto {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  points_threshold: number;
  website_url?: string | null;
  type: string;
  start_date?: string | null;
  end_date?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  is_active?: boolean | null;
  is_unlisted?: boolean | null;
  is_featured?: boolean | null;
  thumbnail_url?: string | null;
  hero_image?: string | null;
  max_claims_per_member_per_day?: number | null;
}

export interface PerkDiscountCodeDto {
  id: string;
  perk_id: string;
  code: string;
  is_claimed?: boolean;
  is_universal?: boolean;
}

export interface PerkCodesResponseDto {
  codes: PerkDiscountCodeDto[];
  hasIndividualCodes: boolean;
}

export interface UserPerkRedemptionDto {
  id: string;
  perk_id: string;
  discount_code_id?: string | null;
  user_wallet_address: string;
  redeemed_at?: string;
  perk_discount_codes?: { code?: string | null } | null;
}

export interface InPersonClaimStatusDto {
  perk_id: string;
  claim_count_today: number;
  max_claims_per_member_per_day: number | null;
  claimed_today: boolean;
  is_online: boolean;
}

export interface InPersonClaimResultDto {
  claim_count_today: number;
  perk?: {
    id: string;
    title: string;
    location: string | null;
  };
}

export interface TierDto {
  id: string;
  title: string;
  min_points: number;
  max_points: number | null;
  description?: string | null;
}

export function resolveRewardAssetUrl(
  src: string | null | undefined,
  baseUrl = getApiBaseUrl()
): string | null {
  const trimmed = src?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) {
    return `${baseUrl.replace(/\/+$/, '')}${trimmed}`;
  }
  return trimmed;
}

export function getPerkImageUrl(
  perk: Pick<PerkDto, 'hero_image' | 'thumbnail_url'>,
  preferThumbnail = false,
  baseUrl = getApiBaseUrl()
): string | null {
  const primary = preferThumbnail
    ? perk.thumbnail_url || perk.hero_image
    : perk.hero_image || perk.thumbnail_url;
  return resolveRewardAssetUrl(primary, baseUrl);
}

/**
 * Venue/place perk types shown on the Home Rewards preview.
 * Mirrors web `lib/home/homepage-perks.ts`.
 */
export function isHomepageLocationPerk(perk: Pick<PerkDto, 'type'>): boolean {
  return LOCATION_PERK_TYPE_SET.has(perk.type?.trim().toLowerCase() ?? '');
}

function createdAtMs(perk: Pick<PerkDto, 'created_at'>): number {
  const parsed = Date.parse(perk.created_at ?? '');
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Picks up to 6 venue perks for the homepage (1 hero + up to 5 carousel cards).
 * Featured venue perks lead, followed by newest-first.
 */
export function pickHomepagePerks(perks: readonly PerkDto[]): PerkDto[] {
  const eligible = perks.filter(
    (perk) => Boolean(perk.id) && isHomepageLocationPerk(perk)
  );
  const featured = eligible
    .filter((perk) => Boolean(perk.is_featured))
    .sort((a, b) => createdAtMs(b) - createdAtMs(a));
  const rest = eligible
    .filter((perk) => !perk.is_featured)
    .sort((a, b) => createdAtMs(b) - createdAtMs(a));

  const picked = [...featured, ...rest].slice(0, MAX_HOMEPAGE_PERKS);
  if (picked.length > 0) return picked;

  // Fallback if no perks match venue types so Home isn't blank.
  return [...perks]
    .sort((a, b) => createdAtMs(b) - createdAtMs(a))
    .slice(0, MAX_HOMEPAGE_PERKS);
}

/**
 * Featured reward for the `LATEST REWARD` hero slot on `/rewards`.
 * Matches web `rewards-page-client.tsx`: manually featured perk wins,
 * breaking ties by most recently updated/created.
 */
export function pickLatestReward(perks: readonly PerkDto[]): PerkDto | null {
  if (perks.length === 0) return null;
  const sorted = [...perks].sort((a, b) => {
    const aFeatured = a.is_featured ? 1 : 0;
    const bFeatured = b.is_featured ? 1 : 0;
    if (aFeatured !== bFeatured) return bFeatured - aFeatured;

    const aDate = Date.parse(a.updated_at || a.created_at || '') || 0;
    const bDate = Date.parse(b.updated_at || b.created_at || '') || 0;
    return bDate - aDate;
  });
  return sorted[0] ?? null;
}

function getPerkEndTimestamp(perk: Pick<PerkDto, 'end_date'>): number {
  if (!perk.end_date) return Number.POSITIVE_INFINITY;
  const time = Date.parse(perk.end_date);
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

export function isPerkExpiringSoon(
  perk: Pick<PerkDto, 'end_date'>,
  nowMs = Date.now()
): boolean {
  if (!perk.end_date) return false;
  const endMs = Date.parse(perk.end_date);
  if (Number.isNaN(endMs)) return false;
  return endMs >= nowMs && endMs < nowMs + 7 * 24 * 60 * 60 * 1000;
}

/**
 * Shared feed ordering matching web `rewards-page-client.tsx`:
 * Expiring-soon perks float to the top (soonest first), then further-out / ongoing perks.
 */
export function sortFeedRewards(
  perks: readonly PerkDto[],
  excludeId?: string | null,
  nowMs = Date.now()
): PerkDto[] {
  return perks
    .filter((perk) => !excludeId || perk.id !== excludeId)
    .sort((a, b) => {
      const aSoon = isPerkExpiringSoon(a, nowMs);
      const bSoon = isPerkExpiringSoon(b, nowMs);
      if (aSoon !== bSoon) return aSoon ? -1 : 1;

      const aTime = getPerkEndTimestamp(a);
      const bTime = getPerkEndTimestamp(b);
      if (aSoon && bSoon) return aTime - bTime;
      return bTime - aTime;
    });
}

export function extractPerkCities(perks: readonly PerkDto[]): string[] {
  const values = new Set<string>();
  for (const perk of perks) {
    const city = perk.location?.trim();
    if (city) values.add(city);
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b));
}

export function extractPerkTypes(perks: readonly PerkDto[]): string[] {
  const values = new Set<string>();
  for (const perk of perks) {
    const type = perk.type?.trim();
    if (type) values.add(type);
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b));
}

export function filterPerks(
  perks: readonly PerkDto[],
  filters: { city: string; type: string }
): PerkDto[] {
  return perks.filter((perk) => {
    if (filters.city !== 'all') {
      const city = perk.location?.trim() ?? '';
      if (city !== filters.city) return false;
    }
    if (filters.type !== 'all') {
      const type = perk.type?.trim() ?? '';
      if (type !== filters.type) return false;
    }
    return true;
  });
}

export function formatPerkTypeLabel(type: string | null | undefined): string {
  const trimmed = type?.trim();
  if (!trimmed) return 'Perk';
  return trimmed
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatDateShort(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
}

export function formatPerkDateLabel(
  perk: Pick<PerkDto, 'start_date' | 'end_date'>
): string {
  const start = formatDateShort(perk.start_date);
  const end = formatDateShort(perk.end_date);
  if (start && end) return `${start} – ${end}`;
  if (end) return `Ends ${end}`;
  return 'Ongoing';
}

export function isCodeUrl(value: string | null | undefined): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  return /^https?:\/\/\S+/i.test(trimmed);
}

export type PerkClaimMode =
  | { kind: 'online-link'; url: string; code?: string }
  | { kind: 'code-ready'; code: string; websiteUrl?: string }
  | { kind: 'redeem-individual'; websiteUrl?: string }
  | { kind: 'in-person' };

/**
 * Resolves the active claim behavior for a perk in `RewardDetailSheet`,
 * matching web `rewards-page-client.tsx` and `shouldIssueIndividualDiscountCode`.
 */
export function resolvePerkClaimMode(params: {
  perk: Pick<PerkDto, 'website_url'>;
  universalCode?: string | null;
  individualCode?: string | null;
  hasIndividualCodes: boolean;
}): PerkClaimMode {
  const universal = params.universalCode?.trim() || undefined;
  const individual = params.individualCode?.trim() || undefined;
  const activeCode = universal ?? individual;
  const websiteUrl = params.perk.website_url?.trim() || undefined;

  if (activeCode && isCodeUrl(activeCode)) {
    return { kind: 'online-link', url: activeCode };
  }

  if (params.hasIndividualCodes && !universal && !individual) {
    return { kind: 'redeem-individual', websiteUrl };
  }

  if (activeCode) {
    return { kind: 'code-ready', code: activeCode, websiteUrl };
  }

  if (websiteUrl) {
    return { kind: 'online-link', url: websiteUrl };
  }

  return { kind: 'in-person' };
}

export function buildPerkShareUrl(
  perkId: string,
  baseUrl = getApiBaseUrl()
): string {
  return `${baseUrl.replace(/\/+$/, '')}/rewards?perkId=${encodeURIComponent(
    perkId
  )}`;
}

// --- Membership Tiers Helpers (mirrors lib/tier-for-points.ts) ---

export function sortTiersByMinPoints(tiers: readonly TierDto[]): TierDto[] {
  return [...tiers].sort((a, b) => a.min_points - b.min_points);
}

export function resolveTierForPoints(
  tiers: readonly TierDto[],
  totalPoints: number
): TierDto | null {
  return (
    tiers.find(
      (tier) =>
        totalPoints >= tier.min_points &&
        (tier.max_points === null || totalPoints < tier.max_points)
    ) ?? null
  );
}

export function formatTierPointRange(
  tier: Pick<TierDto, 'min_points' | 'max_points'>
): string {
  if (tier.max_points === null) {
    return `${tier.min_points.toLocaleString('en-US')}+ PTS`;
  }
  return `${tier.min_points.toLocaleString('en-US')} – ${tier.max_points.toLocaleString('en-US')} PTS`;
}
