export const STORAGE_KEYS = {
  HIGH_SCORE: 'neon_dash_high_score_v1',
  MUTED: 'neon_dash_muted_v1',
} as const;

/**
 * Logical world coordinates.
 * The renderer scales cleanly to fit any viewport aspect ratio while keeping
 * gameplay geometry, jump arcs, and obstacle spacing strictly consistent.
 */
export const WORLD = {
  HEIGHT: 540,
  BASE_WIDTH: 960,
  GROUND_Y: 446,
  PLAYER_X: 168,
} as const;

export const PHYSICS = {
  GRAVITY: 2350,
  FALL_GRAVITY_MULT: 1.28,
  JUMP_VELOCITY: -790,
  JUMP_CUT_MULTIPLIER: 0.52,
  FAST_FALL_VELOCITY: 920,
  COYOTE_TIME: 0.095,
  JUMP_BUFFER_TIME: 0.12,
  SLIDE_DURATION: 0.58,
  SLIDE_MIN_DURATION: 0.36,
  BASE_SPEED: 430,
  MAX_SPEED: 940,
  /** Speed ramp acceleration in px/s per second of play */
  SPEED_RAMP_PER_SEC: 13.5,
  /** Slightly softens the ramp after high speed so it feels thrilling but playable */
  MAX_DT: 0.05,
} as const;

export const PLAYER_DIMS = {
  WIDTH: 34,
  STAND_HEIGHT: 66,
  SLIDE_HEIGHT: 30,
  HITBOX_INSET_X: 7,
  HITBOX_INSET_TOP: 7,
  HITBOX_INSET_BOTTOM: 3,
} as const;

export const SCORE_VALUES = {
  POINTS_PER_SECOND: 12,
  DISTANCE_PER_PX: 0.08,
  COIN_POINTS: 50,
  MILESTONE_STEP: 500,
} as const;

export const PALETTE = {
  skyTop: '#050816',
  skyMid: '#0b1030',
  skyLow: '#1a1145',
  horizonGlow: '#d946ef',
  cyan: '#22d3ee',
  cyanBright: '#a5f3fc',
  cyanDeep: '#0891b2',
  purple: '#a855f7',
  purpleDeep: '#4c1d95',
  magenta: '#f43f8e',
  magentaNeon: '#e879f9',
  amberCoin: '#fde047',
  goldEdge: '#f59e0b',
  roadTop: '#0d1331',
  roadBottom: '#070a1d',
  roadGrid: 'rgba(34, 211, 238, 0.24)',
  runnerSuit: '#0f172a',
  runnerHighlight: '#e0f2fe',
} as const;
