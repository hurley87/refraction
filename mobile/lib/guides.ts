import { getApiBaseUrl } from './config';

export type GuideKindDb = 'city_guide' | 'editorial';
export type GuideKindUi = 'city-guide' | 'editorial';
export type GuidesHubTab = 'guides' | 'editorial';

export const GLOBAL_CITY = 'Global';

export interface GuideContributorDto {
  name: string;
  bio: string;
  photoSrc: string;
  photoAlt: string;
  instagramHref: string;
  profileHref: string;
}

export type GuideContributorCredit = string | GuideContributorDto;

export interface GuideHubItemDto {
  id: string;
  slug: string;
  kind: GuideKindDb;
  guideKind: GuideKindUi;
  title: string;
  titleHighlightWords: string[];
  preview: string;
  publishedAt: string;
  imageSrc: string;
  imageAlt: string;
  readHref: string;
  authors: GuideContributorCredit[];
  city: string;
}

export interface GuideFeaturedDto {
  id: string;
  slug: string;
  kind: GuideKindDb;
  guideKind: GuideKindUi;
  titleLine1: string;
  titleHighlightWords: string[];
  featuredPeople: GuideContributorCredit[];
  heroImageSrc: string;
  heroImageAlt: string;
  readHref: string;
  city: string;
}

export interface CityGuidesHubResponseDto {
  featured: GuideFeaturedDto | null;
  guides: GuideHubItemDto[];
}

export interface CityGuideLocationItemDto {
  membership_id: string | number;
  location_id: number;
  quote?: string | null;
  location: {
    id?: number;
    place_id: string;
    name: string;
    address?: string | null;
    description?: string | null;
    latitude: number;
    longitude: number;
    coin_image_url?: string | null;
  };
}

export interface CityGuideLocationSectionDto {
  heading: string | null;
  defaultContributorName: string | null;
  locations: CityGuideLocationItemDto[];
}

export interface CityGuideLocationGateDto {
  hiddenCount: number;
  visibleCount: number;
  totalCount: number;
  teaserSummary: string | null;
  primaryContributorName: string | null;
}

export interface CityGuideUnlockLocationsDto {
  locationSections: CityGuideLocationSectionDto[];
  locationContributorByPlaceId: Record<string, string>;
  contributorNames: string[];
}

export type EditorialTypographyStyle =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'title4'
  | 'title5'
  | 'display0'
  | 'display1'
  | 'display2'
  | 'labelSmall'
  | 'labelMedium'
  | 'labelLarge'
  | 'bodySmall'
  | 'bodyMedium'
  | 'bodyLarge';

export type EditorialBlockDto =
  | { type: 'paragraph'; text: string }
  | { type: 'typography'; style: EditorialTypographyStyle; text: string }
  | { type: 'image'; src: string; alt: string; caption: string };

export interface CityGuideDetailResponseDto {
  kind: 'city_guide';
  guide: {
    id: string;
    slug: string;
    kind: 'city_guide';
    guideKind: 'city-guide';
    title: string;
    titleHighlightWords: string[];
    city: string;
    heroImageSrc: string;
    heroImageAlt: string;
    leadHeadline: string;
    leadParagraphs: string[];
    mapImageSrc: string | null;
    mapImageAlt: string | null;
    mapListSlug: string | null;
    publishedAt: string;
  };
  contributors: GuideContributorDto[];
  contributorNames: string[];
  locationSections: CityGuideLocationSectionDto[];
  locationContributorByPlaceId: Record<string, string>;
  locationGate: CityGuideLocationGateDto | null;
}

export interface EditorialDetailResponseDto {
  kind: 'editorial';
  guide: {
    id: string;
    slug: string;
    kind: 'editorial';
    guideKind: 'editorial';
    title: string;
    titleHighlightWords: string[];
    city: string;
    heroImageSrc: string;
    heroImageAlt: string;
    leadHeadline: string;
    leadParagraphs: string[];
    publishedAt: string;
  };
  contributors: GuideContributorDto[];
  contributorNames: string[];
  blocks: EditorialBlockDto[];
}

export type GuideDetailResponseDto =
  | CityGuideDetailResponseDto
  | EditorialDetailResponseDto;

