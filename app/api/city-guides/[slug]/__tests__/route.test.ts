import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetPrivyUser = vi.fn();
const mockGetCityGuidePageData = vi.fn();
const mockGetEditorialPageData = vi.fn();

vi.mock('@/lib/api/privy', () => ({
  getPrivyUserFromRequest: (...args: unknown[]) => mockGetPrivyUser(...args),
}));

vi.mock('@/lib/db/guides', () => ({
  getCityGuidePageData: (...args: unknown[]) =>
    mockGetCityGuidePageData(...args),
  getEditorialPageData: (...args: unknown[]) =>
    mockGetEditorialPageData(...args),
}));

import { GET } from '../route';

function makeRequest(slug: string, authHeader?: string) {
  return new NextRequest(`http://localhost:3000/api/city-guides/${slug}`, {
    headers: authHeader ? { Authorization: authHeader } : undefined,
  });
}

describe('GET /api/city-guides/[slug]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPrivyUser.mockResolvedValue(null);
    mockGetCityGuidePageData.mockResolvedValue(null);
    mockGetEditorialPageData.mockResolvedValue(null);
  });

  it('returns 404 when neither city guide nor editorial exists', async () => {
    const response = await GET(makeRequest('missing'), {
      params: { slug: 'missing' },
    });
    const json = await response.json();

    expect(response.status).toBe(404);
    expect(json.success).toBe(false);
  });

  it('returns city guide detail and slices gated locations for unauthenticated readers', async () => {
    mockGetCityGuidePageData.mockResolvedValue({
      row: {
        id: 'guide-miami',
        slug: 'miami',
        kind: 'city_guide',
        title_prefix: 'The IRL Guide to',
        city_name: 'Miami',
        city: 'Miami',
        title_highlight_words: ['Miami'],
        hero_image_url: 'https://cdn.example.com/miami.jpg',
        hero_image_alt: 'Miami',
        lead_headline: 'Miami is a vibe.',
        lead_paragraphs: ['First paragraph.', '   '],
        map_image_url: 'https://cdn.example.com/map.jpg',
        map_image_alt: 'Miami map',
        map_list_slug: 'miami-spots',
        published_at: '2026-06-10T00:00:00Z',
        updated_at: '2026-06-10T00:00:00Z',
        created_at: '2026-06-09T00:00:00Z',
      },
      contributors: [
        {
          name: 'Nicholas G. Padilla',
          bio: 'Curator',
          photoSrc: 'https://cdn.example.com/nick.jpg',
          photoAlt: 'Nick',
          instagramHref: 'https://instagram.com/nick',
          profileHref: '/nick',
        },
      ],
      contributorNames: ['Nicholas G. Padilla'],
      locationSections: [
        {
          heading: null,
          defaultContributorName: 'Nicholas G. Padilla',
          locations: [
            {
              membership_id: 'm1',
              location_id: 1,
              quote: 'Best records',
              location: { place_id: 'place-1', name: 'Fruit Fly Records' },
            },
            {
              membership_id: 'm2',
              location_id: 2,
              quote: 'Great sound',
              location: { place_id: 'place-2', name: 'Soundlux Audio' },
            },
          ],
        },
      ],
      locationContributorByPlaceId: new Map([
        ['place-1', 'Nick'],
        ['place-2', 'INVT'],
      ]),
      locationGate: {
        visibleCount: 1,
        hiddenCount: 1,
        totalCount: 2,
        teaserSummary: 'late-night spots',
        primaryContributorName: 'Nicholas G. Padilla',
      },
    });

    const response = await GET(makeRequest('miami'), {
      params: { slug: 'miami' },
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockGetPrivyUser).not.toHaveBeenCalled();
    expect(mockGetCityGuidePageData).toHaveBeenCalledWith('miami', {
      locationAudience: 'public',
    });
    expect(json.success).toBe(true);
    expect(json.data.kind).toBe('city_guide');
    expect(json.data.guide.title).toBe('The IRL Guide to Miami');
    expect(json.data.guide.leadParagraphs).toEqual(['First paragraph.']);
    expect(json.data.locationSections[0].locations).toHaveLength(1);
    expect(json.data.locationContributorByPlaceId).toEqual({
      'place-1': 'Nick',
    });
    expect(json.data.locationGate.hiddenCount).toBe(1);
  });

  it('requests full locations when a valid Privy Bearer token is supplied', async () => {
    mockGetPrivyUser.mockResolvedValue({ id: 'did:privy:123' });
    mockGetCityGuidePageData.mockResolvedValue({
      row: {
        id: 'guide-miami',
        slug: 'miami',
        kind: 'city_guide',
        title_prefix: 'The IRL Guide to Miami',
        city_name: null,
        city: 'Miami',
        title_highlight_words: ['Miami'],
        hero_image_url: 'https://cdn.example.com/miami.jpg',
        hero_image_alt: 'Miami',
        lead_headline: null,
        lead_paragraphs: null,
        map_image_url: null,
        map_image_alt: null,
        map_list_slug: null,
        published_at: '2026-06-10T00:00:00Z',
        updated_at: '2026-06-10T00:00:00Z',
        created_at: '2026-06-09T00:00:00Z',
      },
      contributors: [],
      contributorNames: [],
      locationSections: [],
      locationContributorByPlaceId: new Map(),
      locationGate: null,
    });

    const response = await GET(makeRequest('miami', 'Bearer valid-token'), {
      params: { slug: 'miami' },
    });

    expect(response.status).toBe(200);
    expect(mockGetPrivyUser).toHaveBeenCalledTimes(1);
    expect(mockGetCityGuidePageData).toHaveBeenCalledWith('miami', {
      locationAudience: 'full',
    });
  });

  it('falls back to editorial detail when slug is an editorial', async () => {
    mockGetEditorialPageData.mockResolvedValue({
      row: {
        id: 'ed-p9',
        slug: 'platform-9',
        kind: 'editorial',
        title_primary: 'Venue Highlight: Platform 9',
        title_highlight_words: ['Platform 9'],
        city: 'Vancouver',
        hero_image_url: 'https://cdn.example.com/p9.jpg',
        hero_image_alt: 'Platform 9',
        lead_headline: 'Photos by @nube.filmmaking',
        lead_paragraphs: ['Founded in 2024.'],
        published_at: '2026-06-15T00:00:00Z',
        updated_at: '2026-06-15T00:00:00Z',
        created_at: '2026-06-14T00:00:00Z',
      },
      contributors: [],
      contributorNames: [],
      blocks: [
        { type: 'typography', style: 'title3', text: 'Part of IRL' },
        { type: 'paragraph', text: 'A listening room in Vancouver.' },
      ],
    });

    const response = await GET(makeRequest('platform-9'), {
      params: { slug: 'platform-9' },
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.kind).toBe('editorial');
    expect(json.data.guide.title).toBe('Venue Highlight: Platform 9');
    expect(json.data.blocks).toHaveLength(2);
  });
});
