/**
 * Theme — TerraMesh AI light Construct AI palette.
 * Mirrors apps/mineguard-core/frontend/src/index.css (:root) tokens exactly.
 */
export const COLORS = {
  // Surfaces (warm neutral light)
  BG: '#ECECEC',
  SURFACE: '#F8F8F8',
  SURFACE_ELEVATED: '#E4E4E4',
  BORDER: '#D0D0D0',
  BORDER_SUBTLE: '#DEDEDE',

  // Text (high-contrast ink)
  TEXT_PRIMARY: '#181818',
  TEXT_SECONDARY: '#393939',
  TEXT_MUTED: '#555555',
  TEXT_FAINT: '#6A6A6A',
  ON_ACCENT: '#FFFFFF',

  // Copper Brand Accent
  ACCENT: '#B84A14',
  ACCENT_DIM: '#F7E9E2',
  ACCENT_BORDER: '#D9A48A',

  // Semantic Status
  SAFE: '#1B6E3A',
  SAFE_DIM: '#E6F2EA',
  SAFE_BORDER: '#9CC4AA',
  WARNING: '#8A5A00',
  WARNING_DIM: '#FEF7E0',
  WARNING_BORDER: '#D5BD85',
  CRITICAL: '#B3261E',
  CRITICAL_DIM: '#FCE8E6',
  CRITICAL_BORDER: '#DC9C98',
  CAUTION: '#8A5A00',
  INFO: '#B84A14',
  OFFLINE: '#555555',

  // Emergency
  EVACUATE: '#B3261E',
} as const;

export const SPACING = {
  XS: 4,
  SM: 8,
  MD: 12,
  LG: 16,
  XL: 24,
  XXL: 32,
} as const;

export const RADIUS = {
  SM: 6,
  MD: 10,
  LG: 12,
  XL: 16,
  FULL: 999,
} as const;

export const FONT_SIZE = {
  CAPTION: 10,
  MICRO: 11,
  SMALL: 13,
  BODY: 15,
  LARGE: 18,
  XL: 22,
  DISPLAY: 32,
  HERO: 42,
} as const;
