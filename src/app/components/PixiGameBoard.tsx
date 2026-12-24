import { useEffect, useRef, useState } from "react";
import type { GameState } from "@game/engine";
import { PixiGameRenderer } from "@game/PixiGameRenderer";

interface PixiGameBoardProps {
  gameState: GameState;
  label: string;
}

export function PixiGameBoard({ gameState, label }: PixiGameBoardProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<PixiGameRenderer | null>(null);
  const latestStateRef = useRef(gameState);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    latestStateRef.current = gameState;
    rendererRef.current?.update(gameState);
  }, [gameState]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || window.navigator.userAgent.toLowerCase().includes("jsdom")) {
      return;
    }

    const renderer = new PixiGameRenderer();
    rendererRef.current = renderer;
    let disposed = false;

    renderer
      .initialize(host)
      .then(() => {
        if (!disposed) {
          renderer.update(latestStateRef.current);
        }
      })
      .catch((error: unknown) => {
        if (disposed) {
          return;
        }

        renderer.destroy();
        const message = error instanceof Error ? error.message : String(error);
        console.error("Pixi game board initialization failed", error);
        setLoadError(message);
      });

    return () => {
      disposed = true;
      renderer.destroy();
      if (rendererRef.current === renderer) {
        rendererRef.current = null;
      }
    };
  }, []);

  return (
    <div className="pixi-board" ref={hostRef} role="grid" aria-label={label}>
      {loadError && <p className="game-board-error" role="alert">{loadError}</p>}
    </div>
  );
}
