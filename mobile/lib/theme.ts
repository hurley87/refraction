/**
 * Design tokens extracted from Figma `IRL Mobile App — Card & Discovery`
 * (node 6:2 `IRL iOS — Production baseline` and 83:2 `IRL Card · iOS design`).
 */
export const colors = {
  background: '#151515',
  cardDark: '#141414',
  surface: '#1D1D1F',
  surfaceMuted: '#262629',
  surfaceLight: '#FFFFFF',
  surfaceLightMuted: '#F1F1EF',
  surfaceLightPill: '#D9DBDF',
  surfaceStone: '#F4F3EE',
  border: '#2D2D32',
  borderLight: '#D5D5D5',
  dividerLight: '#DCDCD8',
  grabberLight: '#D7D7D4',
  accent: '#FFF450',
  accentText: '#141414',
  text: '#FFFFFF',
  textMuted: '#ADADAD',
  textSecondary: '#DFDFDF',
  textSubtle: '#A9A9A9',
  textOnLight: '#151515',
  textOnLightMuted: '#626262',
  textOnLightSubtle: '#747474',
  inputBg: 'rgba(255, 255, 255, 0.10)',
  inputBorder: 'rgba(255, 255, 255, 0.25)',
  inputPlaceholder: '#7D7D7D',
  submitButton: '#454545',
  danger: '#F87171',
  success: '#4ADE80',
  info: '#60A5FA',
} as const;

export const typography = {
  // Figma IRL iOS editorial font stack
  regular: 'SpecialGothic-Regular',
  medium: 'SpecialGothic-Regular',
  semiBold: 'SpecialGothic-Bold',
  bold: 'SpecialGothic-Bold',
  expanded: 'SpecialGothicExpanded-Regular',
  expandedSemiBold: 'SpecialGothicExpanded-SemiBold',
  // Kept for Privy UI elements
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemiBold: 'Inter_600SemiBold',
} as const;
