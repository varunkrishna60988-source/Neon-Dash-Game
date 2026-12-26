import { PALETTE, WORLD } from './constants';
import {
  CityBuilding,
  Coin,
  FloatingText,
  Obstacle,
  Particle,
  Player,
  SpeedLine,
  Star,
  StreetLamp,
} from './types';

export interface RenderContextState {
  time: number;
  worldWidth: number;
  speed: number;
  roadOffset: number;
  shakeX: number;
  shakeY: number;
  flashAlpha: number;
  flashColor: string;
  stars: Star[];
  skylineFar: CityBuilding[];
  skylineMid: CityBuilding[];
  skylineNear: CityBuilding[];
  lamps: StreetLamp[];
  obstacles: Obstacle[];
  coins: Coin[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  speedLines: SpeedLine[];
  player: Player;
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  viewWidth: number,
  viewHeight: number
): void {
  const scale = viewHeight / WORLD.HEIGHT;
  const worldWidth = state.worldWidth;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(state.shakeX, state.shakeY);

  // Overscan margins for screen shake
  drawSkyAndSun(ctx, worldWidth, state.time, state.stars);
  drawCityLayer(ctx, state.skylineFar, worldWidth, WORLD.GROUND_Y - 12, '#0b102d', 0.42, state.time, false);
  drawAtmosphericBand(ctx, worldWidth, WORLD.GROUND_Y - 140, 145, 'rgba(139, 92, 246, 0.14)');
  drawCityLayer(ctx, state.skylineMid, worldWidth, WORLD.GROUND_Y - 6, '#090d26', 0.72, state.time, true);
  drawAtmosphericBand(ctx, worldWidth, WORLD.GROUND_Y - 95, 100, 'rgba(217, 70, 239, 0.12)');
  drawCityLayer(ctx, state.skylineNear, worldWidth, WORLD.GROUND_Y, '#060a1e', 0.96, state.time, true);

  // Background deck lamps
  drawStreetLamps(ctx, state.lamps, worldWidth);

  // Highway / cyber deck
  drawRoad(ctx, worldWidth, state.roadOffset, state.speed, state.time);

  // Reflections of coins and player on the wet neon deck
  drawGroundReflections(ctx, state.coins, state.obstacles, state.player, state.time);

  // High-speed wind lines
  drawSpeedLines(ctx, state.speedLines);

  // Collectibles
  for (const coin of state.coins) {
    if (!coin.collected) {
      drawCoin(ctx, coin, state.time);
    }
  }

  // Obstacles
  for (const obs of state.obstacles) {
    drawObstacle(ctx, obs, state.time);
  }

  // Player runner
  drawPlayer(ctx, state.player, state.speed, state.time);

  // Particles
  drawParticles(ctx, state.particles);

  // Floating score popups
  drawFloatingTexts(ctx, state.floatingTexts);

  // Subtle top/bottom vignette for HUD legibility
  drawVignette(ctx, worldWidth, WORLD.HEIGHT);

  // Impact / milestone screen flash
  if (state.flashAlpha > 0.004) {
    ctx.save();
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillStyle = state.flashColor;
    ctx.fillRect(-40, -40, worldWidth + 80, WORLD.HEIGHT + 80);
    ctx.restore();
  }

  ctx.restore();

  // Safety clear if viewport aspect produced tiny subpixel rounding
  void viewWidth;
}

function drawSkyAndSun(
  ctx: CanvasRenderingContext2D,
  worldWidth: number,
  time: number,
  stars: Star[]
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD.GROUND_Y);
  skyGrad.addColorStop(0, PALETTE.skyTop);
  skyGrad.addColorStop(0.42, PALETTE.skyMid);
  skyGrad.addColorStop(0.78, '#191142');
  skyGrad.addColorStop(1, '#31154e');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-32, -32, worldWidth + 64, WORLD.GROUND_Y + 40);

  // Twinkling stars
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * star.twinkleSpeed + star.phase);
    ctx.globalAlpha = star.alpha * twinkle;
    ctx.fillStyle = star.radius > 1.3 ? '#a5f3fc' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ambient nebula glows
  const leftGlow = ctx.createRadialGradient(
    worldWidth * 0.2,
    WORLD.GROUND_Y * 0.35,
    10,
    worldWidth * 0.2,
    WORLD.GROUND_Y * 0.35,
    300
  );
  leftGlow.addColorStop(0, 'rgba(34, 211, 238, 0.12)');
  leftGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, worldWidth, WORLD.GROUND_Y);

  // Synthwave horizon sun
  const sunX = worldWidth * 0.62;
  const sunY = WORLD.GROUND_Y - 118;
  const sunR = 112;

  const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.6);
  halo.addColorStop(0, 'rgba(232, 121, 249, 0.36)');
  halo.addColorStop(0.42, 'rgba(168, 85, 247, 0.16)');
  halo.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.clip();

  const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
  sunGrad.addColorStop(0, '#fef08a');
  sunGrad.addColorStop(0.32, '#fb7185');
  sunGrad.addColorStop(0.68, '#e879f9');
  sunGrad.addColorStop(1, '#6366f1');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

  // Classic crisp scanline cuts across lower half of sun
  ctx.fillStyle = '#1b1144';
  const stripes = [
    { yOff: 18, h: 4 },
    { yOff: 33, h: 6 },
    { yOff: 50, h: 8 },
    { yOff: 69, h: 11 },
    { yOff: 90, h: 15 },
  ];
  for (const s of stripes) {
    ctx.fillRect(sunX - sunR - 2, sunY + s.yOff, sunR * 2 + 4, s.h);
  }
  ctx.restore();
}

