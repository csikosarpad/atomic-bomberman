import { useEffect, useMemo, useRef, useState } from "react";
import explosionSoundAsset from "./assets/sounds/SCI-FI_BlastExplosion_ShotFire_05_SETHAULDSAUDIO.wav";
import stepSoundAsset from "./assets/sounds/FTSP_Ground_Mono_06.wav";
import backgroundMusicAsset from "./assets/sounds/699689__chocofactory__8-bit-loop.mp3";
import deathSoundAsset from "./assets/sounds/817288__nightdrawr__short-death-sound.mp3";
import playerDeathSoundAsset from "./assets/sounds/523216__feed__death-scream.wav";
import { advanceToNextLevel, clearGameStateFromStorage, createInitialGameState, getAvailableLevels, hasNextLevel, loadGameStateFromStorage, movePlayer, placeBomb, saveCustomLevelsToStorage, saveGameStateToStorage, saveLevelsConfigToStorage, tickGame, toggleAudio, togglePause } from "./game/engine";
import { buildLayoutFromGrid, createInitialEditorLevel, normalizeEditorLevel, parseLevelsConfig, serializeLevelToJson, serializeLevelsConfigToJson, validateLevel, type EditorLevelDraft } from "./game/levelEditor";

type ControlAction = "up" | "down" | "left" | "right" | "bomb" | "pause";

interface ControlBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  bomb: string;
  pause: string;
}

const CONTROL_BINDINGS_STORAGE_KEY = "atomic-bomberman-controls-v1";

const DEFAULT_CONTROL_BINDINGS: ControlBindings = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  bomb: "Space",
  pause: "KeyP",
};

const WASD_CONTROL_BINDINGS: ControlBindings = {
  up: "KeyW",
  down: "KeyS",
  left: "KeyA",
  right: "KeyD",
  bomb: "Space",
  pause: "KeyP",
};

const ACTION_LABELS: Record<ControlAction, string> = {
  up: "Mozgás fel",
  down: "Mozgás le",
  left: "Mozgás balra",
  right: "Mozgás jobbra",
  bomb: "Bomba",
  pause: "Szünet",
};

function normalizeControlBindings(candidate: Partial<ControlBindings> | null | undefined): ControlBindings {
  return {
    up: candidate?.up || DEFAULT_CONTROL_BINDINGS.up,
    down: candidate?.down || DEFAULT_CONTROL_BINDINGS.down,
    left: candidate?.left || DEFAULT_CONTROL_BINDINGS.left,
    right: candidate?.right || DEFAULT_CONTROL_BINDINGS.right,
    bomb: candidate?.bomb || DEFAULT_CONTROL_BINDINGS.bomb,
    pause: candidate?.pause || DEFAULT_CONTROL_BINDINGS.pause,
  };
}

function loadControlBindings(): ControlBindings {
  if (typeof window === "undefined") {
    return DEFAULT_CONTROL_BINDINGS;
  }

  const rawValue = window.localStorage.getItem(CONTROL_BINDINGS_STORAGE_KEY);
  if (!rawValue) {
    return DEFAULT_CONTROL_BINDINGS;
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<ControlBindings>;
    return normalizeControlBindings(parsed);
  } catch {
    return DEFAULT_CONTROL_BINDINGS;
  }
}

function saveControlBindings(bindings: ControlBindings): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(CONTROL_BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
}

function toDirectionByCode(bindings: ControlBindings): Record<string, "up" | "down" | "left" | "right"> {
  return {
    [bindings.up]: "up",
    [bindings.down]: "down",
    [bindings.left]: "left",
    [bindings.right]: "right",
  };
}

function formatKeyCode(code: string): string {
  if (code === "Space") {
    return "Space";
  }

  if (code.startsWith("Key")) {
    return code.slice(3).toUpperCase();
  }

  if (code.startsWith("Digit")) {
    return code.slice(5);
  }

  return code;
}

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

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") {
    return true;
  }

  return target.isContentEditable;
}

