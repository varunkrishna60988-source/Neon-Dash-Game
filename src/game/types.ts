export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type ObstacleKind = 'barrier' | 'crate' | 'spikes' | 'overhead';

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number; // top Y in world coordinates
  width: number;
  height: number;
  passed: boolean;
  /** Stacked crate count (1 or 2) or spike count */
  variant: number;
  pulseOffset: number;
}

export interface Coin {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
  phase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'square' | 'line' | 'shard';
  rotation: number;
  vRot: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SpeedLine {
  x: number;
  y: number;
  length: number;
  speedMul: number;
  alpha: number;
  color: string;
}

export interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
}

export interface BuildingWindow {
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  color: string;
  lit: boolean;
}

export interface CityBuilding {
  x: number;
  width: number;
  height: number;
  roofStyle: 'flat' | 'slant' | 'antenna' | 'dome' | 'stepped';
  accentColor: string;
  signColor?: string;
  signWidth?: number;
  windows: BuildingWindow[];
}

export interface StreetLamp {
  x: number;
  height: number;
}

export interface ScarfNode {
  x: number;
  y: number;
}

export interface Player {
  x: number;
  y: number; // bottom-center feet Y in world space (groundY when grounded)
  vy: number;
  width: number;
  standHeight: number;
  slideHeight: number;
  grounded: boolean;
  sliding: boolean;
  slideTimer: number;
  jumpHeld: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  runCycle: number;
  squashX: number;
  squashY: number;
  dead: boolean;
  deathTime: number;
  scarf: ScarfNode[];
}

export interface HudSnapshot {
  gameState: GameState;
  score: number;
  coins: number;
  highScore: number;
  distance: number;
  speedMultiplier: number;
  isNewBest: boolean;
  muted: boolean;
  deathReason: ObstacleKind | null;
}

export interface WorldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