function drawAtmosphericBand(
  ctx: CanvasRenderingContext2D,
  worldWidth: number,
  topY: number,
  height: number,
  color: string
): void {
  const grad = ctx.createLinearGradient(0, topY, 0, topY + height);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.65, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, worldWidth, height);
}

function drawCityLayer(
  ctx: CanvasRenderingContext2D,
  buildings: CityBuilding[],
  worldWidth: number,
  baseY: number,
  fillColor: string,
  windowAlpha: number,
  time: number,
  drawTrim: boolean
): void {
  for (const b of buildings) {
    if (b.x + b.width < -20 || b.x > worldWidth + 20) continue;
    const topY = baseY - b.height;

    ctx.fillStyle = fillColor;
    ctx.beginPath();
    if (b.roofStyle === 'slant') {
      ctx.moveTo(b.x, baseY);
      ctx.lineTo(b.x, topY + 18);
      ctx.lineTo(b.x + b.width, topY);
      ctx.lineTo(b.x + b.width, baseY);
    } else if (b.roofStyle === 'stepped') {
      const inset = b.width * 0.2;
      ctx.moveTo(b.x, baseY);
      ctx.lineTo(b.x, topY + 16);
      ctx.lineTo(b.x + inset, topY + 16);
      ctx.lineTo(b.x + inset, topY);
      ctx.lineTo(b.x + b.width - inset, topY);
      ctx.lineTo(b.x + b.width - inset, topY + 16);
      ctx.lineTo(b.x + b.width, topY + 16);
      ctx.lineTo(b.x + b.width, baseY);
    } else if (b.roofStyle === 'dome') {
      ctx.moveTo(b.x, baseY);
      ctx.lineTo(b.x, topY + 20);
      ctx.quadraticCurveTo(b.x + b.width * 0.5, topY - 12, b.x + b.width, topY + 20);
      ctx.lineTo(b.x + b.width, baseY);
    } else {
      ctx.rect(b.x, topY, b.width, b.height);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle vertical rim edge on foreground buildings
    if (drawTrim) {
      ctx.strokeStyle = b.accentColor;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(b.x + 1, topY + (b.roofStyle === 'slant' ? 18 : 2));
      ctx.lineTo(b.x + b.width - 1, topY + (b.roofStyle === 'slant' ? 0 : 2));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Antenna spire with blinking beacon
    if (b.roofStyle === 'antenna') {
      const ax = b.x + b.width * 0.5;
      ctx.strokeStyle = fillColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, topY);
      ctx.lineTo(ax, topY - 26);
      ctx.stroke();

      const blink = 0.45 + 0.55 * Math.sin(time * 3.5 + b.x * 0.05);
      ctx.fillStyle = PALETTE.magenta;
      ctx.globalAlpha = blink;
      ctx.beginPath();
      ctx.arc(ax, topY - 27, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Rooftop neon bar sign
    if (b.signColor && b.signWidth) {
      const sx = b.x + (b.width - b.signWidth) * 0.5;
      const sy = topY + 8;
      ctx.save();
      ctx.fillStyle = b.signColor;
      ctx.globalAlpha = 0.72;
      ctx.shadowColor = b.signColor;
      ctx.shadowBlur = 10;
      ctx.fillRect(sx, sy, b.signWidth, 3);
      ctx.restore();
    }

    // Lit window matrix
    ctx.save();
    ctx.globalAlpha = windowAlpha;
    for (const w of b.windows) {
      if (!w.lit) continue;
      ctx.fillStyle = w.color;
      ctx.fillRect(b.x + w.rx, topY + w.ry, w.rw, w.rh);
    }
    ctx.restore();
  }
}

function drawStreetLamps(
  ctx: CanvasRenderingContext2D,
  lamps: StreetLamp[],
  worldWidth: number
): void {
  for (const lamp of lamps) {
    if (lamp.x < -40 || lamp.x > worldWidth + 40) continue;
    const baseY = WORLD.GROUND_Y;
    const topY = baseY - lamp.height;

    ctx.strokeStyle = 'rgba(30, 41, 82, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lamp.x, baseY);
    ctx.lineTo(lamp.x, topY);
    ctx.lineTo(lamp.x + 14, topY + 3);
    ctx.stroke();

    // Soft downward light cone
    const cone = ctx.createRadialGradient(lamp.x + 14, topY + 4, 2, lamp.x + 14, topY + 4, 52);
    cone.addColorStop(0, 'rgba(34, 211, 238, 0.36)');
    cone.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(lamp.x + 14, topY + 4, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(lamp.x + 9, topY + 2, 10, 3);
  }
}

function drawRoad(
  ctx: CanvasRenderingContext2D,
  worldWidth: number,
  roadOffset: number,
  speed: number,
  time: number
): void {
  const groundY = WORLD.GROUND_Y;
  const roadH = WORLD.HEIGHT - groundY + 40;

  // Deck fill
  const roadGrad = ctx.createLinearGradient(0, groundY, 0, WORLD.HEIGHT);
  roadGrad.addColorStop(0, '#10183a');
  roadGrad.addColorStop(0.28, '#0b1029');
  roadGrad.addColorStop(1, '#050816');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(-32, groundY, worldWidth + 64, roadH);

  // Perspective horizontal deck lines
  const rows = [8, 22, 42, 68, 98];
  for (let i = 0; i < rows.length; i++) {
    const ly = groundY + rows[i];
    ctx.strokeStyle = i === 0 ? 'rgba(232, 121, 249, 0.42)' : `rgba(34, 211, 238, ${0.14 + i * 0.045})`;
    ctx.lineWidth = i === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(-32, ly);
    ctx.lineTo(worldWidth + 32, ly);
    ctx.stroke();
  }

  // Scrolling angled vertical deck grid lines
  const spacing = 84;
  const offset = roadOffset % spacing;
  const skew = 76;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.24)';
  ctx.lineWidth = 1.25;
  for (let x = -spacing - offset; x < worldWidth + spacing * 2; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x - skew, WORLD.HEIGHT + 24);
    ctx.stroke();
  }

  // Neon cyan center speed dashes
  const dashSpacing = 120;
  const dashOff = (roadOffset * 1.15) % dashSpacing;
  const pulse = 0.72 + 0.28 * Math.sin(time * 6);
  ctx.fillStyle = `rgba(34, 211, 238, ${0.42 * pulse})`;
  for (let x = -dashSpacing - dashOff; x < worldWidth + dashSpacing; x += dashSpacing) {
    const len = 34 + Math.min(24, (speed - 430) * 0.05);
    ctx.fillRect(x, groundY + 30, len, 3);
  }

  // Glowing top rail edge
  ctx.save();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-32, groundY);
  ctx.lineTo(worldWidth + 32, groundY);
  ctx.stroke();

  // Secondary crisp white core
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-32, groundY);
  ctx.lineTo(worldWidth + 32, groundY);
  ctx.stroke();
  ctx.restore();

  // Lower deck accent strip
  ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
  ctx.fillRect(-32, groundY + 6, worldWidth + 64, 2);
}

