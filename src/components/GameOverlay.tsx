
import { Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import { HudSnapshot, ObstacleKind } from '../game/types';

interface GameOverlayProps {
  hud: HudSnapshot;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
}

const OBSTACLE_LABELS: Record<ObstacleKind, string> = {
  barrier: 'road barrier',
  crate: 'cargo crate',
  spikes: 'spike array',
  overhead: 'laser gate',
};

export function GameOverlay({
  hud,
  onStart,
  onResume,
  onRestart,
  onReturnToMenu,
}: GameOverlayProps) {
  if (hud.gameState === 'PLAYING') {
    return null;
  }

  if (hud.gameState === 'TITLE_MENU') {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center overflow-y-auto px-4 py-3 landscape:max-sm:py-2">
        <div className="animate-overlay-in pointer-events-auto flex w-full max-w-md flex-col items-center text-center landscape:max-sm:max-w-xl">
          <h1 className="neon-title text-5xl font-extrabold tracking-tight text-white sm:text-6xl landscape:max-sm:text-4xl">
            NEON DASH
          </h1>

          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300 sm:text-base landscape:max-sm:mt-1 landscape:max-sm:max-w-xl landscape:max-sm:text-xs">
            Sprint across the skyline. Jump barriers, slide beneath laser gates, and collect coins as the city speeds up.
          </p>

          <button
            type="button"
            onClick={onStart}
            className="neon-btn-primary mt-8 inline-flex h-12 min-w-[196px] items-center justify-center gap-2.5 rounded-lg bg-cyan-400 px-7 text-sm font-bold tracking-wide text-[#050816] transition-all duration-150 hover:bg-cyan-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 whitespace-nowrap shrink-0 cursor-pointer landscape:max-sm:mt-4 landscape:max-sm:h-10 landscape:max-sm:min-w-[170px]"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Game
          </button>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-300/90 landscape:max-sm:mt-3 landscape:max-sm:gap-x-3 landscape:max-sm:text-[10px]">
            <span>
              <kbd className="mr-1.5 rounded border border-cyan-400/35 bg-[#0b1233]/80 px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
                Space
              </kbd>
              or
              <kbd className="mx-1.5 rounded border border-cyan-400/35 bg-[#0b1233]/80 px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
                ↑
              </kbd>
              Jump
            </span>

            <span aria-hidden="true" className="text-slate-500">·</span>

            <span>
              <kbd className="mr-1.5 rounded border border-fuchsia-400/35 bg-[#0b1233]/80 px-1.5 py-0.5 font-mono text-[11px] text-fuchsia-200">
                ↓
              </kbd>
              Slide
            </span>

            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Swipe on mobile</span>
          </div>

          {hud.highScore > 0 && (
            <p className="mt-4 flex items-center gap-1.5 text-xs text-fuchsia-200/90 sm:hidden landscape:max-sm:mt-2">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              High score:
              <span className="font-mono font-bold tabular-nums">
                {hud.highScore.toLocaleString()}
              </span>
            </p>
          )}
        </div>
      </div>
    );
  }

  if (hud.gameState === 'PAUSED') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#040614]/65 px-4 py-3 backdrop-blur-sm">
        <div className="neon-panel animate-overlay-in flex w-full max-w-sm flex-col items-center rounded-xl p-6 text-center sm:p-7 landscape:max-sm:max-w-md landscape:max-sm:p-3">
          <Pause className="h-8 w-8 text-cyan-300 landscape:max-sm:h-6 landscape:max-sm:w-6" />

          <h2 className="font-display mt-3 text-3xl font-bold tracking-tight text-white landscape:max-sm:mt-1 landscape:max-sm:text-2xl">
            Paused
          </h2>

          <p className="mt-1.5 text-xs text-slate-300 landscape:max-sm:mt-1">
            Score <span className="font-mono font-semibold text-white tabular-nums">{hud.score.toLocaleString()}</span>
            <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
            Coins <span className="font-mono font-semibold text-amber-300 tabular-nums">{hud.coins.toLocaleString()}</span>
          </p>

          <div className="mt-6 flex w-full flex-col gap-2.5 landscape:max-sm:mt-3 landscape:max-sm:gap-1.5">
            <button
              type="button"
              onClick={onResume}
              className="neon-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 text-sm font-bold text-[#050816] transition-all duration-150 hover:bg-cyan-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 whitespace-nowrap shrink-0 cursor-pointer landscape:max-sm:h-9"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/25 bg-white/5 px-5 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:border-cyan-300/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0 cursor-pointer landscape:max-sm:h-9"
            >
              <RotateCcw className="h-4 w-4" />
              Restart
            </button>

            <button
              type="button"
              onClick={onReturnToMenu}
              className="inline-flex h-10 w-full items-center justify-center rounded-lg px-5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0 cursor-pointer landscape:max-sm:h-8"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // GAME_OVER
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#040614]/70 px-4 py-3 backdrop-blur-sm">
      <div className="neon-panel animate-overlay-in flex w-full max-w-sm flex-col items-center rounded-xl p-6 text-center sm:p-7 landscape:max-sm:max-w-md landscape:max-sm:p-3">
        {hud.isNewBest && (
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-300 landscape:max-sm:mb-1">
            <Trophy className="h-3.5 w-3.5" />
            New high score
          </div>
        )}

        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white landscape:max-sm:text-2xl">
          Game Over
        </h2>

        {hud.deathReason && (
          <p className="mt-1.5 text-xs text-slate-400 landscape:max-sm:mt-1">
            Hit a {OBSTACLE_LABELS[hud.deathReason]}
          </p>
        )}

        <dl className="mt-6 grid w-full grid-cols-3 gap-3 border-y border-white/10 py-4 landscape:max-sm:mt-3 landscape:max-sm:gap-2 landscape:max-sm:py-2">
          <div className="flex flex-col items-center">
            <dt className="text-[11px] font-medium text-cyan-300/80">Score</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-white tabular-nums landscape:max-sm:text-lg">
              {hud.score.toLocaleString()}
            </dd>
          </div>

          <div className="flex flex-col items-center">
            <dt className="text-[11px] font-medium text-amber-300/80">Coins</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-amber-300 tabular-nums landscape:max-sm:text-lg">
              {hud.coins.toLocaleString()}
            </dd>
          </div>

          <div className="flex flex-col items-center">
            <dt className="text-[11px] font-medium text-fuchsia-300/80">Best</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-fuchsia-200 tabular-nums landscape:max-sm:text-lg">
              {hud.highScore.toLocaleString()}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-xs text-slate-400 landscape:max-sm:mt-2">
          Distance <span className="ml-1 font-mono font-semibold text-slate-200 tabular-nums">{hud.distance.toLocaleString()} m</span>
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          Top speed <span className="ml-1 font-mono font-semibold text-cyan-200 tabular-nums">{hud.speedMultiplier.toFixed(1)}x</span>
        </p>

        <div className="mt-6 flex w-full flex-col gap-2.5 landscape:max-sm:mt-3 landscape:max-sm:gap-1.5">
          <button
            type="button"
            onClick={onRestart}
            className="neon-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 text-sm font-bold text-[#050816] transition-all duration-150 hover:bg-cyan-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 whitespace-nowrap shrink-0 cursor-pointer landscape:max-sm:h-9"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg px-5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 whitespace-nowrap shrink-0 cursor-pointer landscape:max-sm:h-8"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