function App() {
  const [gameState, setGameState] = useState(() => loadGameStateFromStorage() ?? createInitialGameState());
  const [showResetOverlay, setShowResetOverlay] = useState(false);
  const [activeView, setActiveView] = useState<"game" | "admin">(() => (window.location.hash === "#admin" ? "admin" : "game"));
  const [editorLevel, setEditorLevel] = useState(() => createInitialEditorLevel());
  const [editorLevels, setEditorLevels] = useState<EditorLevelDraft[]>(() =>
    getAvailableLevels().map((level) => normalizeEditorLevel(level as EditorLevelDraft))
  );
  const [controlBindings, setControlBindings] = useState<ControlBindings>(() => loadControlBindings());
  const [pendingControlAction, setPendingControlAction] = useState<ControlAction | null>(null);
  const [controlMessage, setControlMessage] = useState<string>("");
  const [selectedLevelId, setSelectedLevelId] = useState<string>(createInitialEditorLevel().id);
  const [editorTool, setEditorTool] = useState<"wall" | "breakable" | "empty" | "player" | "exit" | "powerup" | "enemy">("wall");
  const [editorMessage, setEditorMessage] = useState<string>("");
  const isPaintingRef = useRef(false);
  const explosionSoundRef = useRef<HTMLAudioElement | null>(null);
  const stepSoundRef = useRef<HTMLAudioElement | null>(null);
  const deathSoundRef = useRef<HTMLAudioElement | null>(null);
  const playerDeathSoundRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicFadeTimeoutRef = useRef<number | null>(null);
  const audioEnabledRef = useRef(gameState.audioEnabled);
  const gameStatusRef = useRef(gameState.status);
  const previousPlayerRef = useRef<{ x: number; y: number } | null>(null);
  const previousExplosionSignatureRef = useRef<string>("");
  const previousGameStateRef = useRef(gameState);
  const directionByCode = useMemo(() => toDirectionByCode(controlBindings), [controlBindings]);

  const resetTransientRefs = () => {
    previousPlayerRef.current = null;
    previousExplosionSignatureRef.current = "";
  };

  useEffect(() => {
    const stopPainting = () => {
      isPaintingRef.current = false;
    };

    window.addEventListener("mouseup", stopPainting);
    window.addEventListener("touchend", stopPainting);
    window.addEventListener("pointerup", stopPainting);
    window.addEventListener("pointercancel", stopPainting);

    return () => {
      window.removeEventListener("mouseup", stopPainting);
      window.removeEventListener("touchend", stopPainting);
      window.removeEventListener("pointerup", stopPainting);
      window.removeEventListener("pointercancel", stopPainting);
    };
  }, []);

  useEffect(() => {
    saveControlBindings(controlBindings);
  }, [controlBindings]);

  useEffect(() => {
    audioEnabledRef.current = gameState.audioEnabled;
    gameStatusRef.current = gameState.status;
  }, [gameState.audioEnabled, gameState.status]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (pendingControlAction) {
        event.preventDefault();

        if (event.code === "Escape") {
          setPendingControlAction(null);
          setControlMessage("Billentyűkiosztás rögzítése megszakítva.");
          return;
        }

        const duplicateAction = (Object.entries(controlBindings) as Array<[ControlAction, string]>).find(([action, code]) => {
          return action !== pendingControlAction && code === event.code;
        });

        if (duplicateAction) {
          setControlMessage(`A ${formatKeyCode(event.code)} már hozzá van rendelve: ${ACTION_LABELS[duplicateAction[0]]}.`);
          return;
        }

        setControlBindings((current) => ({
          ...current,
          [pendingControlAction]: event.code,
        }));
        setPendingControlAction(null);
        setControlMessage(`${ACTION_LABELS[pendingControlAction]}: ${formatKeyCode(event.code)} beállítva.`);
        return;
      }

      if (isEditableEventTarget(event.target)) {
        if (event.target instanceof HTMLInputElement && event.target.type === "number" && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
          return;
        }
        return;
      }

      const direction = directionByCode[event.code];

      if (!direction) {
        if (event.code === controlBindings.pause) {
          event.preventDefault();
          setGameState((current) => togglePause(current));
          return;
        }

        if (event.code === controlBindings.bomb) {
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
  }, [controlBindings, directionByCode, pendingControlAction]);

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
    const tryUnlockBackgroundMusic = () => {
      const audio = backgroundMusicRef.current;
      if (!audio) {
        return;
      }

      if (!audioEnabledRef.current || gameStatusRef.current === "paused") {
        return;
      }

      if (audio.volume <= 0) {
        audio.volume = 0.001;
      }

      tryPlay(audio);
    };

    window.addEventListener("pointerdown", tryUnlockBackgroundMusic);
    window.addEventListener("touchstart", tryUnlockBackgroundMusic, { passive: true });
    window.addEventListener("keydown", tryUnlockBackgroundMusic);

    return () => {
      window.removeEventListener("pointerdown", tryUnlockBackgroundMusic);
      window.removeEventListener("touchstart", tryUnlockBackgroundMusic);
      window.removeEventListener("keydown", tryUnlockBackgroundMusic);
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

  const applyEditorToolToCell = (currentLevel: EditorLevelDraft, x: number, y: number): EditorLevelDraft => {
    const nextLayout = currentLevel.layout.map((row) => row.split(""));

    if (editorTool === "wall") {
      nextLayout[y][x] = "W";
      return { ...currentLevel, layout: buildLayoutFromGrid(nextLayout as Array<Array<"W" | "B" | ".">>) };
    }

    if (editorTool === "breakable") {
      nextLayout[y][x] = "B";
      return { ...currentLevel, layout: buildLayoutFromGrid(nextLayout as Array<Array<"W" | "B" | ".">>) };
    }

    if (editorTool === "empty") {
      nextLayout[y][x] = ".";
      return { ...currentLevel, layout: buildLayoutFromGrid(nextLayout as Array<Array<"W" | "B" | ".">>) };
    }

    if (editorTool === "player") {
      return { ...currentLevel, player: { ...currentLevel.player, x, y } };
    }

    if (editorTool === "exit") {
      return { ...currentLevel, exit: { x, y } };
    }

    if (editorTool === "powerup") {
      return {
        ...currentLevel,
        powerUp: currentLevel.powerUp ? { ...currentLevel.powerUp, x, y } : { x, y, type: "bomb" as const },
      };
    }

    if (editorTool === "enemy") {
      return {
        ...currentLevel,
        enemies: currentLevel.enemies.some((enemy) => enemy.x === x && enemy.y === y)
          ? currentLevel.enemies.filter((enemy) => !(enemy.x === x && enemy.y === y))
          : [...currentLevel.enemies, { x, y }],
      };
    }

    return currentLevel;
  };

  const handleEditorCellClick = (x: number, y: number) => {
    setEditorLevel((currentLevel) => applyEditorToolToCell(currentLevel, x, y));
  };

  const handleEditorCellPointerDown = (x: number, y: number, event?: React.PointerEvent<HTMLButtonElement>) => {
    isPaintingRef.current = true;
    event?.currentTarget.setPointerCapture(event.pointerId);
    setEditorLevel((currentLevel) => applyEditorToolToCell(currentLevel, x, y));
  };

  const handleEditorCellPointerEnter = (x: number, y: number) => {
    if (!isPaintingRef.current) {
      return;
    }

    setEditorLevel((currentLevel) => applyEditorToolToCell(currentLevel, x, y));
  };

  const handleEditorCellPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    isPaintingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const persistEditorLevels = (levels: EditorLevelDraft[]) => {
    setEditorLevels(levels);
    saveCustomLevelsToStorage(levels);
  };

  const selectEditorLevel = (level: EditorLevelDraft) => {
    setEditorLevel(level);
    setSelectedLevelId(level.id);
  };

  const saveConfigFile = async (content: string, suggestedName: string) => {
    const picker = (window as Window & { showSaveFilePicker?: (options?: { suggestedName?: string }) => Promise<{ createWritable: () => Promise<{ write: (content: string) => Promise<void>; close: () => Promise<void> }> }> }).showSaveFilePicker;

    if (typeof picker === "function") {
      const handle = await picker({ suggestedName });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return;
    }

    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = suggestedName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleExportLevel = () => {
    const issues = validateLevel(editorLevel);
    if (issues.length > 0) {
      setEditorMessage(issues.join(" \n"));
      return;
    }

    const nextLevels = [...editorLevels.filter((level) => level.id !== editorLevel.id), editorLevel];
    persistEditorLevels(nextLevels);

    const payload = serializeLevelToJson(editorLevel);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${editorLevel.id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setEditorMessage("Pálya exportálva és a játékhoz hozzáadva.");
  };

  const handleExportLevelsConfig = async () => {
    const normalizedLevels = editorLevels.map((level) => normalizeEditorLevel(level));
    const nextLevels = [...normalizedLevels.filter((level) => level.id !== editorLevel.id), normalizeEditorLevel(editorLevel)];
    persistEditorLevels(nextLevels);
    saveLevelsConfigToStorage(nextLevels);

    const payload = serializeLevelsConfigToJson(nextLevels);
    await saveConfigFile(payload, "levels.json");
    setEditorMessage("Konfiguráció exportálva. A fájl felülírható a projekt config állományával.");
  };

  const handleImportLevel = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as { id?: string; name?: string; path?: string; timeLeft?: number; maxActiveBombs?: number; player?: unknown; exit?: unknown; powerUp?: unknown; enemies?: unknown; layout?: string[] };
        if (!parsed.layout) {
          throw new Error("Invalid layout");
        }

        const nextLevel = normalizeEditorLevel({
          id: parsed.id ?? editorLevel.id,
          name: parsed.name ?? editorLevel.name,
          path: parsed.path ?? editorLevel.path,
          timeLeft: parsed.timeLeft ?? editorLevel.timeLeft,
          maxActiveBombs: parsed.maxActiveBombs ?? editorLevel.maxActiveBombs,
          player: parsed.player as EditorLevelDraft["player"] | undefined,
          exit: parsed.exit as EditorLevelDraft["exit"] | undefined,
          powerUp: parsed.powerUp as EditorLevelDraft["powerUp"] | undefined,
          enemies: parsed.enemies as EditorLevelDraft["enemies"] | undefined,
          layout: parsed.layout,
        });

        const nextLevels = [...editorLevels.filter((level) => level.id !== nextLevel.id), nextLevel];
        persistEditorLevels(nextLevels);
        setEditorLevel(nextLevel);
        setEditorMessage("Pálya importálva és a játékhoz hozzáadva.");
      } catch {
        setEditorMessage("Nem sikerült feldolgozni a fájlt.");
      }
    };

    reader.readAsText(file);
  };

  const handleImportLevelsConfig = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseLevelsConfig(reader.result as string);
        const normalizedLevels = parsed.levels.map((level) => normalizeEditorLevel(level));
        persistEditorLevels(normalizedLevels);
        setEditorLevel(normalizedLevels[0] ?? createInitialEditorLevel());
        setEditorMessage("Konfiguráció importálva.");
      } catch {
        setEditorMessage("Nem sikerült feldolgozni a konfigfájl tartalmát.");
      }
    };

    reader.readAsText(file);
  };

  const handleViewChange = (nextView: "game" | "admin") => {
    setActiveView(nextView);
    window.location.hash = nextView === "admin" ? "admin" : "game";
  };

  const beginKeyCapture = (action: ControlAction) => {
    setPendingControlAction(action);
    setControlMessage(`${ACTION_LABELS[action]}: nyomj le egy billentyűt (Esc = megszakítás).`);
  };

  const applyPreset = (preset: ControlBindings, name: string) => {
    setControlBindings(preset);
    setPendingControlAction(null);
    setControlMessage(`${name} kiosztás alkalmazva.`);
  };

  return (
    <div className="app-shell">
      <main>
        <h1>Atomic Bomberman</h1>
        <p>React + Vite játékszkenner projekt indul.</p>
        <div className="mode-switcher">
          <button type="button" className={activeView === "game" ? "active" : ""} onClick={() => handleViewChange("game")}>
            Játék
          </button>
          <button type="button" className={activeView === "admin" ? "active" : ""} onClick={() => handleViewChange("admin")}>
            Admin
          </button>
        </div>
        {activeView === "game" && <div className="hud">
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
        </div>}
        {activeView === "admin" ? (
          <section className="editor-panel" aria-label="Level editor">
            <h2>Admin felület</h2>
            <p>Pályák és alap beállítások kezelése.</p>
            <section className="controls-panel" aria-label="Controls configuration">
              <h3>Billentyűzet vezérlés</h3>
              <p>Konfiguráld az irányítást és a bomba gombot. Elérhető preset: Nyilak vagy WASD.</p>
              <div className="editor-actions">
                <button type="button" onClick={() => applyPreset(DEFAULT_CONTROL_BINDINGS, "Nyilak")}>Nyilak preset</button>
                <button type="button" onClick={() => applyPreset(WASD_CONTROL_BINDINGS, "WASD")}>WASD preset</button>
              </div>
              <div className="controls-grid">
                {(Object.keys(ACTION_LABELS) as ControlAction[]).map((action) => (
                  <div key={action} className="control-binding-row">
                    <span>{ACTION_LABELS[action]}</span>
                    <button
                      type="button"
                      className={pendingControlAction === action ? "active" : ""}
                      onClick={() => beginKeyCapture(action)}
                    >
                      {formatKeyCode(controlBindings[action])}
                    </button>
                  </div>
                ))}
              </div>
              {controlMessage && <p className="editor-message">{controlMessage}</p>}
            </section>
            <div className="editor-controls">
              <label>
                Pálya lista
                <select value={editorLevels.some((level) => level.id === selectedLevelId) ? selectedLevelId : editorLevel.id} onChange={(event) => {
                  const selected = editorLevels.find((level) => level.id === event.target.value);
                  if (selected) {
                    selectEditorLevel(selected);
                  }
                }}>
                  {editorLevels.map((level) => (
                    <option key={level.id} value={level.id}>
                      {level.name} ({level.id})
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={() => {
                const freshLevel = createInitialEditorLevel();
                const nextLevels = [...editorLevels, freshLevel];
                persistEditorLevels(nextLevels);
                selectEditorLevel(freshLevel);
                setEditorMessage("Új pálya létrehozva.");
              }}>
                Új pálya
              </button>
              <button type="button" onClick={() => {
                const nextLevels = editorLevels.filter((level) => level.id !== editorLevel.id);
                if (nextLevels.length === 0) {
                  persistEditorLevels([createInitialEditorLevel()]);
                  setEditorLevel(createInitialEditorLevel());
                  setEditorMessage("A lista nem lehet üres, új alappálya létrehozva.");
                  return;
                }
                persistEditorLevels(nextLevels);
                selectEditorLevel(nextLevels[0]);
                setEditorMessage("Pálya törölve.");
              }}>
                Törlés
              </button>
            </div>
            <div className="editor-controls">
              <label>
                Név
                <input value={editorLevel.name} onChange={(event) => setEditorLevel((current) => ({ ...current, name: event.target.value }))} />
              </label>
              <label>
                ID
                <input value={editorLevel.id} onChange={(event) => setEditorLevel((current) => ({ ...current, id: event.target.value }))} />
              </label>
              <label>
                Útvonal
                <input value={editorLevel.path} onChange={(event) => setEditorLevel((current) => ({ ...current, path: event.target.value }))} />
              </label>
              <label>
                Idő
                <input type="number" value={editorLevel.timeLeft} onChange={(event) => setEditorLevel((current) => ({ ...current, timeLeft: Number(event.target.value) }))} />
              </label>
              <label>
                Max bombák
                <input type="number" value={editorLevel.maxActiveBombs} onChange={(event) => setEditorLevel((current) => ({ ...current, maxActiveBombs: Number(event.target.value) }))} />
              </label>
            </div>
            <div className="tool-palette" role="toolbar" aria-label="Editor tools">
              {[
                ["wall", "Fal"],
                ["breakable", "Törhető"],
                ["empty", "Üres"],
                ["player", "Játékos"],
                ["exit", "Kijárat"],
                ["powerup", "Power-up"],
                ["enemy", "Ellenség"],
              ].map(([tool, label]) => (
                <button key={tool} type="button" className={editorTool === tool ? "active" : ""} onClick={() => setEditorTool(tool as typeof editorTool)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="editor-board" role="grid" aria-label="Editor board">
              {editorLevel.layout.map((row, y) =>
                row.split("").map((cell, x) => {
                  const isPlayer = editorLevel.player.x === x && editorLevel.player.y === y;
                  const isExit = editorLevel.exit.x === x && editorLevel.exit.y === y;
                  const isPowerUp = editorLevel.powerUp?.x === x && editorLevel.powerUp?.y === y;
                  const isEnemy = editorLevel.enemies.some((enemy) => enemy.x === x && enemy.y === y);
                  const className = [`cell-editor`, cell === "W" ? "wall" : cell === "B" ? "breakable" : "empty", isPlayer ? "player" : "", isExit ? "exit" : "", isPowerUp ? "powerup" : "", isEnemy ? "enemy" : ""].filter(Boolean).join(" ");

                  return (
                    <button
                      key={`${x}-${y}`}
                      type="button"
                      className={className}
                      onPointerDown={(event) => handleEditorCellPointerDown(x, y, event)}
                      onPointerEnter={() => handleEditorCellPointerEnter(x, y)}
                      onPointerUp={handleEditorCellPointerUp}
                      onPointerCancel={handleEditorCellPointerUp}
                      aria-label={`editor-cell-${x}-${y}`}
                    />
                  );
                })
              )}
            </div>
            <div className="editor-actions">
              <button type="button" onClick={handleExportLevel}>
                Szint export
              </button>
              <button type="button" onClick={handleExportLevelsConfig}>
                Config export
              </button>
              <label className="upload-button">
                Szint import
                <input type="file" accept="application/json" onChange={handleImportLevel} />
              </label>
              <label className="upload-button">
                Config import
                <input type="file" accept="application/json" onChange={handleImportLevelsConfig} />
              </label>
            </div>
            {editorMessage && <p className="editor-message">{editorMessage}</p>}
          </section>
        ) : (
          <>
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
          </>
        )}
      </main>
    </div>
  );
}

export default App;
