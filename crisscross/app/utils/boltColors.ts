import type { BoltColor } from './types'

/** Hex colors mirroring the CSS custom properties in main.css (kept in sync
 * manually — three.js materials need actual numbers, not CSS vars). */
export const BOLT_COLOR_HEX: Record<BoltColor, number> = {
  red: 0xE6402C,
  yellow: 0xF5B300,
  blue: 0x1C7ED6,
}

export const BOLT_COLOR_DARK_HEX: Record<BoltColor, number> = {
  red: 0xB32D1D,
  yellow: 0xC98E00,
  blue: 0x145EA3,
}

export const BOLT_LABEL_FR: Record<BoltColor, string> = {
  red: 'rouge',
  yellow: 'jaune',
  blue: 'bleu',
}
