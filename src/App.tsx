import { useEffect, useMemo, useRef, useState } from "react";
import explosionSoundAsset from "./assets/sounds/SCI-FI_BlastExplosion_ShotFire_05_SETHAULDSAUDIO.wav";
import stepSoundAsset from "./assets/sounds/FTSP_Ground_Mono_06.wav";
import backgroundMusicAsset from "./assets/sounds/699689__chocofactory__8-bit-loop.mp3";
import deathSoundAsset from "./assets/sounds/817288__nightdrawr__short-death-sound.mp3";
import playerDeathSoundAsset from "./assets/sounds/523216__feed__death-scream.wav";
import { clearGameStateFromStorage, createInitialGameState, loadGameStateFromStorage, movePlayer, placeBomb, saveGameStateToStorage, tickGame, toggleAudio } from "./game/engine";

function App() {
  const [gameState, setGameState] = useState(() => loadGameStateFromStorage() ?? createInitialGameState());
  const [showResetOverlay, setShowResetOverlay] = useState(false);
  const explosionSoundRef = useRef<HTMLAudioElement | null>(null);
  const stepSoundRef = useRef<HTMLAudioElement | null>(null);
  const deathSoundRef = useRef<HTMLAudioElement | null>(null);
  const playerDeathSoundRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicFadeTimeoutRef = useRef<number | null>(null);
  const previousPlayerRef = useRef<{ x: number; y: number } | null>(null);
  const previousExplosionSignatureRef = useRef<string>("");
  const previousGameStateRef = useRef(gameState);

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

  useEffect(() => {
    explosionSoundRef.current = new Audio(explosionSoundAsset);
    stepSoundRef.current = new Audio(stepSoundAsset);
    deathSoundRef.current = new Audio(deathSoundAsset);
    playerDeathSoundRef.current = new Audio(playerDeathSoundAsset);
    backgroundMusicRef.current = new Audio(backgroundMusicAsset);

    if (explosionSoundRef.current) {
      explosionSoundRef.current.volume = 0.35;
    }

    if (stepSoundRef.current) {
      stepSoundRef.current.volume = 0.2;
    }

    if (deathSoundRef.current) {
      deathSoundRef.current.volume = 0.35;
    }

    if (playerDeathSoundRef.current) {
      playerDeathSoundRef.current.volume = 0.45;
    }

    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.volume = 0.001;
      backgroundMusicRef.current.loop = true;
      backgroundMusicRef.current.preload = "auto";
    }

    return () => {
      if (backgroundMusicFadeTimeoutRef.current) {
        window.clearTimeout(backgroundMusicFadeTimeoutRef.current);
      }
      backgroundMusicRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    const fadeBackgroundMusic = (enabled: boolean) => {
      const audio = backgroundMusicRef.current;
      if (!audio) {
        return;
      }

      if (backgroundMusicFadeTimeoutRef.current) {
        window.clearTimeout(backgroundMusicFadeTimeoutRef.current);
      }

      const targetVolume = enabled ? 0.12 : 0;
      const startVolume = audio.volume;
      const startTime = window.performance.now();
      const duration = 400;

      const step = () => {
        const elapsed = window.performance.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        audio.volume = startVolume + (targetVolume - startVolume) * eased;

        if (progress < 1) {
          backgroundMusicFadeTimeoutRef.current = window.setTimeout(step, 16);
          return;
        }

        if (!enabled) {
          audio.pause();
          audio.currentTime = 0;
        }
      };

      if (enabled) {
        const playResult = audio.play();
        if (playResult && typeof playResult.catch === "function") {
          void playResult.catch(() => undefined);
        }
        audio.volume = 0.001;
      } else {
        audio.pause();
      }

      step();
    };

    fadeBackgroundMusic(gameState.audioEnabled);
  }, [gameState.audioEnabled]);

  useEffect(() => {
    const playSound = (sound: HTMLAudioElement | null) => {
      if (!gameState.audioEnabled || !sound) {
        return;
      }

      sound.currentTime = 0;
      const playResult = sound.play();
      if (playResult && typeof playResult.catch === "function") {
        void playResult.catch(() => undefined);
      }
    };

    const playerPosition = { x: gameState.player.x, y: gameState.player.y };
    if (previousPlayerRef.current && (previousPlayerRef.current.x !== playerPosition.x || previousPlayerRef.current.y !== playerPosition.y)) {
      playSound(stepSoundRef.current);
    }
    previousPlayerRef.current = playerPosition;

    const explosionSignature = gameState.explosions.map((cell) => `${cell.x},${cell.y}`).join("|");
    const previousExplosionSignature = previousExplosionSignatureRef.current;
    if (explosionSignature && explosionSignature !== previousExplosionSignature) {
      playSound(explosionSoundRef.current);
    }
    previousExplosionSignatureRef.current = explosionSignature;

    const previousEnemies = previousGameStateRef.current?.enemies ?? [];
    const killedEnemies = gameState.enemies.filter((enemy) => {
      if (enemy.alive) {
        return false;
      }

      const priorEnemy = previousEnemies.find((previousEnemy) => previousEnemy.x === enemy.x && previousEnemy.y === enemy.y);
      return priorEnemy?.alive === true;
    });

    if (killedEnemies.length > 0) {
      playSound(deathSoundRef.current);
    }

    const previousPlayerLives = previousGameStateRef.current?.player.lives ?? gameState.player.lives;
    if (previousPlayerLives > 0 && gameState.player.lives === 0) {
      playSound(playerDeathSoundRef.current);
    }

    previousGameStateRef.current = gameState;
  }, [gameState.audioEnabled, gameState.enemies, gameState.explosions, gameState.player.lives, gameState.player.x, gameState.player.y]);

  const board = useMemo(() => gameState.board, [gameState.board]);
  const exitBlink = (Date.now() / 300) % 2 < 1;

  const handleMove = (direction: "up" | "down" | "left" | "right") => {
    setGameState((current) => movePlayer(current, direction));
  };

  const handlePlaceBomb = () => {
    setGameState((current) => placeBomb(current));
  };

  const handleResetRequest = () => {
    setShowResetOverlay(true);
  };

  const handleResetConfirm = () => {
    clearGameStateFromStorage();
    previousPlayerRef.current = null;
    previousExplosionSignatureRef.current = "";
    previousGameStateRef.current = createInitialGameState();
    setGameState(createInitialGameState());
    setShowResetOverlay(false);
  };

  const handleResetCancel = () => {
    setShowResetOverlay(false);
  };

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
          <button type="button" onClick={handleResetRequest}>
            Reset
          </button>
          <span>Power-up: {gameState.powerUp?.type ?? "none"}</span>
        </div>
        {gameState.status !== "playing" && (
          <div className="overlay" role="status" aria-live="polite">
            <h2>{gameState.status === "won" ? "Győztél!" : "Vesztettél!"}</h2>
            <p>{gameState.status === "won" ? "Elérted a kijáratot." : "A bomba, egy szörny vagy az idő elvitt."}</p>
            <button type="button" onClick={handleResetRequest}>
              Új játék
            </button>
          </div>
        )}
        {showResetOverlay && (
          <div className="overlay" role="dialog" aria-modal="true" aria-label="Reset confirmation">
            <h2>Újrakezdés?</h2>
            <p>A mentett állapot törlődik, és új játék kezdődik.</p>
            <div className="overlay-actions">
              <button type="button" onClick={handleResetConfirm}>
                Igen
              </button>
              <button type="button" onClick={handleResetCancel}>
                Mégsem
              </button>
            </div>
          </div>
        )}
        <div className="mobile-controls" aria-label="Mobile controls">
          <button type="button" className="control-button" onClick={() => handleMove("up")}>
            ↑
          </button>
          <div className="control-row">
            <button type="button" className="control-button" onClick={() => handleMove("left")}>
              ←
            </button>
            <button type="button" className="control-button bomb-button" onClick={handlePlaceBomb}>
              💣
            </button>
            <button type="button" className="control-button" onClick={() => handleMove("right")}>
              →
            </button>
          </div>
          <button type="button" className="control-button" onClick={() => handleMove("down")}>
            ↓
          </button>
        </div>
        <div className="board" role="grid" aria-label="Bomberman board">
          {board.map((row, y) =>
            row.map((cell, x) => {
              const isPlayer = gameState.player.x === x && gameState.player.y === y;
              const bombHere = gameState.bombs.some((bomb) => bomb.x === x && bomb.y === y);
              const powerUpHere = gameState.powerUp?.x === x && gameState.powerUp?.y === y;
              const enemyHere = gameState.enemies.some((enemy) => enemy.alive && enemy.x === x && enemy.y === y);
              const deadEnemyHere = (gameState.deadEnemyRemains ?? []).some((enemy) => enemy.x === x && enemy.y === y);
              const blastHere = (gameState.explosions ?? []).some((blast) => blast.x === x && blast.y === y);
              const exitHere = gameState.exit?.x === x && gameState.exit?.y === y;
              const isExitActive = exitHere && gameState.status === "playing" && gameState.enemies.every((enemy) => !enemy.alive);
              const cellClass = isPlayer
                ? "cell player"
                : bombHere
                  ? "cell bomb"
                  : deadEnemyHere
                    ? "cell dead"
                    : enemyHere
                      ? "cell enemy"
                      : blastHere
                        ? "cell blast"
                        : isExitActive && exitBlink
                          ? "cell exit"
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
