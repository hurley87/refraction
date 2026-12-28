import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchActivePerks,
  fetchInPersonClaimStatus,
  fetchPerkCodes,
  fetchTiers,
  fetchUserRedemptions,
} from '@/lib/api';
import {
  extractPerkCities,
  extractPerkTypes,
  pickHomepagePerks,
  pickLatestReward,
  sortTiersByMinPoints,
  type InPersonClaimStatusDto,
  type PerkCodesResponseDto,
  type PerkDto,
  type TierDto,
  type UserPerkRedemptionDto,
} from '@/lib/rewards';

export interface UseRewardsResult {
  perks: PerkDto[];
  homepagePerks: PerkDto[];
  latestReward: PerkDto | null;
  cities: string[];
  types: string[];
  tiers: TierDto[];
  redemptions: UserPerkRedemptionDto[];
  isLoadingPerks: boolean;
  isLoadingTiers: boolean;
  isRefetching: boolean;
  error: string | null;
  refetchAll: () => Promise<void>;
  invalidateRedemptions: () => Promise<void>;
}

/**
 * Fetches active perks, membership tiers, and (when authenticated with a wallet)
 * user perk redemptions in parallel.
 */
export function useRewards(walletAddress?: string): UseRewardsResult {
  const queryClient = useQueryClient();

  const perksQuery = useQuery({
    queryKey: ['mobile-perks-active'],
    queryFn: fetchActivePerks,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const tiersQuery = useQuery({
    queryKey: ['mobile-tiers'],
    queryFn: fetchTiers,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const redemptionsQuery = useQuery({
    queryKey: ['mobile-user-redemptions', walletAddress],
    enabled: Boolean(walletAddress),
    queryFn: () => fetchUserRedemptions(walletAddress!),
    staleTime: 30 * 1000,
    retry: 1,
  });

  const perks = useMemo(() => perksQuery.data ?? [], [perksQuery.data]);
  const tiers = useMemo(
    () => sortTiersByMinPoints(tiersQuery.data ?? []),
    [tiersQuery.data]
  );
  const redemptions = useMemo(
    () => redemptionsQuery.data ?? [],
    [redemptionsQuery.data]
  );

  const homepagePerks = useMemo(() => pickHomepagePerks(perks), [perks]);
  const latestReward = useMemo(() => pickLatestReward(perks), [perks]);
  const cities = useMemo(() => extractPerkCities(perks), [perks]);
  const types = useMemo(() => extractPerkTypes(perks), [perks]);

  const error = useMemo(() => {
    if (!perksQuery.error) return null;
    return perksQuery.error instanceof Error
      ? perksQuery.error.message
      : 'Unable to load rewards right now.';
  }, [perksQuery.error]);

  const refetchAll = useCallback(async () => {
    await Promise.all([
      perksQuery.refetch(),
      tiersQuery.refetch(),
      walletAddress ? redemptionsQuery.refetch() : Promise.resolve(),
    ]);
  }, [perksQuery, redemptionsQuery, tiersQuery, walletAddress]);

  const invalidateRedemptions = useCallback(async () => {
    if (!walletAddress) return;
    await queryClient.invalidateQueries({
      queryKey: ['mobile-user-redemptions', walletAddress],
    });
  }, [queryClient, walletAddress]);

  return {
    perks,
    homepagePerks,
    latestReward,
    cities,
    types,
    tiers,
    redemptions,
    isLoadingPerks: perksQuery.isLoading,
    isLoadingTiers: tiersQuery.isLoading,
    isRefetching:
      perksQuery.isRefetching ||
      tiersQuery.isRefetching ||
      redemptionsQuery.isRefetching,
    error,
    refetchAll,
    invalidateRedemptions,
  };
}

export interface UsePerkClaimDetailsResult {
  codeListing: PerkCodesResponseDto | null;
  inPersonStatus: InPersonClaimStatusDto | null;
  isLoading: boolean;
  refetchInPersonStatus: () => Promise<void>;
}

/**
 * Loads public/universal codes and (when applicable) in-person daily claim status
 * for the currently inspected perk inside `RewardDetailSheet`.
 */
export function usePerkClaimDetails(
  perk: PerkDto | null,
  walletAddress: string | undefined,
  enabled: boolean
): UsePerkClaimDetailsResult {
  const perkId = perk?.id;

  const codesQuery = useQuery({
    queryKey: ['mobile-perk-codes', perkId],
    enabled: Boolean(enabled && perkId),
    queryFn: () => fetchPerkCodes(perkId!),
    staleTime: 60 * 1000,
    retry: 1,
  });

  const isInPersonCandidate = Boolean(perk && !perk.website_url?.trim());

  const inPersonQuery = useQuery({
    queryKey: ['mobile-perk-in-person-status', perkId, walletAddress],
    enabled: Boolean(enabled && perkId && walletAddress && isInPersonCandidate),
    queryFn: () =>
      fetchInPersonClaimStatus({
        perkId: perkId!,
        walletAddress: walletAddress!,
      }),
    staleTime: 30 * 1000,
    retry: 1,
  });

  const refetchInPersonStatus = useCallback(async () => {
    if (!perkId || !walletAddress) return;
    await inPersonQuery.refetch();
  }, [inPersonQuery, perkId, walletAddress]);

  return {
    codeListing: codesQuery.data ?? null,
    inPersonStatus: inPersonQuery.data ?? null,
    isLoading: codesQuery.isLoading,
    refetchInPersonStatus,
  };
}
