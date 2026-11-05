import { BREAKPOINT_GUTTERS, BREAKPOINT_TABLET } from '@brainstormer/shared';

export const LAYOUT_TIERS = ['phone', 'tablet', 'desktop'] as const;

export const TIER_MIN_WIDTH = {
  phone: 0,
  tablet: BREAKPOINT_TABLET,
  desktop: BREAKPOINT_GUTTERS,
} as const;
