import { useEffect, useMemo, useRef, useState } from "react";
import explosionSoundAsset from "./assets/sounds/SCI-FI_BlastExplosion_ShotFire_05_SETHAULDSAUDIO.wav";
import stepSoundAsset from "./assets/sounds/FTSP_Ground_Mono_06.wav";
import backgroundMusicAsset from "./assets/sounds/699689__chocofactory__8-bit-loop.mp3";
import deathSoundAsset from "./assets/sounds/817288__nightdrawr__short-death-sound.mp3";
import playerDeathSoundAsset from "./assets/sounds/523216__feed__death-scream.wav";
import { advanceToNextLevel, clearGameStateFromStorage, createInitialGameState, hasNextLevel, loadGameStateFromStorage, movePlayer, placeBomb, saveGameStateToStorage, tickGame, toggleAudio, togglePause } from "./game/engine";

const DIRECTION_BY_KEY: Record<string, "up" | "down" | "left" | "right"> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

function toCellKey(x: number, y: number): string {
  return `${x},${y}`;
}

function resolveCellClass(params: {
  isPlayer: boolean;
  bombHere: boolean;
  deadEnemyHere: boolean;
  enemyHere: boolean;
  blastHere: boolean;
  isExitActive: boolean;
  exitBlink: boolean;
  powerUpHere: boolean;
  baseCell: string;
}): string {
  if (params.isPlayer) {
    return "cell player";
  }
  if (params.bombHere) {
    return "cell bomb";
  }
  if (params.deadEnemyHere) {
    return "cell dead";
  }
  if (params.enemyHere) {
    return "cell enemy";
  }
  if (params.blastHere) {
    return "cell blast";
  }
  if (params.isExitActive && params.exitBlink) {
    return "cell exit";
  }
  if (params.powerUpHere) {
    return "cell powerup";
  }
  return `cell ${params.baseCell}`;
}

