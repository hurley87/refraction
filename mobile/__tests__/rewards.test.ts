import {
  buildPerkShareUrl,
  extractPerkCities,
  extractPerkTypes,
  filterPerks,
  formatPerkDateLabel,
  formatPerkTypeLabel,
  formatTierPointRange,
  getPerkImageUrl,
  isCodeUrl,
  pickHomepagePerks,
  pickLatestReward,
  resolvePerkClaimMode,
  resolveTierForPoints,
  sortFeedRewards,
  sortTiersByMinPoints,
  type PerkDto,
  type TierDto,
} from '@/lib/rewards';

const SAMPLE_PERKS: PerkDto[] = [
  {
    id: 'perk-platform9',
    title: 'Platform 9 guest list plus one',
    description: 'Guest list spot plus one in Vancouver.',
    location: 'Vancouver',
    points_threshold: 0,
    website_url: null,
    type: 'club',
    end_date: null,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z',
    is_featured: true,
    hero_image: 'https://cdn.example.com/p9.jpg',
    thumbnail_url: 'https://cdn.example.com/p9-thumb.jpg',
  },
  {
    id: 'perk-dila',
    title: 'Dila',
    description: 'One welcome shot at the weekly house and disco night.',
    location: 'Berlin',
    points_threshold: 100,
    website_url: 'https://dila.example.com/claim',
    type: 'bar',
    end_date: '2026-12-30T00:00:00Z',
    created_at: '2026-12-05T00:00:00Z',
    updated_at: '2026-12-05T00:00:00Z',
    is_featured: false,
    hero_image: null,
    thumbnail_url: '/perks/dila.jpg',
  },
  {
    id: 'perk-software',
    title: 'Ableton Trial Discount',
    description: 'Digital software offer.',
    location: 'Global',
    points_threshold: 0,
    website_url: 'https://ableton.com',
    type: 'software',
    end_date: null,
    created_at: '2026-12-12T00:00:00Z',
    updated_at: '2026-12-12T00:00:00Z',
    is_featured: false,
  },
  {
    id: 'perk-venue',
    title: 'Hotel Stay Discount',
    description: '20% off boutique stays.',
    location: 'Milan',
    points_threshold: 500,
    website_url: 'https://hotel.example.com',
    type: 'performance-venue',
    end_date: '2027-06-01T00:00:00Z',
    created_at: '2026-12-08T00:00:00Z',
    updated_at: '2026-12-08T00:00:00Z',
    is_featured: false,
  },
];

const SAMPLE_TIERS: TierDto[] = [
  { id: 't3', title: 'Resident', min_points: 1000, max_points: 5000 },
  { id: 't1', title: 'General', min_points: 0, max_points: 250 },
  { id: 't4', title: 'Patron', min_points: 5000, max_points: null },
  { id: 't2', title: 'Insider', min_points: 250, max_points: 1000 },
];

describe('mobile rewards helpers', () => {
  it('picks homepage venue perks excluding digital-only software perks', () => {
    const picked = pickHomepagePerks(SAMPLE_PERKS);
    expect(picked.map((p) => p.id)).toEqual([
      'perk-platform9',
      'perk-venue',
      'perk-dila',
    ]);
  });

  it('picks featured perk for latest reward and sorts expiring-soon perks first in feed', () => {
    const latest = pickLatestReward(SAMPLE_PERKS);
    expect(latest?.id).toBe('perk-platform9');

    const nowMs = Date.parse('2026-12-28T12:00:00Z');
    const feed = sortFeedRewards(SAMPLE_PERKS, latest?.id, nowMs);
    expect(feed[0]?.id).toBe('perk-dila');
  });

  it('extracts sorted cities and types and filters with AND logic', () => {
    expect(extractPerkCities(SAMPLE_PERKS)).toEqual([
      'Berlin',
      'Global',
      'Milan',
      'Vancouver',
    ]);
    expect(extractPerkTypes(SAMPLE_PERKS)).toEqual([
      'bar',
      'club',
      'performance-venue',
      'software',
    ]);
    expect(
      filterPerks(SAMPLE_PERKS, { city: 'Berlin', type: 'bar' }).map(
        (p) => p.id
      )
    ).toEqual(['perk-dila']);
  });

  it('formats type labels, dates, asset URLs, and share URLs', () => {
    expect(formatPerkTypeLabel('performance-venue')).toBe('Performance Venue');
    expect(formatPerkDateLabel({ end_date: null })).toBe('Ongoing');
    expect(
      formatPerkDateLabel({ end_date: '2026-12-30T12:00:00Z' })
    ).toBe('Ends 30/12/26');

    expect(
      getPerkImageUrl(SAMPLE_PERKS[1], true, 'http://localhost:3000/')
    ).toBe('http://localhost:3000/perks/dila.jpg');
    expect(buildPerkShareUrl('perk-dila', 'https://irl.energy/')).toBe(
      'https://irl.energy/rewards?perkId=perk-dila'
    );
  });

  it('resolves perk claim modes for online URLs, universal/individual codes, and in-person claims', () => {
    expect(isCodeUrl('https://partner.example.com/claim')).toBe(true);
    expect(isCodeUrl('IRL20OFF')).toBe(false);

    expect(
      resolvePerkClaimMode({
        perk: { website_url: 'https://partner.example.com' },
        universalCode: 'IRL20',
        hasIndividualCodes: false,
      })
    ).toEqual({
      kind: 'code-ready',
      code: 'IRL20',
      websiteUrl: 'https://partner.example.com',
    });

    expect(
      resolvePerkClaimMode({
        perk: { website_url: 'https://partner.example.com' },
        universalCode: null,
        individualCode: null,
        hasIndividualCodes: true,
      })
    ).toEqual({
      kind: 'redeem-individual',
      websiteUrl: 'https://partner.example.com',
    });

    expect(
      resolvePerkClaimMode({
        perk: { website_url: null },
        universalCode: null,
        individualCode: null,
        hasIndividualCodes: false,
      })
    ).toEqual({ kind: 'in-person' });
  });

  it('sorts tiers, resolves current tier from points, and formats ranges', () => {
    const ordered = sortTiersByMinPoints(SAMPLE_TIERS);
    expect(ordered.map((t) => t.title)).toEqual([
      'General',
      'Insider',
      'Resident',
      'Patron',
    ]);
    expect(resolveTierForPoints(ordered, 0)?.title).toBe('General');
    expect(resolveTierForPoints(ordered, 1250)?.title).toBe('Resident');
    expect(resolveTierForPoints(ordered, 9000)?.title).toBe('Patron');
    expect(formatTierPointRange(ordered[2])).toBe('1,000 – 5,000 PTS');
    expect(formatTierPointRange(ordered[3])).toBe('5,000+ PTS');
  });
});
