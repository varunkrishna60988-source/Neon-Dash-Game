import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverlay } from './components/GameOverlay';
import { HudBar } from './components/HudBar';
import { TouchControls } from './components/TouchControls';
import { GameEngine } from './game/engine';
import { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  score: 0,
  coins: 0,
  highScore: 0,
  distance: 0,
  speedMultiplier: 1.0,
  isNewBest: false,
  muted: false,
  deathReason: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const swipeTriggeredRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const code = e.code;

      if (code === 'KeyM') {
        engine.toggleMute();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') {
          e.preventDefault();
          engine.togglePause();
        }
        return;
      }

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        e.preventDefault();
        if (e.repeat) return;

        if (hud.gameState === 'TITLE_MENU' || hud.gameState === 'GAME_OVER') {
          engine.startGame();
        } else if (hud.gameState === 'PLAYING') {
          engine.pressJump();
        }
        return;
      }

      if (code === 'Enter') {
        if (hud.gameState === 'TITLE_MENU' || hud.gameState === 'GAME_OVER') {
          e.preventDefault();
          engine.startGame();
        } else if (hud.gameState === 'PAUSED') {
          e.preventDefault();
          engine.resumeGame();
        }
        return;
      }

      if (code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault();
        if (e.repeat) return;
        if (hud.gameState === 'PLAYING') {
          engine.pressSlide();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.releaseJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.releaseSlide();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && engineRef.current) {
        engineRef.current.pauseGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [hud.gameState]);

  // Direct canvas swipe controls for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 0) return;
    touchStartYRef.current = e.touches[0].clientY;
    swipeTriggeredRef.current = false;
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (hud.gameState !== 'PLAYING' || touchStartYRef.current === null || swipeTriggeredRef.current) {
        return;
      }
      const deltaY = e.touches[0].clientY - touchStartYRef.current;
      if (deltaY < -28) {
        swipeTriggeredRef.current = true;
        engineRef.current?.pressJump();
      } else if (deltaY > 28) {
        swipeTriggeredRef.current = true;
        engineRef.current?.pressSlide();
      }
    },
    [hud.gameState]
  );

  const handleTouchEnd = useCallback(() => {
    if (hud.gameState === 'PLAYING' && !swipeTriggeredRef.current && touchStartYRef.current !== null) {
      // Quick tap anywhere on the play canvas triggers a snappy jump
      engineRef.current?.pressJump();
      setTimeout(() => engineRef.current?.releaseJump(), 90);
    } else if (swipeTriggeredRef.current) {
      engineRef.current?.releaseJump();
      engineRef.current?.releaseSlide();
    }
    touchStartYRef.current = null;
    swipeTriggeredRef.current = false;
  }, [hud.gameState]);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleResume = useCallback(() => engineRef.current?.resumeGame(), []);
  const handleRestart = useCallback(() => engineRef.current?.startGame(), []);
  const handleReturnToMenu = useCallback(() => engineRef.current?.returnToMenu(), []);
  const handleTogglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#060918]">
      <canvas
        ref={canvasRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="block h-full w-full"
        aria-label="NEON DASH game canvas"
      />

      <HudBar
        hud={hud}
        onTogglePause={handleTogglePause}
        onToggleMute={handleToggleMute}
      />

      <GameOverlay
        hud={hud}
        onStart={handleStart}
        onResume={handleResume}
        onRestart={handleRestart}
        onReturnToMenu={handleReturnToMenu}
      />

      <TouchControls
        visible={hud.gameState === 'PLAYING'}
        onJumpDown={() => engineRef.current?.pressJump()}
        onJumpUp={() => engineRef.current?.releaseJump()}
        onSlideDown={() => engineRef.current?.pressSlide()}
        onSlideUp={() => engineRef.current?.releaseSlide()}
      />
    </main>
  );
}