function drawGroundReflections(
  ctx: CanvasRenderingContext2D,
  coins: Coin[],
  obstacles: Obstacle[],
  player: Player,
  time: number
): void {
  const groundY = WORLD.GROUND_Y;

  // Player contact shadow
  const jumpHeight = Math.max(0, groundY - player.y);
  const shadowScale = Math.max(0.32, 1 - jumpHeight / 210);
  const shadowAlpha = Math.max(0.18, 0.58 - jumpHeight / 260);
  ctx.save();
  ctx.globalAlpha = shadowAlpha;
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.ellipse(
    player.x,
    groundY + 5,
    (player.sliding ? 30 : 20) * shadowScale,
    5.5 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Subtle cyan reflection glow directly under runner
  const pRefl = ctx.createRadialGradient(
    player.x,
    groundY + 5,
    2,
    player.x,
    groundY + 5,
    38 * shadowScale
  );
  pRefl.addColorStop(0, 'rgba(34, 211, 238, 0.34)');
  pRefl.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = pRefl;
  ctx.fillRect(player.x - 42, groundY + 1, 84, 16);
  ctx.restore();

  // Coin reflections
  for (const c of coins) {
    if (c.collected) continue;
    const dist = Math.max(0, groundY - c.y);
    if (dist > 190) continue;
    const alpha = Math.max(0.06, 0.24 - dist / 850);
    ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(c.x, groundY + 5, 11, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Obstacle neon ground bounce
  for (const obs of obstacles) {
    const cx = obs.x + obs.width * 0.5;
    const color =
      obs.kind === 'crate'
        ? 'rgba(168, 85, 247, 0.25)'
        : obs.kind === 'overhead'
          ? 'rgba(34, 211, 238, 0.16)'
          : 'rgba(244, 63, 142, 0.3)';
    const pulse = 0.85 + 0.15 * Math.sin(time * 7 + obs.pulseOffset);
    ctx.save();
    ctx.globalAlpha = pulse;
    const grad = ctx.createRadialGradient(cx, groundY + 4, 4, cx, groundY + 4, obs.width * 0.78 + 16);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(obs.x - 24, groundY, obs.width + 48, 20);
    ctx.restore();
  }
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, lines: SpeedLine[]): void {
  if (lines.length === 0) return;
  ctx.save();
  for (const line of lines) {
    ctx.globalAlpha = line.alpha;
    ctx.strokeStyle = line.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(line.x, line.y);
    ctx.lineTo(line.x + line.length, line.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoin(ctx: CanvasRenderingContext2D, coin: Coin, time: number): void {
  const bob = Math.sin(time * 5 + coin.phase) * 4.5;
  const cx = coin.x;
  const cy = coin.y + bob;
  const spin = Math.cos(time * 4.6 + coin.phase);
  const rx = Math.max(3.5, Math.abs(spin) * coin.radius);
  const ry = coin.radius;

  ctx.save();
  // Soft outer glow
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, coin.radius * 2.15);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
  glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.16)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, coin.radius * 2.15, 0, Math.PI * 2);
  ctx.fill();

  // Coin body
  ctx.fillStyle = PALETTE.goldEdge;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  const innerGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  innerGrad.addColorStop(0, '#fef9c3');
  innerGrad.addColorStop(0.5, '#facc15');
  innerGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(2, rx - 2.2), ry - 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Center neon diamond core
  if (Math.abs(spin) > 0.35) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5.5);
    ctx.lineTo(cx + 3.2 * Math.abs(spin), cy);
    ctx.lineTo(cx, cy + 5.5);
    ctx.lineTo(cx - 3.2 * Math.abs(spin), cy);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle rim highlight
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
  switch (obs.kind) {
    case 'barrier':
      drawBarrier(ctx, obs, time);
      break;
    case 'crate':
      drawCrate(ctx, obs);
      break;
    case 'spikes':
      drawSpikes(ctx, obs, time);
      break;
    case 'overhead':
      drawOverheadGate(ctx, obs, time);
      break;
  }
}

function drawBarrier(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
  const { x, y, width, height } = obs;
  const pulse = 0.72 + 0.28 * Math.sin(time * 9 + obs.pulseOffset);

  ctx.save();
  // Legs / support struts
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 6, y + 10, 6, height - 10);
  ctx.fillRect(x + width - 12, y + 10, 6, height - 10);

  // Base feet pads
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 1, y + height - 6, 16, 6);
  ctx.fillRect(x + width - 17, y + height - 6, 16, 6);

  // Main slanted hazard board
  const boardH = 22;
  const boardY = y + 8;
  ctx.fillStyle = '#1e1038';
  ctx.fillRect(x, boardY, width, boardH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, boardY, width, boardH);
  ctx.clip();

  // Diagonal magenta neon warning stripes
  ctx.fillStyle = PALETTE.magenta;
  for (let sx = -20; sx < width + 24; sx += 16) {
    ctx.beginPath();
    ctx.moveTo(x + sx, boardY + boardH);
    ctx.lineTo(x + sx + 8, boardY + boardH);
    ctx.lineTo(x + sx + 17, boardY);
    ctx.lineTo(x + sx + 9, boardY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Board outline glow
  ctx.strokeStyle = PALETTE.magenta;
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, boardY, width, boardH);

  // Twin top beacon strobes
  ctx.fillStyle = `rgba(255, 190, 220, ${pulse})`;
  ctx.shadowColor = '#f43f8e';
  ctx.shadowBlur = 14 * pulse;
  ctx.beginPath();
  ctx.arc(x + 9, y + 4, 4.5, 0, Math.PI * 2);
  ctx.arc(x + width - 9, y + 4, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCrate(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
  const count = Math.max(1, obs.variant);
  const unitH = obs.height / count;

  for (let i = 0; i < count; i++) {
    const cy = obs.y + i * unitH;
    const cx = obs.x;
    const w = obs.width;
    const h = unitH - (i < count - 1 ? 1 : 0);

    ctx.save();
    // Armored body
    const bodyGrad = ctx.createLinearGradient(cx, cy, cx + w, cy + h);
    bodyGrad.addColorStop(0, '#20164a');
    bodyGrad.addColorStop(1, '#100c29');
    ctx.fillStyle = bodyGrad;
    roundRectPath(ctx, cx, cy, w, h, 4);
    ctx.fill();

    // Inner recessed panel
    ctx.fillStyle = '#0a081d';
    roundRectPath(ctx, cx + 6, cy + 6, w - 12, h - 12, 2);
    ctx.fill();

    // Glowing diagonal X brace
    ctx.strokeStyle = PALETTE.purple;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 8);
    ctx.lineTo(cx + w - 8, cy + h - 8);
    ctx.moveTo(cx + w - 8, cy + 8);
    ctx.lineTo(cx + 8, cy + h - 8);
    ctx.stroke();

    // Center lock diamond
    ctx.fillStyle = '#e879f9';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx + w * 0.5, cy + h * 0.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer neon trim
    ctx.strokeStyle = '#c084fc';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    roundRectPath(ctx, cx + 0.5, cy + 0.5, w - 1, h - 1, 4);
    ctx.stroke();

    // Top bright highlight edge
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 5, cy + 1.5);
    ctx.lineTo(cx + w - 5, cy + 1.5);
    ctx.stroke();

    ctx.restore();
  }
}

function drawSpikes(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
  const count = Math.max(2, obs.variant);
  const spikeW = obs.width / count;
  const baseY = obs.y + obs.height;
  const flicker = 0.85 + 0.15 * Math.sin(time * 14 + obs.pulseOffset);

  ctx.save();
  // Base energized rail
  ctx.fillStyle = '#1e1038';
  ctx.fillRect(obs.x - 2, baseY - 6, obs.width + 4, 6);

  for (let i = 0; i < count; i++) {
    const sx = obs.x + i * spikeW;
    const midX = sx + spikeW * 0.5;
    const tipY = obs.y + (i % 2 === 1 ? 3 : 0);

    // Outer neon spike triangle
    const grad = ctx.createLinearGradient(midX, tipY, midX, baseY - 4);
    grad.addColorStop(0, '#ffe4e6');
    grad.addColorStop(0.32, PALETTE.magenta);
    grad.addColorStop(1, '#581c87');

    ctx.fillStyle = grad;
    ctx.shadowColor = PALETTE.magenta;
    ctx.shadowBlur = 12 * flicker;
    ctx.beginPath();
    ctx.moveTo(sx + 1, baseY - 5);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(sx + spikeW - 1, baseY - 5);
    ctx.closePath();
    ctx.fill();

    // Inner bright ridge
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(midX, tipY + 2);
    ctx.lineTo(midX - 1, baseY - 6);
    ctx.stroke();
  }

  // Base glowing trim
  ctx.strokeStyle = PALETTE.magentaNeon;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(obs.x - 2, baseY - 5);
  ctx.lineTo(obs.x + obs.width + 2, baseY - 5);
  ctx.stroke();

  ctx.restore();
}

function drawOverheadGate(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
  const { x, y, width, height } = obs;
  const bottomY = y + height;
  const pulse = 0.75 + 0.25 * Math.sin(time * 8 + obs.pulseOffset);

  ctx.save();
  // Vertical suspension struts extending softly toward the sky
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + 8, Math.max(0, y - 160));
  ctx.moveTo(x + width - 8, y);
  ctx.lineTo(x + width - 8, Math.max(0, y - 160));
  ctx.stroke();

  // Main overhead beam body
  const beamGrad = ctx.createLinearGradient(x, y, x, bottomY);
  beamGrad.addColorStop(0, '#12183a');
  beamGrad.addColorStop(1, '#3b0a3e');
  ctx.fillStyle = beamGrad;
  roundRectPath(ctx, x, y, width, height, 6);
  ctx.fill();

  // Hazard chevrons inside beam
  ctx.save();
  roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(244, 63, 142, 0.78)';
  for (let sx = -16; sx < width + 20; sx += 20) {
    ctx.beginPath();
    ctx.moveTo(x + sx, bottomY);
    ctx.lineTo(x + sx + 10, bottomY);
    ctx.lineTo(x + sx + 22, y);
    ctx.lineTo(x + sx + 12, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Intense magenta laser bottom bar indicating "DO NOT HIT HEAD"
  ctx.strokeStyle = '#ff6b9d';
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 16 * pulse;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x - 2, bottomY);
  ctx.lineTo(x + width + 2, bottomY);
  ctx.stroke();

  // Outer sleek frame
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(244, 63, 142, 0.85)';
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, x, y, width, height, 6);
  ctx.stroke();

  // Subtle cyan downward slide indicator chevron in clear corridor below
  const chevronBounce = Math.sin(time * 7) * 3;
  const cx = x + width * 0.5;
  const cy = bottomY + 14 + chevronBounce;
  ctx.strokeStyle = `rgba(34, 211, 238, ${0.52 * pulse})`;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy);
  ctx.lineTo(cx, cy + 7);
  ctx.lineTo(cx + 8, cy);
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: Player,
  speed: number,
  time: number
): void {
  if (player.dead && player.deathTime > 0.12) {
    // Player shattered into glowing particles on crash
    return;
  }

  // Flowing neon scarf trail behind runner
  if (player.scarf.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer glow ribbon
    ctx.strokeStyle = PALETTE.magentaNeon;
    ctx.shadowColor = PALETTE.magentaNeon;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(player.scarf[0].x, player.scarf[0].y);
    for (let i = 1; i < player.scarf.length; i++) {
      ctx.lineTo(player.scarf[i].x, player.scarf[i].y);
    }
    ctx.stroke();

    // Bright cyan inner core
    ctx.shadowBlur = 0;
    ctx.strokeStyle = PALETTE.cyanBright;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(player.scarf[0].x, player.scarf[0].y);
    for (let i = 1; i < player.scarf.length; i++) {
      ctx.lineTo(player.scarf[i].x, player.scarf[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(player.squashX, player.squashY);

  if (player.sliding && player.grounded) {
    drawPlayerSlide(ctx);
  } else if (!player.grounded) {
    drawPlayerJump(ctx, player.vy);
  } else {
    drawPlayerRun(ctx, player.runCycle, speed, time);
  }

  ctx.restore();
}

function drawPlayerRun(
  ctx: CanvasRenderingContext2D,
  runCycle: number,
  speed: number,
  time: number
): void {
  const stride = Math.sin(runCycle);
  const strideOpp = Math.sin(runCycle + Math.PI);
  const bob = Math.abs(Math.cos(runCycle)) * 4.5;
  const lean = 0.24 + Math.min(0.14, (speed - 430) * 0.00025);

  ctx.save();
  ctx.translate(0, -bob);

  // Back leg
  drawLimb(ctx, -2, -26, -2 + strideOpp * 15, -13, -4 + strideOpp * 22, -2, '#1e293b', '#a855f7', 5.8);
  // Back arm
  drawLimb(ctx, 2, -44, 2 + stride * 12, -33, 6 + stride * 16, -24, '#1e293b', '#a855f7', 4.6);

  // Torso (tilted forward)
  ctx.save();
  ctx.translate(0, -28);
  ctx.rotate(lean);

  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2;
  roundRectPath(ctx, -9, -22, 18, 24, 6);
  ctx.fill();
  ctx.stroke();

  // Chest energy stripe
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.cyanBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -17);
  ctx.lineTo(4, -5);
  ctx.stroke();

  // Head + helmet
  ctx.fillStyle = '#0c1229';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1, -30, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing visor
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#67e8f9';
  roundRectPath(ctx, 2, -34, 10.5, 5.5, 2.5);
  ctx.fill();
  ctx.restore();

  // Front leg
  drawLimb(ctx, 2, -26, 2 + stride * 16, -13, 4 + stride * 23, -2, '#0f172a', PALETTE.cyan, 6.2);
  // Front arm
  drawLimb(ctx, 4, -44, 4 + strideOpp * 13, -33, 9 + strideOpp * 17, -23, '#0f172a', PALETTE.cyan, 5);

  ctx.restore();
  void time;
}

function drawPlayerJump(ctx: CanvasRenderingContext2D, vy: number): void {
  const goingUp = vy < 0;
  const tilt = goingUp ? -0.12 : 0.16;

  ctx.save();
  ctx.translate(0, -4);
  ctx.rotate(tilt);

  // Back tucked leg
  drawLimb(ctx, -3, -24, 9, -18, 2, -6, '#1e293b', '#a855f7', 5.8);
  // Back arm raised
  drawLimb(ctx, 0, -44, -10, -52, -16, -42, '#1e293b', '#a855f7', 4.6);

  // Torso
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2;
  roundRectPath(ctx, -9, -49, 18, 25, 6);
  ctx.fill();
  ctx.stroke();

  // Chest stripe
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.cyanBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -44);
  ctx.lineTo(4, -31);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#0c1229';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(2, -57, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor
  ctx.fillStyle = '#a5f3fc';
  roundRectPath(ctx, 3, -61, 10.5, 5.5, 2.5);
  ctx.fill();

  // Front bent leg
  drawLimb(ctx, 2, -24, 15, -19, 8, -4, '#0f172a', PALETTE.cyan, 6.2);
  // Front arm pumping
  drawLimb(ctx, 4, -44, 16, -49, 20, -39, '#0f172a', PALETTE.cyan, 5);

  // Small hover thruster glow under boots
  const boost = ctx.createRadialGradient(5, -2, 1, 5, -2, 15);
  boost.addColorStop(0, 'rgba(34, 211, 238, 0.65)');
  boost.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = boost;
  ctx.beginPath();
  ctx.arc(5, -2, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlayerSlide(ctx: CanvasRenderingContext2D): void {
  ctx.save();

  // Trailing arm bracing back
  drawLimb(ctx, -16, -15, -25, -8, -28, -2, '#1e293b', '#a855f7', 5);

  // Extended front sliding leg
  drawLimb(ctx, 0, -9, 14, -7, 26, -3, '#0f172a', PALETTE.cyan, 6.5);
  // Tucked knee leg
  drawLimb(ctx, -4, -10, 6, -15, 16, -5, '#1e293b', '#a855f7', 5.8);

  // Reclined torso
  ctx.save();
  ctx.translate(-8, -14);
  ctx.rotate(-0.98);
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2;
  roundRectPath(ctx, -8, -18, 16, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Low helmet head
  ctx.fillStyle = '#0c1229';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-18, -21, 9.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor angled forward
  ctx.fillStyle = '#67e8f9';
  roundRectPath(ctx, -17, -25, 10, 5, 2.2);
  ctx.fill();

  // Heel spark flash
  ctx.shadowColor = '#f43f8e';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(26, -2, 3.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fill: string,
  accent: string,
  thickness: number
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Neon rim
  ctx.strokeStyle = accent;
  ctx.lineWidth = thickness + 2.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Dark inner suit core
  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness - 0.6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const ratio = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = p.alpha * ratio;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = p.color;

    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (0.4 + 0.6 * ratio), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'square') {
      const s = p.size * (0.5 + 0.5 * ratio);
      ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
    } else if (p.shape === 'line') {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(p.size, 0);
      ctx.stroke();
    } else {
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.8, s * 0.6);
      ctx.lineTo(-s * 0.7, s * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  for (const t of texts) {
    const ratio = Math.max(0, 1 - t.life / t.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.45);
    ctx.font = `700 ${Math.round(16 * t.scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#050816';
    ctx.fillText(t.text, t.x + 1.5, t.y + 1.5);
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 10;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }
}

function drawVignette(ctx: CanvasRenderingContext2D, worldWidth: number, height: number): void {
  const top = ctx.createLinearGradient(0, 0, 0, 96);
  top.addColorStop(0, 'rgba(5, 8, 22, 0.58)');
  top.addColorStop(1, 'rgba(5, 8, 22, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, worldWidth, 96);

  const bottom = ctx.createLinearGradient(0, height - 60, 0, height);
  bottom.addColorStop(0, 'rgba(5, 8, 22, 0)');
  bottom.addColorStop(1, 'rgba(5, 8, 22, 0.45)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, height - 60, worldWidth, 60);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
