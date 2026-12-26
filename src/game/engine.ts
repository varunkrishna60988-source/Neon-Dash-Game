import { AudioEngine } from './audio';
import {
  PALETTE,
  PHYSICS,
  PLAYER_DIMS,
  SCORE_VALUES,
  STORAGE_KEYS,
  WORLD,
} from './constants';
import { renderFrame } from './renderer';
import {
  BuildingWindow,
  CityBuilding,
  Coin,
  FloatingText,
  GameState,
  HudSnapshot,
  Obstacle,
  ObstacleKind,
  Particle,
  Player,
  SpeedLine,
  Star,
  StreetLamp,
  WorldRect,
} from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function rectsOverlap(a: WorldRect, b: WorldRect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: AudioEngine;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hudEmitTimer = 0;

  private viewWidth: number = WORLD.BASE_WIDTH;
  private viewHeight: number = WORLD.HEIGHT;
  private worldWidth: number = WORLD.BASE_WIDTH;

  private gameState: GameState = 'TITLE_MENU';
  private score = 0;
  private scoreFloat = 0;
  private coinsCollected = 0;
  private distance = 0;
  private highScore = 0;
  private isNewBest = false;
  private hasCelebratedNewBest = false;
  private nextMilestone = SCORE_VALUES.MILESTONE_STEP;
  private deathReason: ObstacleKind | null = null;

  private speed: number = PHYSICS.BASE_SPEED;
  private runTime = 0;
  private roadOffset = 0;
  private spawnDistanceRemaining = 360;
  private nextEntityId = 1;
  private lastObstacleKind: ObstacleKind | null = null;

  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = '#ffffff';

  private stars: Star[] = [];
  private skylineFar: CityBuilding[] = [];
  private skylineMid: CityBuilding[] = [];
  private skylineNear: CityBuilding[] = [];
  private lamps: StreetLamp[] = [];
  private obstacles: Obstacle[] = [];
  private coins: Coin[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private speedLines: SpeedLine[] = [];
  private player: Player;

  private slideKeyHeld = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context.');
    }
    this.ctx = context;
    this.audio = new AudioEngine();
    this.onHudUpdate = onHudUpdate;
    this.highScore = this.loadHighScore();
    this.player = this.createPlayer();

    this.resize();
    this.initScenery();
    this.emitHud();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }
  }

  private loadHighScore(): number {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.HIGH_SCORE);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(value: number): void {
    try {
      window.localStorage.setItem(STORAGE_KEYS.HIGH_SCORE, String(Math.floor(value)));
    } catch {
      // Ignore storage errors
    }
  }

  private createPlayer(): Player {
    const scarf = [];
    for (let i = 0; i < 6; i++) {
      scarf.push({
        x: WORLD.PLAYER_X - i * 8,
        y: WORLD.GROUND_Y - 48,
      });
    }
    return {
      x: WORLD.PLAYER_X,
      y: WORLD.GROUND_Y,
      vy: 0,
      width: PLAYER_DIMS.WIDTH,
      standHeight: PLAYER_DIMS.STAND_HEIGHT,
      slideHeight: PLAYER_DIMS.SLIDE_HEIGHT,
      grounded: true,
      sliding: false,
      slideTimer: 0,
      jumpHeld: false,
      coyoteTimer: PHYSICS.COYOTE_TIME,
      jumpBufferTimer: 0,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      dead: false,
      deathTime: 0,
      scarf,
    };
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = clamp(rawDt, 0, PHYSICS.MAX_DT);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewWidth = width;
    this.viewHeight = height;
    this.worldWidth = Math.max(420, (width / height) * WORLD.HEIGHT);

    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Ensure runner sits slightly closer to left edge on narrow mobile screens
    const desiredPlayerX = this.worldWidth < 560 ? Math.max(88, this.worldWidth * 0.22) : WORLD.PLAYER_X;
    const deltaX = desiredPlayerX - this.player.x;
    if (Math.abs(deltaX) > 1) {
      this.player.x = desiredPlayerX;
      for (const node of this.player.scarf) {
        node.x += deltaX;
      }
    }

    // Extend scenery if window became wider
    this.extendSceneryIfNeeded();
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.resetRunState();
    this.gameState = 'PLAYING';
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.gameState !== 'PLAYING') return;
    this.audio.playClick();
    this.gameState = 'PAUSED';
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.gameState !== 'PAUSED') return;
    this.audio.unlock();
    this.audio.playClick();
    this.gameState = 'PLAYING';
    this.lastTimestamp = performance.now();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.pauseGame();
    } else if (this.gameState === 'PAUSED') {
      this.resumeGame();
    }
  }

  public returnToMenu(): void {
    this.audio.playClick();
    this.resetRunState();
    this.gameState = 'TITLE_MENU';
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud();
  }

  public pressJump(): void {
    this.audio.unlock();
    if (this.gameState !== 'PLAYING' || this.player.dead) return;
    this.player.jumpHeld = true;
    this.player.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    this.tryExecuteJump();
  }

  public releaseJump(): void {
    this.player.jumpHeld = false;
    if (this.gameState !== 'PLAYING' || this.player.dead) return;
    // Variable jump height: release early for a crisp short hop
    if (this.player.vy < -220) {
      this.player.vy *= PHYSICS.JUMP_CUT_MULTIPLIER;
    }
  }

  public pressSlide(): void {
    this.audio.unlock();
    this.slideKeyHeld = true;
    if (this.gameState !== 'PLAYING' || this.player.dead) return;

    if (!this.player.grounded) {
      // Fast-fall straight into a slide upon landing
      this.player.vy = Math.max(this.player.vy, PHYSICS.FAST_FALL_VELOCITY);
      this.player.sliding = true;
      this.player.slideTimer = PHYSICS.SLIDE_DURATION;
    } else if (!this.player.sliding) {
      this.startSlide();
    } else {
      // Refresh slide while holding
      this.player.slideTimer = Math.max(this.player.slideTimer, PHYSICS.SLIDE_MIN_DURATION + 0.08);
    }
  }

  public releaseSlide(): void {
    this.slideKeyHeld = false;
    if (this.player.sliding && this.player.slideTimer > PHYSICS.SLIDE_MIN_DURATION) {
      this.player.slideTimer = PHYSICS.SLIDE_MIN_DURATION;
    }
  }

  private startSlide(): void {
    this.player.sliding = true;
    this.player.slideTimer = PHYSICS.SLIDE_DURATION;
    this.player.squashX = 1.24;
    this.player.squashY = 0.78;
    this.audio.playSlide();
    this.spawnBurst(this.player.x + 12, WORLD.GROUND_Y - 2, 7, PALETTE.cyan, 160, 'line');
  }

  private tryExecuteJump(): void {
    const canJump = this.player.grounded || this.player.coyoteTimer > 0;
    if (!canJump) return;

    this.player.vy = PHYSICS.JUMP_VELOCITY;
    this.player.grounded = false;
    this.player.sliding = false;
    this.player.slideTimer = 0;
    this.player.coyoteTimer = 0;
    this.player.jumpBufferTimer = 0;
    this.player.squashX = 0.8;
    this.player.squashY = 1.24;

    this.audio.playJump();
    this.spawnBurst(this.player.x, WORLD.GROUND_Y - 2, 9, PALETTE.cyanBright, 150, 'circle');
  }

  private resetRunState(): void {
    this.score = 0;
    this.scoreFloat = 0;
    this.coinsCollected = 0;
    this.distance = 0;
    this.isNewBest = false;
    this.hasCelebratedNewBest = false;
    this.nextMilestone = SCORE_VALUES.MILESTONE_STEP;
    this.deathReason = null;

    this.speed = PHYSICS.BASE_SPEED;
    this.runTime = 0;
    this.spawnDistanceRemaining = 440;
    this.lastObstacleKind = null;
    this.obstacles = [];
    this.coins = [];
    this.particles = [];
    this.floatingTexts = [];
    this.speedLines = [];
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.slideKeyHeld = false;

    const currentX = this.player.x;
    this.player = this.createPlayer();
    this.player.x = currentX;
    for (let i = 0; i < this.player.scarf.length; i++) {
      this.player.scarf[i].x = currentX - i * 8;
      this.player.scarf[i].y = WORLD.GROUND_Y - 48;
    }

    // Place a friendly welcoming coin arc early so players immediately enjoy reward feedback
    this.spawnCoinArc(this.worldWidth + 120, WORLD.GROUND_Y - 38, 4, 48, 12);
  }

  private initScenery(): void {
    this.stars = [];
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: Math.random() * Math.max(1600, this.worldWidth),
        y: Math.random() * (WORLD.GROUND_Y - 120),
        radius: randRange(0.7, 1.8),
        alpha: randRange(0.32, 0.92),
        twinkleSpeed: randRange(1.2, 3.6),
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.skylineFar = [];
    this.skylineMid = [];
    this.skylineNear = [];
    this.lamps = [];

    this.fillCityLayer(this.skylineFar, 0, Math.max(1600, this.worldWidth + 400), 115, 255, 64, 126, 0.3);
    this.fillCityLayer(this.skylineMid, 0, Math.max(1600, this.worldWidth + 400), 75, 195, 52, 108, 0.55);
    this.fillCityLayer(this.skylineNear, 0, Math.max(1600, this.worldWidth + 400), 42, 128, 48, 92, 0.65);

    let lx = 60;
    while (lx < Math.max(1600, this.worldWidth + 300)) {
      this.lamps.push({ x: lx, height: 86 });
      lx += 240;
    }
  }

  private extendSceneryIfNeeded(): void {
    const targetEnd = this.worldWidth + 360;
    if (this.skylineFar.length > 0) {
      const last = this.skylineFar[this.skylineFar.length - 1];
      if (last.x + last.width < targetEnd) {
        this.fillCityLayer(this.skylineFar, last.x + last.width + 6, targetEnd, 115, 255, 64, 126, 0.3);
      }
    }
    if (this.skylineMid.length > 0) {
      const last = this.skylineMid[this.skylineMid.length - 1];
      if (last.x + last.width < targetEnd) {
        this.fillCityLayer(this.skylineMid, last.x + last.width + 10, targetEnd, 75, 195, 52, 108, 0.55);
      }
    }
    if (this.skylineNear.length > 0) {
      const last = this.skylineNear[this.skylineNear.length - 1];
      if (last.x + last.width < targetEnd) {
        this.fillCityLayer(this.skylineNear, last.x + last.width + 18, targetEnd, 42, 128, 48, 92, 0.65);
      }
    }
  }

  private generateBuilding(
    x: number,
    minH: number,
    maxH: number,
    minW: number,
    maxW: number,
    litProb: number
  ): CityBuilding {
    const width = randRange(minW, maxW);
    const height = randRange(minH, maxH);
    const styles: CityBuilding['roofStyle'][] = ['flat', 'slant', 'antenna', 'dome', 'stepped'];
    const roofStyle = styles[Math.floor(Math.random() * styles.length)];
    const accents = [PALETTE.cyan, PALETTE.purple, PALETTE.magentaNeon];
    const accentColor = accents[Math.floor(Math.random() * accents.length)];

    const windows: BuildingWindow[] = [];
    const cols = Math.floor((width - 14) / 11);
    const rows = Math.floor((height - 28) / 14);
    const winPalette = ['#67e8f9', '#c084fc', '#f472b6', '#fef08a'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.random() < litProb * 0.45) {
          windows.push({
            rx: 8 + c * 11,
            ry: 22 + r * 14,
            rw: 5,
            rh: 7,
            color: winPalette[Math.floor(Math.random() * winPalette.length)],
            lit: true,
          });
        }
      }
    }

    const hasSign = Math.random() < 0.34;
    return {
      x,
      width,
      height,
      roofStyle,
      accentColor,
      signColor: hasSign ? accentColor : undefined,
      signWidth: hasSign ? randRange(width * 0.35, width * 0.68) : undefined,
      windows,
    };
  }

  private fillCityLayer(
    layer: CityBuilding[],
    startX: number,
    endX: number,
    minH: number,
    maxH: number,
    minW: number,
    maxW: number,
    litProb: number
  ): void {
    let x = startX;
    while (x < endX) {
      const building = this.generateBuilding(x, minH, maxH, minW, maxW, litProb);
      layer.push(building);
      x += building.width + randRange(2, 18);
    }
  }

  private update(dt: number): void {
    this.elapsedTime += dt;

    if (this.gameState === 'PAUSED') {
      return;
    }

    // Idle scenic cruise on title screen
    if (this.gameState === 'TITLE_MENU') {
      const demoSpeed = 230;
      this.scrollWorld(dt, demoSpeed);
      this.player.runCycle += dt * 11;
      this.player.y = WORLD.GROUND_Y;
      this.player.squashX = 1;
      this.player.squashY = 1;
      this.updateScarf(dt, demoSpeed);
      this.updateParticles(dt);
      return;
    }

    // On game over, keep effects decaying cleanly while city glides to a stop
    if (this.gameState === 'GAME_OVER') {
      this.player.deathTime += dt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
      this.scrollWorld(dt, 45);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    // Active gameplay update
    this.runTime += dt;
    const rampFactor = 1 / (1 + this.runTime * 0.012);
    this.speed = Math.min(
      PHYSICS.MAX_SPEED,
      this.speed + PHYSICS.SPEED_RAMP_PER_SEC * rampFactor * dt
    );

    this.scrollWorld(dt, this.speed);
    this.updateSpeedLines(dt);
    this.updatePlayer(dt);
    this.updateEntities(dt);
    this.checkCollisions();
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Distance & score accumulation
    this.distance += this.speed * dt * SCORE_VALUES.DISTANCE_PER_PX;
    const speedBonus = 1 + (this.speed - PHYSICS.BASE_SPEED) / (PHYSICS.MAX_SPEED - PHYSICS.BASE_SPEED) * 0.75;
    this.scoreFloat += SCORE_VALUES.POINTS_PER_SECOND * speedBonus * dt;
    this.score = Math.floor(this.scoreFloat);

    this.checkHighScoreAndMilestones();

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 24);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);

    // Throttled HUD updates (~20 Hz) for smooth zero-jank UI
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private scrollWorld(dt: number, speed: number): void {
    this.roadOffset += speed * dt;

    this.scrollCityLayer(this.skylineFar, speed * 0.08 * dt, 115, 255, 64, 126, 0.3);
    this.scrollCityLayer(this.skylineMid, speed * 0.2 * dt, 75, 195, 52, 108, 0.55);
    this.scrollCityLayer(this.skylineNear, speed * 0.38 * dt, 42, 128, 48, 92, 0.65);

    for (const lamp of this.lamps) {
      lamp.x -= speed * 0.58 * dt;
    }
    if (this.lamps.length > 0 && this.lamps[0].x < -60) {
      this.lamps.shift();
      const lastX = this.lamps.length > 0 ? this.lamps[this.lamps.length - 1].x : this.worldWidth;
      this.lamps.push({ x: Math.max(this.worldWidth + 60, lastX + randRange(220, 290)), height: 86 });
    }
  }

  private scrollCityLayer(
    layer: CityBuilding[],
    dx: number,
    minH: number,
    maxH: number,
    minW: number,
    maxW: number,
    litProb: number
  ): void {
    for (const b of layer) {
      b.x -= dx;
    }
    while (layer.length > 0 && layer[0].x + layer[0].width < -60) {
      layer.shift();
    }
    if (layer.length === 0) return;
    let last = layer[layer.length - 1];
    while (last.x + last.width < this.worldWidth + 260) {
      const next = this.generateBuilding(last.x + last.width + randRange(2, 18), minH, maxH, minW, maxW, litProb);
      layer.push(next);
      last = next;
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    // Ease squash & stretch back to neutral
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 15);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 15);

    // Timers
    if (p.grounded) {
      p.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBufferTimer > 0) {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      if (p.grounded) {
        this.tryExecuteJump();
      }
    }

    // Sliding timer & sparks
    if (p.sliding) {
      if (p.grounded) {
        p.slideTimer -= dt;
        if (Math.random() < dt * 36) {
          this.particles.push({
            x: p.x + 22,
            y: WORLD.GROUND_Y - 2,
            vx: -randRange(90, 220),
            vy: -randRange(35, 130),
            size: randRange(2, 4.5),
            color: Math.random() < 0.5 ? PALETTE.cyan : PALETTE.amberCoin,
            alpha: 0.9,
            life: 0,
            maxLife: randRange(0.18, 0.34),
            shape: 'line',
            rotation: randRange(-0.4, 0.1),
            vRot: 0,
            gravity: 340,
          });
        }
        if (p.slideTimer <= 0 && !this.slideKeyHeld) {
          p.sliding = false;
          p.squashX = 0.9;
          p.squashY = 1.12;
        }
      }
    }

    // Vertical physics
    if (!p.grounded) {
      const grav = p.vy > 0 ? PHYSICS.GRAVITY * PHYSICS.FALL_GRAVITY_MULT : PHYSICS.GRAVITY;
      p.vy += grav * dt;
      p.y += p.vy * dt;

      if (p.y >= WORLD.GROUND_Y) {
        p.y = WORLD.GROUND_Y;
        const impactVy = p.vy;
        p.vy = 0;
        p.grounded = true;
        p.squashX = 1.22;
        p.squashY = 0.8;

        if (this.slideKeyHeld || p.sliding) {
          p.sliding = true;
          p.slideTimer = PHYSICS.SLIDE_DURATION * 0.8;
          this.audio.playSlide();
        } else if (impactVy > 220) {
          this.audio.playLand();
        }
        this.spawnBurst(p.x, WORLD.GROUND_Y - 1, 6, PALETTE.cyan, 110, 'circle');
      }
    }

    // Run cycle animation speed tracks running velocity
    if (p.grounded && !p.sliding) {
      p.runCycle += dt * (this.speed / 30);
    }

    this.updateScarf(dt, this.speed);
  }

  private updateScarf(dt: number, speed: number): void {
    const p = this.player;
    const anchorX = p.sliding && p.grounded ? p.x - 14 : p.x - 4;
    const anchorY = p.sliding && p.grounded ? p.y - 20 : p.y - 47;

    p.scarf[0].x = anchorX;
    p.scarf[0].y = anchorY;

    const segLen = 9;
    for (let i = 1; i < p.scarf.length; i++) {
      const prev = p.scarf[i - 1];
      const node = p.scarf[i];

      // Wind pull back + organic ripple
      node.x -= speed * 0.25 * dt;
      node.y += Math.sin(this.elapsedTime * 18 - i * 1.1) * 58 * dt;

      const dx = node.x - prev.x;
      const dy = node.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      node.x = prev.x + (dx / dist) * segLen;
      node.y = prev.y + (dy / dist) * segLen;
    }
  }

  private updateEntities(dt: number): void {
    const dx = this.speed * dt;
    this.spawnDistanceRemaining -= dx;

    if (this.spawnDistanceRemaining <= 0) {
      this.spawnNextPattern();
    }

    // Move obstacles
    for (const obs of this.obstacles) {
      obs.x -= dx;
      if (!obs.passed && obs.x + obs.width < this.player.x - 10) {
        obs.passed = true;
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.width > -120);

    // Move coins
    for (const coin of this.coins) {
      coin.x -= dx;
    }
    this.coins = this.coins.filter((c) => !c.collected && c.x + c.radius > -60);
  }

  private spawnNextPattern(): void {
    const spawnX = this.worldWidth + 90;
    const speedRatio = (this.speed - PHYSICS.BASE_SPEED) / (PHYSICS.MAX_SPEED - PHYSICS.BASE_SPEED);

    // Pick next obstacle kind while avoiding boring back-to-back repeats
    const pool: ObstacleKind[] = ['barrier', 'crate', 'spikes', 'overhead'];
    const filtered = pool.filter((k) => k !== this.lastObstacleKind);
    const kind = filtered[Math.floor(Math.random() * filtered.length)];
    this.lastObstacleKind = kind;

    let obstacleWidth = 0;

    if (kind === 'barrier') {
      const width = 56;
      const height = 46;
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'barrier',
        x: spawnX,
        y: WORLD.GROUND_Y - height,
        width,
        height,
        passed: false,
        variant: 1,
        pulseOffset: Math.random() * Math.PI * 2,
      });
      obstacleWidth = width;
      if (Math.random() < 0.78) {
        this.spawnCoinArc(spawnX + width * 0.5 - 64, WORLD.GROUND_Y - 72, 3, 64, 42);
      }
    } else if (kind === 'crate') {
      const stacked = speedRatio > 0.14 && Math.random() < 0.42;
      const count = stacked ? 2 : 1;
      const width = 46;
      const height = stacked ? 74 : 44;
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'crate',
        x: spawnX,
        y: WORLD.GROUND_Y - height,
        width,
        height,
        passed: false,
        variant: count,
        pulseOffset: Math.random() * Math.PI * 2,
      });
      obstacleWidth = width;
      if (Math.random() < 0.75) {
        const apex = stacked ? 62 : 44;
        this.spawnCoinArc(spawnX + width * 0.5 - 66, WORLD.GROUND_Y - (stacked ? 92 : 68), 3, 66, apex);
      }
    } else if (kind === 'spikes') {
      const count = speedRatio > 0.25 && Math.random() < 0.45 ? 4 : 3;
      const width = count * 22;
      const height = 34;
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'spikes',
        x: spawnX,
        y: WORLD.GROUND_Y - height,
        width,
        height,
        passed: false,
        variant: count,
        pulseOffset: Math.random() * Math.PI * 2,
      });
      obstacleWidth = width;
      if (Math.random() < 0.8) {
        this.spawnCoinArc(spawnX + width * 0.5 - 68, WORLD.GROUND_Y - 68, 3, 68, 38);
      }
    } else {
      // Overhead slide gate: bottom clears a sliding player (30px tall) comfortably, catches standing (66px)
      const clearance = 43;
      const width = randRange(112, 160);
      const height = 38;
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'overhead',
        x: spawnX,
        y: WORLD.GROUND_Y - clearance - height,
        width,
        height,
        passed: false,
        variant: 1,
        pulseOffset: Math.random() * Math.PI * 2,
      });
      obstacleWidth = width;

      // Inviting low coin trail directly inside the slide tunnel
      const coinCount = width > 135 ? 4 : 3;
      const spacing = 36;
      const startCx = spawnX + (width - (coinCount - 1) * spacing) * 0.5;
      for (let i = 0; i < coinCount; i++) {
        this.coins.push({
          id: this.nextEntityId++,
          x: startCx + i * spacing,
          y: WORLD.GROUND_Y - 19,
          radius: 12,
          collected: false,
          phase: i * 0.55,
        });
      }
    }

    // Fair gap guarantees player always has reaction + landing time at current speed
    const minReactionSec = Math.max(0.56, 0.88 - speedRatio * 0.24);
    const maxReactionSec = Math.max(0.84, 1.32 - speedRatio * 0.34);
    const gap = randRange(minReactionSec, maxReactionSec) * this.speed;

    // Occasionally drop a bonus flat coin line in longer gaps
    if (gap > 380 && Math.random() < 0.55) {
      const lineStart = spawnX + obstacleWidth + gap * 0.35;
      for (let i = 0; i < 3; i++) {
        this.coins.push({
          id: this.nextEntityId++,
          x: lineStart + i * 38,
          y: WORLD.GROUND_Y - 28,
          radius: 12,
          collected: false,
          phase: i * 0.4,
        });
      }
    }

    this.spawnDistanceRemaining = obstacleWidth + gap;
  }

  private spawnCoinArc(
    startX: number,
    baseY: number,
    count: number,
    spacing: number,
    arcHeight: number
  ): void {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const lift = Math.sin(t * Math.PI) * arcHeight;
      this.coins.push({
        id: this.nextEntityId++,
        x: startX + i * spacing,
        y: baseY - lift,
        radius: 12,
        collected: false,
        phase: i * 0.5,
      });
    }
  }

  private getPlayerHitbox(): WorldRect {
    const p = this.player;
    const h = p.sliding && p.grounded ? p.slideHeight : p.standHeight;
    return {
      x: p.x - p.width * 0.5 + PLAYER_DIMS.HITBOX_INSET_X,
      y: p.y - h + PLAYER_DIMS.HITBOX_INSET_TOP,
      width: p.width - PLAYER_DIMS.HITBOX_INSET_X * 2,
      height: h - PLAYER_DIMS.HITBOX_INSET_TOP - PLAYER_DIMS.HITBOX_INSET_BOTTOM,
    };
  }

  private getObstacleHitbox(obs: Obstacle): WorldRect {
    if (obs.kind === 'spikes') {
      return {
        x: obs.x + 8,
        y: obs.y + 8,
        width: Math.max(8, obs.width - 16),
        height: Math.max(8, obs.height - 10),
      };
    }
    if (obs.kind === 'barrier') {
      return {
        x: obs.x + 6,
        y: obs.y + 10,
        width: obs.width - 12,
        height: obs.height - 12,
      };
    }
    if (obs.kind === 'overhead') {
      return {
        x: obs.x + 5,
        y: obs.y + 4,
        width: obs.width - 10,
        height: obs.height - 6,
      };
    }
    // crate
    return {
      x: obs.x + 5,
      y: obs.y + 5,
      width: obs.width - 10,
      height: obs.height - 6,
    };
  }

  private checkCollisions(): void {
    const pBox = this.getPlayerHitbox();

    // Coins (generous pickup magnet feel)
    const coinPad = 8;
    const pCoinBox: WorldRect = {
      x: pBox.x - coinPad,
      y: pBox.y - coinPad,
      width: pBox.width + coinPad * 2,
      height: pBox.height + coinPad * 2,
    };

    for (const coin of this.coins) {
      if (coin.collected) continue;
      const cBox: WorldRect = {
        x: coin.x - coin.radius,
        y: coin.y - coin.radius,
        width: coin.radius * 2,
        height: coin.radius * 2,
      };
      if (rectsOverlap(pCoinBox, cBox)) {
        coin.collected = true;
        this.coinsCollected += 1;
        this.scoreFloat += SCORE_VALUES.COIN_POINTS;
        this.score = Math.floor(this.scoreFloat);
        this.audio.playCoin();
        this.spawnBurst(coin.x, coin.y, 10, PALETTE.amberCoin, 185, 'square');
        this.floatingTexts.push({
          x: coin.x,
          y: coin.y - 14,
          vy: -68,
          text: `+${SCORE_VALUES.COIN_POINTS}`,
          color: PALETTE.amberCoin,
          life: 0,
          maxLife: 0.65,
          scale: 0.95,
        });
      }
    }

    // Obstacles
    for (const obs of this.obstacles) {
      if (rectsOverlap(pBox, this.getObstacleHitbox(obs))) {
        this.triggerGameOver(obs.kind);
        return;
      }
    }
  }

  private checkHighScoreAndMilestones(): void {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewBest = true;
      this.saveHighScore(this.highScore);

      if (!this.hasCelebratedNewBest && this.score >= 100) {
        this.hasCelebratedNewBest = true;
        this.audio.playMilestone();
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 88,
          vy: -52,
          text: 'NEW BEST',
          color: PALETTE.cyanBright,
          life: 0,
          maxLife: 1.05,
          scale: 1.15,
        });
      }
    }

    if (this.score >= this.nextMilestone) {
      this.nextMilestone += SCORE_VALUES.MILESTONE_STEP;
      this.audio.playMilestone();
      this.flashColor = PALETTE.cyan;
      this.flashAlpha = 0.08;
      this.floatingTexts.push({
        x: this.worldWidth * 0.5,
        y: 120,
        vy: -36,
        text: `${this.score}`,
        color: PALETTE.cyanBright,
        life: 0,
        maxLife: 0.9,
        scale: 1.35,
      });
    }
  }

  private triggerGameOver(reason: ObstacleKind): void {
    this.player.dead = true;
    this.player.deathTime = 0;
    this.deathReason = reason;
    this.gameState = 'GAME_OVER';
    this.shakeIntensity = 14;
    this.flashColor = PALETTE.magenta;
    this.flashAlpha = 0.36;

    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewBest = true;
      this.saveHighScore(this.highScore);
    }

    this.audio.playCrash();

    // Shatter runner into bright cyan + magenta neon shards
    const centerY = this.player.y - (this.player.sliding ? 18 : 34);
    this.spawnBurst(this.player.x, centerY, 24, PALETTE.cyan, 360, 'shard');
    this.spawnBurst(this.player.x, centerY, 18, PALETTE.magenta, 310, 'shard');
    this.spawnBurst(this.player.x, centerY, 12, '#ffffff', 250, 'circle');

    this.emitHud();
  }

  private updateSpeedLines(dt: number): void {
    const intensity = clamp((this.speed - PHYSICS.BASE_SPEED - 60) / 420, 0, 1);
    if (intensity > 0 && Math.random() < dt * (6 + intensity * 22)) {
      this.speedLines.push({
        x: this.worldWidth + 20,
        y: randRange(40, WORLD.GROUND_Y - 12),
        length: randRange(45, 130) * (0.7 + intensity * 0.6),
        speedMul: randRange(1.45, 2.2),
        alpha: randRange(0.12, 0.32) * intensity,
        color: Math.random() < 0.65 ? PALETTE.cyanBright : PALETTE.magentaNeon,
      });
    }

    for (const line of this.speedLines) {
      line.x -= this.speed * line.speedMul * dt;
    }
    this.speedLines = this.speedLines.filter((l) => l.x + l.length > -40);
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    maxSpeed: number,
    shape: Particle['shape']
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = randRange(maxSpeed * 0.25, maxSpeed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (shape === 'shard' ? 90 : 40),
        size: shape === 'shard' ? randRange(5, 10) : randRange(2.8, 5.5),
        color,
        alpha: 0.95,
        life: 0,
        maxLife: randRange(0.28, shape === 'shard' ? 0.72 : 0.45),
        shape,
        rotation: Math.random() * Math.PI * 2,
        vRot: randRange(-10, 10),
        gravity: shape === 'shard' ? 780 : 380,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
  }

  private updateFloatingTexts(dt: number): void {
    for (const t of this.floatingTexts) {
      t.life += dt;
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
    this.floatingTexts = this.floatingTexts.filter((t) => t.life < t.maxLife);
  }

  private render(): void {
    const shakeX = this.shakeIntensity > 0.2 ? randRange(-this.shakeIntensity, this.shakeIntensity) : 0;
    const shakeY = this.shakeIntensity > 0.2 ? randRange(-this.shakeIntensity, this.shakeIntensity) : 0;

    renderFrame(
      this.ctx,
      {
        time: this.elapsedTime,
        worldWidth: this.worldWidth,
        speed: this.speed,
        roadOffset: this.roadOffset,
        shakeX,
        shakeY,
        flashAlpha: this.flashAlpha,
        flashColor: this.flashColor,
        stars: this.stars,
        skylineFar: this.skylineFar,
        skylineMid: this.skylineMid,
        skylineNear: this.skylineNear,
        lamps: this.lamps,
        obstacles: this.obstacles,
        coins: this.coins,
        particles: this.particles,
        floatingTexts: this.floatingTexts,
        speedLines: this.speedLines,
        player: this.player,
      },
      this.viewWidth,
      this.viewHeight
    );
  }

  private emitHud(): void {
    const speedMultiplier = Number((this.speed / PHYSICS.BASE_SPEED).toFixed(1));
    this.onHudUpdate({
      gameState: this.gameState,
      score: this.score,
      coins: this.coinsCollected,
      highScore: this.highScore,
      distance: Math.floor(this.distance),
      speedMultiplier,
      isNewBest: this.isNewBest,
      muted: this.audio.isMuted(),
      deathReason: this.deathReason,
    });
  }
}
