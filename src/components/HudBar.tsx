
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface HudBarProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

export function HudBar({ hud, onTogglePause, onToggleMute }: HudBarProps) {
  const showCounters =
    hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-2 sm:gap-4 sm:px-6 sm:pt-5 landscape:max-sm:px-4 landscape:max-sm:pt-2">

      <div className="flex min-w-0 items-center gap-3 sm:gap-6">
        {showCounters ? (
          <div className="flex items-baseline gap-3 sm:gap-7 landscape:max-sm:gap-4">

            <div className="flex flex-col">
              <span className="text-[10px] font-medium tracking-wider text-cyan-300/75 sm:text-[11px]">
                Score
              </span>
              <span className="font-mono text-lg font-bold leading-tight text-white tabular-nums sm:text-2xl">
                {hud.score.toLocaleString()}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] font-medium tracking-wider text-amber-300/80 sm:text-[11px]">
                Coins
              </span>
              <span className="font-mono text-lg font-bold leading-tight text-amber-300 tabular-nums sm:text-2xl">
                {hud.coins.toLocaleString()}
              </span>
            </div>

            <div className="hidden flex-col sm:flex">
              <span className="text-[11px] font-medium tracking-wider text-fuchsia-300/75">
                Best
              </span>
              <span className="font-mono text-xl font-bold leading-tight text-fuchsia-200 tabular-nums sm:text-2xl">
                {hud.highScore.toLocaleString()}
              </span>
            </div>

            <div className="hidden flex-col md:flex">
              <span className="text-[11px] font-medium tracking-wider text-slate-400">
                Speed
              </span>
              <span className="font-mono text-lg font-medium leading-tight text-cyan-200 tabular-nums">
                {hud.speedMultiplier.toFixed(1)}x
              </span>
            </div>
          </div>
        ) : (
          <span className="shrink-0 whitespace-nowrap font-display text-sm font-bold tracking-wider text-cyan-300/90 sm:text-base">
            NEON DASH
          </span>
        )}
      </div>

      <div className="pointer-events-auto flex shrink-0 items-center gap-2">

        {hud.gameState === 'TITLE_MENU' && hud.highScore > 0 && (
          <span className="mr-3 hidden text-xs font-medium text-slate-300 sm:inline">
            Best{' '}
            <span className="ml-1 font-mono font-bold text-fuchsia-300 tabular-nums">
              {hud.highScore.toLocaleString()}
            </span>
          </span>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
          title={hud.muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#0b102c]/75 text-slate-100 backdrop-blur-md transition-colors duration-150 hover:border-cyan-300/60 hover:bg-[#131b45]/85 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 cursor-pointer sm:h-11 sm:w-11"
        >
          {hud.muted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5" />
          )}
        </button>

        {showCounters && (
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={hud.gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
            title={hud.gameState === 'PAUSED' ? 'Resume (P)' : 'Pause (P)'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#0b102c]/75 text-slate-100 backdrop-blur-md transition-colors duration-150 hover:border-cyan-300/60 hover:bg-[#131b45]/85 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 cursor-pointer sm:h-11 sm:w-11"
          >
            {hud.gameState === 'PAUSED' ? (
              <Play className="h-5 w-5 fill-current" />
            ) : (
              <Pause className="h-5 w-5" />
            )}
          </button>
        )}
      </div>
    </header>
  );
}
