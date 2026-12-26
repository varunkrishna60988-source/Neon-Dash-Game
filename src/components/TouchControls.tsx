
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-5 pb-4 sm:px-6 sm:pb-6 md:hidden landscape:max-sm:px-8 landscape:max-sm:pb-3">

      {/* Slide Button - Left Side */}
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
        className="pointer-events-auto flex h-[68px] w-[100px] flex-col items-center justify-center gap-0.5 rounded-xl border border-fuchsia-400/40 bg-[#0b102c]/80 text-fuchsia-200 backdrop-blur-md transition-transform duration-100 active:scale-95 active:border-fuchsia-300 active:bg-fuchsia-500/25 select-none landscape:max-sm:h-[76px] landscape:max-sm:w-[112px]"
      >
        <ChevronDown className="h-7 w-7" />
        <span className="text-xs font-semibold tracking-wide">SLIDE</span>
      </button>

      {/* Jump Button - Right Side */}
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
        className="pointer-events-auto flex h-[68px] w-[100px] flex-col items-center justify-center gap-0.5 rounded-xl border border-cyan-400/45 bg-[#0b102c]/80 text-cyan-200 backdrop-blur-md transition-transform duration-100 active:scale-95 active:border-cyan-300 active:bg-cyan-400/25 select-none landscape:max-sm:h-[76px] landscape:max-sm:w-[112px]"
      >
        <ChevronUp className="h-7 w-7" />
        <span className="text-xs font-semibold tracking-wide">JUMP</span>
      </button>

    </div>
  );
}