export interface TitleHighlightSegment {
  text: string;
  highlight: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitTitleLastWord(title: string): {
  beforeLastWord: string;
  lastWord: string;
} {
  const trimmed = title.trim();
  const lastSpace = trimmed.lastIndexOf(' ');
  if (lastSpace === -1) {
    return { beforeLastWord: '', lastWord: trimmed };
  }
  return {
    beforeLastWord: trimmed.slice(0, lastSpace),
    lastWord: trimmed.slice(lastSpace + 1),
  };
}

/**
 * Split a title into plain and `#FFF450`-highlighted segments.
 * Mirrors web `lib/guides/title-highlights.ts`. When `highlightPhrases` is empty,
 * highlights the last word as the editorial fallback.
 */
export function buildTitleHighlightSegments(
  text: string,
  highlightPhrases?: readonly string[] | null
): TitleHighlightSegment[] {
  const title = text.trim();
  if (!title) return [];

  const phrases = [
    ...new Set((highlightPhrases ?? []).map((p) => p.trim()).filter(Boolean)),
  ].sort((a, b) => b.length - a.length);

  if (phrases.length === 0) {
    const { beforeLastWord, lastWord } = splitTitleLastWord(title);
    const segments: TitleHighlightSegment[] = [];
    if (beforeLastWord) {
      segments.push({ text: `${beforeLastWord} `, highlight: false });
    }
    if (lastWord) {
      segments.push({ text: lastWord, highlight: true });
    }
    return segments;
  }

  const matches: Array<{ start: number; end: number }> = [];
  for (const phrase of phrases) {
    const re = new RegExp(escapeRegExp(phrase), 'gi');
    let match: RegExpExecArray | null;
    while ((match = re.exec(title)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = matches.some(
        (existing) => !(end <= existing.start || start >= existing.end)
      );
      if (!overlaps) {
        matches.push({ start, end });
      }
    }
  }

  matches.sort((a, b) => a.start - b.start);

  const segments: TitleHighlightSegment[] = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start > cursor) {
      segments.push({
        text: title.slice(cursor, match.start),
        highlight: false,
      });
    }
    segments.push({
      text: title.slice(match.start, match.end),
      highlight: true,
    });
    cursor = match.end;
  }
  if (cursor < title.length) {
    segments.push({ text: title.slice(cursor), highlight: false });
  }

  return segments;
}

export function extractGuideCities(entries: readonly GuideHubItemDto[]): {
  cities: string[];
  hasGlobal: boolean;
} {
  const values = new Set<string>();
  let hasGlobal = false;

  for (const entry of entries) {
    const city = entry.city?.trim() || GLOBAL_CITY;
    if (city === GLOBAL_CITY) {
      hasGlobal = true;
    } else {
      values.add(city);
    }
  }

  return {
    cities: Array.from(values).sort((a, b) => a.localeCompare(b)),
    hasGlobal,
  };
}

function publishedTimestamp(iso: string): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

export function sortGuidesByPublishedAt(
  entries: readonly GuideHubItemDto[]
): GuideHubItemDto[] {
  return [...entries].sort(
    (a, b) => publishedTimestamp(b.publishedAt) - publishedTimestamp(a.publishedAt)
  );
}

/**
 * Filter hub stories by tab (`guides` | `editorial`) and selected city (`'all'` or city name).
 * Excludes `excludeFeaturedId` only when at least one other story of that kind exists so a
 * tab never renders empty when only a single story is published.
 */
export function filterHubGuides(
  entries: readonly GuideHubItemDto[],
  options: {
    tab: GuidesHubTab;
    selectedCity: string;
    excludeFeaturedId?: string | null;
  }
): GuideHubItemDto[] {
  const targetKind: GuideKindDb =
    options.tab === 'guides' ? 'city_guide' : 'editorial';

  const byKind = entries.filter((entry) => entry.kind === targetKind);

  const withoutFeatured =
    options.excludeFeaturedId && byKind.length > 1
      ? byKind.filter((entry) => entry.id !== options.excludeFeaturedId)
      : byKind;

  const byCity =
    options.selectedCity === 'all'
      ? withoutFeatured
      : withoutFeatured.filter(
          (entry) => (entry.city?.trim() || GLOBAL_CITY) === options.selectedCity
        );

  return sortGuidesByPublishedAt(byCity);
}

/** Build the Expo Router path for a guide or editorial. */
export function guideMobileRoute(slug: string, kind: GuideKindDb): string {
  const encoded = encodeURIComponent(slug);
  return kind === 'editorial'
    ? `/city-guides/editorial/${encoded}`
    : `/city-guides/${encoded}`;
}

export function formatContributorNames(
  credits: readonly GuideContributorCredit[]
): string {
  const names = credits
    .map((credit) => (typeof credit === 'string' ? credit : credit.name).trim())
    .filter(Boolean);
  return names.join(' · ');
}

export function contributorNameForSpot(
  placeId: string,
  overrides: Record<string, string>,
  sectionDefaultContributor: string | null,
  guideContributors: readonly string[]
): string {
  const fromOverride = overrides[placeId]?.trim();
  if (fromOverride) return fromOverride;
  const fromSection = sectionDefaultContributor?.trim();
  if (fromSection) return fromSection;
  if (guideContributors.length === 0) return '';
  return guideContributors.join(', ');
}

