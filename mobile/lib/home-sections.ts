/**
 * Ordered homepage section registry matching Figma node 6:7 (`Home`) and
 * `app/page.tsx`. Flip `enabled: true` as each native mobile section is built.
 */
export type HomeSectionKey =
  | 'irl-card-hero'
  | 'city-guides'
  | 'membership-rewards'
  | 'venue-network'
  | 'events';

export interface HomeSectionConfig {
  key: HomeSectionKey;
  label: string;
  enabled: boolean;
}

export const HOME_SECTIONS: readonly HomeSectionConfig[] = [
  { key: 'irl-card-hero', label: 'IRL Card', enabled: true },
  { key: 'city-guides', label: 'City Guides', enabled: false },
  { key: 'membership-rewards', label: 'Rewards', enabled: false },
  { key: 'venue-network', label: 'Venue Network', enabled: false },
  { key: 'events', label: 'Events', enabled: false },
] as const;