function tryPlay(audio: HTMLAudioElement): void {
  const playResult = audio.play();
  if (typeof playResult?.catch === "function") {
    void playResult.catch(() => undefined);
  }
}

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

  const resetTransientRefs = () => {
    previousPlayerRef.current = null;
    previousExplosionSignatureRef.current = "";
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = DIRECTION_BY_KEY[event.key];

      if (!direction) {
        if (event.key.toLowerCase() === "p") {
          event.preventDefault();
          setGameState((current) => togglePause(current));
          return;
        }

        if (event.key === " " || event.code === "Space") {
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

      const shouldPlay = enabled && gameState.status !== "paused";
      const targetVolume = shouldPlay ? 0.12 : 0;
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

        if (!shouldPlay) {
          audio.pause();
          audio.currentTime = 0;
        }
      };

      if (shouldPlay) {
        tryPlay(audio);
        audio.volume = 0.001;
      } else {
        audio.pause();
      }

      step();
    };

    fadeBackgroundMusic(gameState.audioEnabled);
  }, [gameState.audioEnabled, gameState.status]);

  useEffect(() => {
    const playSound = (sound: HTMLAudioElement | null) => {
      if (!gameState.audioEnabled || !sound) {
        return;
      }

      sound.currentTime = 0;
      tryPlay(sound);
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
  const aliveEnemies = useMemo(() => gameState.enemies.filter((enemy) => enemy.alive), [gameState.enemies]);
  const bombSet = useMemo(() => new Set(gameState.bombs.map((bomb) => toCellKey(bomb.x, bomb.y))), [gameState.bombs]);
  const enemySet = useMemo(() => new Set(aliveEnemies.map((enemy) => toCellKey(enemy.x, enemy.y))), [aliveEnemies]);
  const deadEnemySet = useMemo(
    () => new Set((gameState.deadEnemyRemains ?? []).map((enemy) => toCellKey(enemy.x, enemy.y))),
    [gameState.deadEnemyRemains]
  );
  const blastSet = useMemo(() => new Set((gameState.explosions ?? []).map((blast) => toCellKey(blast.x, blast.y))), [gameState.explosions]);
  const powerUpKey = gameState.powerUp ? toCellKey(gameState.powerUp.x, gameState.powerUp.y) : null;
  const exitKey = gameState.exit ? toCellKey(gameState.exit.x, gameState.exit.y) : null;
  const allEnemiesCleared = aliveEnemies.length === 0;
  const exitBlink = (Date.now() / 300) % 2 < 1;

  const handleMove = (direction: "up" | "down" | "left" | "right") => {
    setGameState((current) => movePlayer(current, direction));
  };

  const handlePlaceBomb = () => {
    setGameState((current) => placeBomb(current));
  };

  const handleTogglePause = () => {
    setGameState((current) => togglePause(current));
  };

  const handleResetRequest = () => {
    setShowResetOverlay(true);
  };

  const handleResetConfirm = () => {
    const freshState = createInitialGameState(gameState.levelIndex);
    clearGameStateFromStorage();
    resetTransientRefs();
    previousGameStateRef.current = freshState;
    setGameState(freshState);
    setShowResetOverlay(false);
  };

  const handleResetCancel = () => {
    setShowResetOverlay(false);
  };

  const handleWinAction = () => {
    const nextState = hasNextLevel(gameState) ? advanceToNextLevel(gameState) : createInitialGameState();
    clearGameStateFromStorage();
    resetTransientRefs();
    previousGameStateRef.current = nextState;
    setGameState(nextState);
  };

  return (
    <div className="app-shell">
      <main>
        <h1>Atomic Bomberman</h1>
        <p>React + Vite játékszkenner projekt indul.</p>
        <div className="hud">
          <span>Level: {gameState.levelIndex + 1}</span>
          <span>Position: {gameState.player.x}, {gameState.player.y}</span>
          <span>Time: {gameState.timeLeft}s</span>
          <span>Score: {gameState.score}</span>
          <span>Bombs: {gameState.bombs.length}/{gameState.maxActiveBombs}</span>
          <span>Lives: {gameState.player.lives}</span>
          <span>Speed: {gameState.player.speed}</span>
          <button type="button" onClick={handleTogglePause}>
            {gameState.status === "paused" ? "Resume" : "Pause"}
          </button>
          <button type="button" onClick={() => setGameState((current) => toggleAudio(current))}>
            Audio: {gameState.audioEnabled ? "On" : "Off"}
          </button>
          <button type="button" onClick={handleResetRequest}>
            Reset
          </button>
          <span>Power-up: {gameState.powerUp?.type ?? "none"}</span>
        </div>
        {(gameState.status === "won" || gameState.status === "lost") && (
          <div className="overlay" role="status" aria-live="polite">
            <h2>{gameState.status === "won" ? "Győztél!" : "Vesztettél!"}</h2>
            <p>{gameState.status === "won" ? "Elérted a kijáratot." : "A bomba, egy szörny vagy az idő elvitt."}</p>
            {gameState.status === "won" ? (
              <button type="button" onClick={handleWinAction}>
                {hasNextLevel(gameState) ? "Következő szint" : "Új játék"}
              </button>
            ) : (
              <button type="button" onClick={handleResetRequest}>
                Újrapróbálás
              </button>
            )}
          </div>
        )}
        {gameState.status === "paused" && (
          <div className="overlay" role="status" aria-live="polite">
            <h2>Szünet</h2>
            <p>A játék megállítva. Nyomj P-t vagy Resume gombot a folytatáshoz.</p>
            <button type="button" onClick={handleTogglePause}>
              Folytatás
            </button>
          </div>
        )}
        {showResetOverlay && (
          <dialog className="overlay" open aria-label="Reset confirmation">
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
          </dialog>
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
              const positionKey = toCellKey(x, y);
              const isPlayer = gameState.player.x === x && gameState.player.y === y;
              const bombHere = bombSet.has(positionKey);
              const powerUpHere = powerUpKey === positionKey;
              const enemyHere = enemySet.has(positionKey);
              const deadEnemyHere = deadEnemySet.has(positionKey);
              const blastHere = blastSet.has(positionKey);
              const exitHere = exitKey === positionKey;
              const isExitActive = exitHere && gameState.status === "playing" && allEnemiesCleared;
              const cellClass = resolveCellClass({
                isPlayer,
                bombHere,
                deadEnemyHere,
                enemyHere,
                blastHere,
                isExitActive,
                exitBlink,
                powerUpHere,
                baseCell: cell,
              });

              return <div key={`${x}-${y}`} className={cellClass} aria-label={`cell-${x}-${y}`} />;
            })
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
