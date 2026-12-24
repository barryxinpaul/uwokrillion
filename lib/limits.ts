/**
 * Whole residences share one address on campus wifi, so the per-address limit
 * is loose and the per-player one is tight.
 */
export const LIMITS = {
  player: { limit: 40, seconds: 60 },
  address: { limit: 1500, seconds: 60 },
  /** New players from one address in an hour. Past this they can play, but their answers aren't counted. */
  newcomers: { limit: 400, seconds: 3600 },
} as const;
export const MAX_BODY = 2_000;
