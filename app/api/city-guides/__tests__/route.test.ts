import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetFeaturedGuide = vi.fn();
const mockGetPublishedGuides = vi.fn();

vi.mock('@/lib/db/guides', () => ({
  getFeaturedGuide: (...args: unknown[]) => mockGetFeaturedGuide(...args),
  getPublishedGuides: (...args: unknown[]) => mockGetPublishedGuides(...args),
}));

import { GET } from '../route';

describe('GET /api/city-guides', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns featured guide and published guides list', async () => {
    const featured = {
      id: 'g-1',
      slug: 'platform-9',
      kind: 'editorial',
      guideKind: 'editorial',
      titleLine1: 'Venue Highlight: Platform 9',
      titleHighlightWords: ['Platform 9'],
      featuredPeople: [],
      heroImageSrc: 'https://cdn.example.com/p9.jpg',
      heroImageAlt: 'Platform 9',
      readHref: '/city-guides/editorial/platform-9',
      city: 'Vancouver',
    };
    const guides = [
      {
        id: 'g-2',
        slug: 'milan',
        kind: 'city_guide',
        guideKind: 'city-guide',
        title: 'The IRL Guide to Milan with Andrea Distefano',
        titleHighlightWords: ['Milan'],
        preview: 'Fifteen Milan spots.',
        publishedAt: '2026-06-01T00:00:00Z',
        imageSrc: 'https://cdn.example.com/milan.jpg',
        imageAlt: 'Milan',
        readHref: '/city-guides/milan',
        authors: [],
        city: 'Milan',
      },
    ];

    mockGetFeaturedGuide.mockResolvedValue(featured);
    mockGetPublishedGuides.mockResolvedValue(guides);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({
      success: true,
      data: { featured, guides },
    });
  });

  it('returns 500 when loading guides throws', async () => {
    mockGetFeaturedGuide.mockRejectedValue(new Error('supabase down'));
    mockGetPublishedGuides.mockResolvedValue([]);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.error).toBe('Failed to load city guides');
  });
});
