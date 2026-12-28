/**
 * Full-screen dark navigation destinations matching Figma node 6:35.
 * Future sections stay hidden until their native screens ship.
 */
export interface MobileNavItem {
  label: string;
  route:
    | '/'
    | '/city-guides'
    | '/rewards'
    | '/events'
    | '/(tabs)/card'
    | '/(tabs)/account';
  requiresAuth?: boolean;
  hidden?: boolean;
}

export const MOBILE_NAV_ITEMS: readonly MobileNavItem[] = [
  { label: 'Home', route: '/' },
  { label: 'City Guides', route: '/city-guides' },
  { label: 'Rewards', route: '/rewards' },
  { label: 'Events', route: '/events' },
  { label: 'IRL Card', route: '/(tabs)/card', requiresAuth: true },
  { label: 'Profile', route: '/(tabs)/account', requiresAuth: true },
  // Future destinations matching Figma 6:45 (unhide once built):
  // { label: 'Map', route: '/map', hidden: true },
  // { label: 'About', route: '/about', hidden: true },
] as const;
