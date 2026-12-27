import { NextRequest } from 'next/server';
import { getPrivyUserFromRequest } from '@/lib/api/privy';
import { apiError, apiSuccess } from '@/lib/api/response';
import {
  getCityGuidePageData,
  getEditorialPageData,
  type GuideRow,
} from '@/lib/db/guides';
import {
  filterLocationContributorOverrides,
  sliceCityGuideLocationSections,
} from '@/lib/guides/city-guide-locations';
import { cityGuideDisplayTitle } from '@/lib/guides/city-guide-title';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteParams = { params: { slug: string } };

function normalizeHighlightWords(words: string[] | null | undefined): string[] {
  return (words ?? []).map((w) => w.trim()).filter(Boolean);
}

function publishedAtFor(row: GuideRow): string {
  return row.published_at ?? row.updated_at ?? row.created_at ?? '';
}

/**
 * GET /api/city-guides/[slug] — public JSON detail for a published city guide or editorial.
 * Authenticated readers (via Privy Bearer token) receive full location lists directly;
 * unauthenticated readers on gated city guides receive the free preview locations plus
 * `locationGate` metadata for unlocking via `GET /api/city-guides/[slug]/locations`.
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const slug = params.slug?.trim();
  if (!slug) {
    return apiError('Guide slug is required', 400);
  }

  try {
    const hasAuthHeader = Boolean(
      request.headers.get('authorization')?.trim()
    );
    const privyUser = hasAuthHeader
      ? await getPrivyUserFromRequest(request)
      : null;
    const locationAudience = privyUser ? 'full' : 'public';

    const cityGuideData = await getCityGuidePageData(slug, {
      locationAudience,
    });

    if (cityGuideData) {
      const { row, contributors, contributorNames, locationGate } =
        cityGuideData;

      const visibleSections = locationGate
        ? sliceCityGuideLocationSections(
            cityGuideData.locationSections,
            locationGate.visibleCount
          ).sections
        : cityGuideData.locationSections;

      const visibleOverrides = locationGate
        ? filterLocationContributorOverrides(
            cityGuideData.locationContributorByPlaceId,
            visibleSections
          )
        : cityGuideData.locationContributorByPlaceId;

      const response = apiSuccess({
        kind: 'city_guide' as const,
        guide: {
          id: row.id,
          slug: row.slug,
          kind: 'city_guide' as const,
          guideKind: 'city-guide' as const,
          title: cityGuideDisplayTitle({
            title_prefix: row.title_prefix,
            city_name: row.city_name,
          }),
          titleHighlightWords: normalizeHighlightWords(
            row.title_highlight_words
          ),
          city: row.city?.trim() || 'Global',
          heroImageSrc: row.hero_image_url || '',
          heroImageAlt: row.hero_image_alt || '',
          leadHeadline: row.lead_headline?.trim() ?? '',
          leadParagraphs: (row.lead_paragraphs ?? []).filter((p) => p.trim()),
          mapImageSrc: row.map_image_url?.trim() || null,
          mapImageAlt: row.map_image_alt?.trim() || null,
          mapListSlug: row.map_list_slug?.trim() || null,
          publishedAt: publishedAtFor(row),
        },
        contributors,
        contributorNames,
        locationSections: visibleSections,
        locationContributorByPlaceId: Object.fromEntries(visibleOverrides),
        locationGate,
      });
      response.headers?.set('Cache-Control', 'no-store, max-age=0');
      return response;
    }

    const editorialData = await getEditorialPageData(slug);
    if (editorialData) {
      const { row, contributors, contributorNames, blocks } = editorialData;
      const response = apiSuccess({
        kind: 'editorial' as const,
        guide: {
          id: row.id,
          slug: row.slug,
          kind: 'editorial' as const,
          guideKind: 'editorial' as const,
          title: row.title_primary?.trim() || row.slug,
          titleHighlightWords: normalizeHighlightWords(
            row.title_highlight_words
          ),
          city: row.city?.trim() || 'Global',
          heroImageSrc: row.hero_image_url || '',
          heroImageAlt: row.hero_image_alt || '',
          leadHeadline: row.lead_headline?.trim() ?? '',
          leadParagraphs: (row.lead_paragraphs ?? []).filter((p) => p.trim()),
          publishedAt: publishedAtFor(row),
        },
        contributors,
        contributorNames,
        blocks,
      });
      response.headers?.set('Cache-Control', 'no-store, max-age=0');
      return response;
    }

    return apiError('Guide not found', 404);
  } catch (error) {
    console.error(`Failed to load guide "${slug}":`, error);
    return apiError('Failed to load guide', 500);
  }
}
