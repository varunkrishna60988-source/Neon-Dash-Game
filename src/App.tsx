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

// Detect mobile devices
const isMobileDevice = () => {
  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    window.matchMedia('(pointer: coarse)').matches
  );
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const touchStartRef = useRef<number | null>(null);
  const swipeTriggeredRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  const [rotated, setRotated] = useState(() => {
    return (
      isMobileDevice() &&
      window.innerHeight > window.innerWidth
    );
  });

  // Automatically rotate game layout
  useEffect(() => {
    const updateOrientation = () => {
      setRotated(
        isMobileDevice() &&
        window.innerHeight > window.innerWidth
      );
    };

    updateOrientation();

    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);

    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener(
        'orientationchange',
        updateOrientation
      );
    };
  }, []);

  // Initialize game engine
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

  // Notify canvas when layout changes
  useEffect(() => {
    window.dispatchEvent(new Event('resize'));
  }, [rotated]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'KeyM') {
        engine.toggleMute();
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (
          hud.gameState === 'PLAYING' ||
          hud.gameState === 'PAUSED'
        ) {
          e.preventDefault();
          engine.togglePause();
        }
        return;
      }

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'KeyW'
      ) {
        e.preventDefault();
        if (e.repeat) return;

        if (
          hud.gameState === 'TITLE_MENU' ||
          hud.gameState === 'GAME_OVER'
        ) {
          engine.startGame();
        } else if (hud.gameState === 'PLAYING') {
          engine.pressJump();
        }
        return;
      }

      if (e.code === 'Enter') {
        if (
          hud.gameState === 'TITLE_MENU' ||
          hud.gameState === 'GAME_OVER'
        ) {
          e.preventDefault();
          engine.startGame();
        } else if (hud.gameState === 'PAUSED') {
          e.preventDefault();
          engine.resumeGame();
        }
        return;
      }

      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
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

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'KeyW'
      ) {
        engine.releaseJump();
      } else if (
        e.code === 'ArrowDown' ||
        e.code === 'KeyS'
      ) {
        engine.releaseSlide();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        engineRef.current?.pauseGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener(
      'visibilitychange',
      onVisibilityChange
    );

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener(
        'visibilitychange',
        onVisibilityChange
      );
    };
  }, [hud.gameState]);

  // Touch controls for rotated and normal layouts
  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (e.touches.length === 0) return;

      const touch = e.touches[0];

      touchStartRef.current = rotated
        ? -touch.clientX
        : touch.clientY;

      swipeTriggeredRef.current = false;
    },
    [rotated]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (
        hud.gameState !== 'PLAYING' ||
        touchStartRef.current === null ||
        swipeTriggeredRef.current ||
        e.touches.length === 0
      ) {
        return;
      }

      const touch = e.touches[0];

      const currentPosition = rotated
        ? -touch.clientX
        : touch.clientY;

      const delta = currentPosition - touchStartRef.current;

      if (delta < -28) {
        swipeTriggeredRef.current = true;
        engineRef.current?.pressJump();
      } else if (delta > 28) {
        swipeTriggeredRef.current = true;
        engineRef.current?.pressSlide();
      }
    },
    [hud.gameState, rotated]
  );

  const handleTouchEnd = useCallback(() => {
    if (
      hud.gameState === 'PLAYING' &&
      !swipeTriggeredRef.current &&
      touchStartRef.current !== null
    ) {
      engineRef.current?.pressJump();

      setTimeout(() => {
        engineRef.current?.releaseJump();
      }, 90);
    } else if (swipeTriggeredRef.current) {
      engineRef.current?.releaseJump();
      engineRef.current?.releaseSlide();
    }

    touchStartRef.current = null;
    swipeTriggeredRef.current = false;
  }, [hud.gameState]);

  // Game actions
  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleReturnToMenu = useCallback(() => {
    engineRef.current?.returnToMenu();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: '#060918',
        touchAction: 'none',
      }}
    >
      <main
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: rotated ? '100dvh' : '100%',
          height: rotated ? '100vw' : '100%',
          transformOrigin: 'top left',
          transform: rotated
            ? 'translateX(100vw) rotate(90deg)'
            : 'none',
          overflow: 'hidden',
          background: '#060918',
          touchAction: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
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
    </div>
  );
}