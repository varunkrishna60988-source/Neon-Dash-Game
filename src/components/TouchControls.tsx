import { ChevronDown, ChevronUp } from 'lucide-react';
import type { PointerEvent } from 'react';

interface TouchControlsProps {
  visible: boolean;
  onJumpDown: () => void;
  onJumpUp: () => void;
  onSlideDown: () => void;
  onSlideUp: () => void;
}

export function TouchControls({
  visible,
  onJumpDown,
  onJumpUp,
  onSlideDown,
  onSlideUp,
}: TouchControlsProps) {
  if (!visible) return null;

  const stop = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5 sm:px-6 sm:pb-6 md:hidden">
      <button
        type="button"
        aria-label="Slide"
        onPointerDown={(e) => {
          stop(e);
          onSlideDown();
        }}
        onPointerUp={(e) => {
          stop(e);
          onSlideUp();
        }}
        onPointerCancel={(e) => {
          stop(e);
          onSlideUp();
        }}
        onPointerLeave={(e) => {
          stop(e);
          onSlideUp();
        }}
        className="pointer-events-auto flex h-16 w-24 flex-col items-center justify-center gap-0.5 rounded-xl border border-fuchsia-400/40 bg-[#0b102c]/70 text-fuchsia-200 backdrop-blur-md transition-transform duration-100 active:scale-95 active:border-fuchsia-300 active:bg-fuchsia-500/25 select-none"
      >
        <ChevronDown className="h-6 w-6" />
        <span className="text-[11px] font-semibold tracking-wide">Slide</span>
      </button>

      <button
        type="button"
        aria-label="Jump"
        onPointerDown={(e) => {
          stop(e);
          onJumpDown();
        }}
        onPointerUp={(e) => {
          stop(e);
          onJumpUp();
        }}
        onPointerCancel={(e) => {
          stop(e);
          onJumpUp();
        }}
        onPointerLeave={(e) => {
          stop(e);
          onJumpUp();
        }}
        className="pointer-events-auto flex h-16 w-24 flex-col items-center justify-center gap-0.5 rounded-xl border border-cyan-400/45 bg-[#0b102c]/70 text-cyan-200 backdrop-blur-md transition-transform duration-100 active:scale-95 active:border-cyan-300 active:bg-cyan-400/25 select-none"
      >
        <ChevronUp className="h-6 w-6" />
        <span className="text-[11px] font-semibold tracking-wide">Jump</span>
      </button>
    </div>
  );
}
