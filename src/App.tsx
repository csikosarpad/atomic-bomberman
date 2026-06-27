import { useEffect, useMemo, useState } from "react";
import { createInitialGameState, loadGameStateFromStorage, movePlayer, placeBomb, saveGameStateToStorage, tickGame, toggleAudio } from "./game/engine";

function App() {
  const [gameState, setGameState] = useState(() => loadGameStateFromStorage() ?? createInitialGameState());

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
      }[event.key] as "up" | "down" | "left" | "right" | undefined;

      if (!direction) {
        if (event.key === " ") {
          event.preventDefault();
          setGameState((current) => placeBomb(current));
        }
        return;
      }

      event.preventDefault();
      setGameState((current) => movePlayer(current, direction));
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setGameState((current) => tickGame(current));
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    saveGameStateToStorage(gameState);
  }, [gameState]);

  const board = useMemo(() => gameState.board, [gameState.board]);

  return (
    <div className="app-shell">
      <main>
        <h1>Atomic Bomberman</h1>
        <p>React + Vite játékszkenner projekt indul.</p>
        <div className="hud">
          <span>Position: {gameState.player.x}, {gameState.player.y}</span>
          <span>Time: {gameState.timeLeft}s</span>
          <span>Score: {gameState.score}</span>
          <span>Bombs: {gameState.bombs.length}</span>
          <span>Lives: {gameState.player.lives}</span>
          <span>Speed: {gameState.player.speed}</span>
          <button type="button" onClick={() => setGameState((current) => toggleAudio(current))}>
            Audio: {gameState.audioEnabled ? "On" : "Off"}
          </button>
          <span>Power-up: {gameState.powerUp?.type ?? "none"}</span>
        </div>
        <div className="board" role="grid" aria-label="Bomberman board">
          {board.map((row, y) =>
            row.map((cell, x) => {
              const isPlayer = gameState.player.x === x && gameState.player.y === y;
              const bombHere = gameState.bombs.some((bomb) => bomb.x === x && bomb.y === y);
              const powerUpHere = gameState.powerUp?.x === x && gameState.powerUp?.y === y;
              const enemyHere = gameState.enemies.some((enemy) => enemy.alive && enemy.x === x && enemy.y === y);
              const blastHere = gameState.blastPreview.some((blast) => blast.x === x && blast.y === y);
              const cellClass = isPlayer
                ? "cell player"
                : bombHere
                  ? "cell bomb"
                  : enemyHere
                    ? "cell enemy"
                    : blastHere
                      ? "cell blast"
                      : powerUpHere
                        ? "cell powerup"
                        : `cell ${cell}`;

              return <div key={`${x}-${y}`} className={cellClass} aria-label={`cell-${x}-${y}`} />;
            })
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
