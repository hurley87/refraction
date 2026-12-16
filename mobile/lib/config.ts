import { Platform } from 'react-native';

export type CardEnvironment = 'sandbox' | 'production';

const rawEnv = process.env.EXPO_PUBLIC_CARD_ENVIRONMENT?.trim();
export const CARD_ENVIRONMENT: CardEnvironment =
  rawEnv === 'production' ? 'production' : 'sandbox';

export const PRIVY_APP_ID =
  process.env.EXPO_PUBLIC_PRIVY_APP_ID?.trim() || 'placeholder-privy-app-id';

export const PRIVY_CLIENT_ID =
  process.env.EXPO_PUBLIC_PRIVY_CLIENT_ID?.trim() ||
  'placeholder-privy-client-id';

export const CARD_CHAIN_ID =
  process.env.EXPO_PUBLIC_CARD_CHAIN_ID?.trim() || 'eip155:42431';

export const CARD_ASSET =
  process.env.EXPO_PUBLIC_CARD_ASSET?.trim() || 'pathusd';

const stablecoinAddress =
  process.env.EXPO_PUBLIC_CARD_STABLECOIN_ADDRESS?.trim() || '';
const spenderAddress =
  process.env.EXPO_PUBLIC_CARD_SPENDER_ADDRESS?.trim() || '';

export const PRODUCTION_SPEND_APPROVAL =
  CARD_ENVIRONMENT === 'production' && stablecoinAddress && spenderAddress
    ? { stablecoinAddress, spenderAddress }
    : undefined;

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return Platform.OS === 'android'
    ? 'http://10.0.2.2:3000'
    : 'http://localhost:3000';
}

export const isPlaceholderPrivyConfig =
  PRIVY_APP_ID.startsWith('placeholder-') ||
  PRIVY_CLIENT_ID.startsWith('placeholder-');