/** Resolve relative `/...` web asset paths against the configured API base URL. */
export function resolveGuideAssetUrl(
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

export function buildRewardsWebUrl(baseUrl = getApiBaseUrl()): string {
  return `${baseUrl.replace(/\/+$/, '')}/rewards?from=city-guide`;
}

export function buildGuideWebMapUrl(
  slug: string,
  mapListSlug?: string | null,
  baseUrl = getApiBaseUrl()
): string {
  const origin = baseUrl.replace(/\/+$/, '');
  const returnTo = encodeURIComponent(`/city-guides/${slug}`);
  if (mapListSlug?.trim()) {
    const listParam = encodeURIComponent(mapListSlug.trim());
    return `${origin}/interactive-map?list=${listParam}&returnTo=${returnTo}`;
  }
  return `${origin}/interactive-map?returnTo=${returnTo}`;
}

export function resolveSpotMapUrl(
  spot: {
    name: string;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  },
  platform: 'ios' | 'android' | 'web' = 'ios'
): string | null {
  const hasCoords =
    typeof spot.latitude === 'number' &&
    typeof spot.longitude === 'number' &&
    Number.isFinite(spot.latitude) &&
    Number.isFinite(spot.longitude);

  const label = spot.name.trim() || spot.address?.trim() || 'Spot';

  if (hasCoords) {
    const ll = `${spot.latitude},${spot.longitude}`;
    if (platform === 'ios') {
      return `https://maps.apple.com/?q=${encodeURIComponent(label)}&ll=${ll}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${ll}`;
  }

  const query = [spot.name, spot.address].filter(Boolean).join(', ').trim();
  if (!query) return null;
  if (platform === 'ios') {
    return `https://maps.apple.com/?q=${encodeURIComponent(query)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// --- Lightweight Markdown Parser for Guide & Editorial Bodies ---

export type InlineMarkdownToken =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'strike'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; text: string; href: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; tokens: InlineMarkdownToken[] }
  | { type: 'paragraph'; tokens: InlineMarkdownToken[] }
  | { type: 'blockquote'; tokens: InlineMarkdownToken[] }
  | { type: 'list'; ordered: boolean; items: InlineMarkdownToken[][] }
  | { type: 'hr' };

const INLINE_TOKEN_RE =
  /\*\*\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|\*\*([^*]+)\*\*|~~([^~]+)~~|`([^`]+)`|\*([^*]+)\*|_([^_]+)_/g;

export function parseInlineMarkdown(input: string): InlineMarkdownToken[] {
  const tokens: InlineMarkdownToken[] = [];
  let cursor = 0;
  INLINE_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_TOKEN_RE.exec(input)) !== null) {
    if (match.index > cursor) {
      tokens.push({ type: 'text', text: input.slice(cursor, match.index) });
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      tokens.push({ type: 'link', text: match[1], href: match[2] });
    } else if (match[3] !== undefined && match[4] !== undefined) {
      tokens.push({ type: 'link', text: match[3], href: match[4] });
    } else if (match[5] !== undefined) {
      tokens.push({ type: 'bold', text: match[5] });
    } else if (match[6] !== undefined) {
      tokens.push({ type: 'strike', text: match[6] });
    } else if (match[7] !== undefined) {
      tokens.push({ type: 'code', text: match[7] });
    } else if (match[8] !== undefined) {
      tokens.push({ type: 'italic', text: match[8] });
    } else if (match[9] !== undefined) {
      tokens.push({ type: 'italic', text: match[9] });
    }
    cursor = match.index + match[0].length;
  }

  if (cursor < input.length) {
    tokens.push({ type: 'text', text: input.slice(cursor) });
  }

  return tokens.length > 0 ? tokens : [{ type: 'text', text: input }];
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (/^([-*_])\1{2,}$/.test(line)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(4, headingMatch[1].length) as 1 | 2 | 3 | 4;
      blocks.push({
        type: 'heading',
        level,
        tokens: parseInlineMarkdown(headingMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        tokens: parseInlineMarkdown(quoteLines.join(' ').trim()),
      });
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: InlineMarkdownToken[][] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*+]\s+/, '');
        items.push(parseInlineMarkdown(itemText));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: InlineMarkdownToken[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, '');
        items.push(parseInlineMarkdown(itemText));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^([-*_])\1{2,}$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        tokens: parseInlineMarkdown(paraLines.join(' ')),
      });
    }
  }

  return blocks;
}
