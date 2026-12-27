import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCityGuidesHub, fetchGuideDetail } from '@/lib/api';
import {
  extractGuideCities,
  type GuideDetailResponseDto,
  type GuideFeaturedDto,
  type GuideHubItemDto,
} from '@/lib/guides';

export interface UseCityGuidesHubResult {
  featured: GuideFeaturedDto | null;
  guides: GuideHubItemDto[];
  cities: string[];
  hasGlobal: boolean;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Loads the featured guide/editorial hero and all published stories for the
 * City Guides hub and Home preview section.
 */
export function useCityGuidesHub(): UseCityGuidesHubResult {
  const query = useQuery({
    queryKey: ['mobile-city-guides-hub'],
    queryFn: fetchCityGuidesHub,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const featured = query.data?.featured ?? null;
  const guides = useMemo(() => query.data?.guides ?? [], [query.data?.guides]);

  const { cities, hasGlobal } = useMemo(
    () => extractGuideCities(guides),
    [guides]
  );

  const error = useMemo(() => {
    if (!query.error) return null;
    return query.error instanceof Error
      ? query.error.message
      : 'Unable to load city guides right now.';
  }, [query.error]);

  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    featured,
    guides,
    cities,
    hasGlobal,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    error,
    refetch,
  };
}

export interface UseGuideDetailResult {
  data: GuideDetailResponseDto | null;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Loads a published city guide or editorial detail by slug.
 */
export function useGuideDetail(
  slug: string | undefined,
  options?: { isAuthenticated?: boolean; getAccessToken?: () => Promise<string | null> }
): UseGuideDetailResult {
  const normalizedSlug = slug?.trim() ?? '';
  const isAuthenticated = Boolean(options?.isAuthenticated);
  const getAccessToken = options?.getAccessToken;

  const query = useQuery({
    queryKey: ['mobile-guide-detail', normalizedSlug, isAuthenticated],
    enabled: normalizedSlug.length > 0,
    queryFn: async () => {
      const token =
        isAuthenticated && getAccessToken
          ? await getAccessToken().catch(() => null)
          : null;
      return fetchGuideDetail(normalizedSlug, token);
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  const error = useMemo(() => {
    if (!query.error) return null;
    return query.error instanceof Error
      ? query.error.message
      : 'Unable to load this story right now.';
  }, [query.error]);

  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    data: query.data ?? null,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    error,
    refetch,
  };
}
