import { useEffect, useMemo, useRef, useState } from "react";
import { AdminView } from "@app/components/AdminView";
import { GameView } from "@app/components/GameView";
import { toCellKey } from "@app/board";
import { ACTION_LABELS, formatKeyCode, loadControlBindings, normalizeControlBindings, saveControlBindings, toDirectionByCode, type ControlAction, type ControlBindings } from "@app/controls";
import { deleteLevel as deleteLevelApi, listLevels, saveLevel } from "@/api/levels";
import { getSettings, saveSettings } from "@/api/settings";
import { useGameAudio } from "@app/hooks/useGameAudio";
import { advanceToNextLevel, clearGameStateFromStorage, createInitialGameState, getAvailableLevels, hasNextLevel, loadGameStateFromStorage, movePlayer, placeBomb, saveCustomLevelsToStorage, saveGameStateToStorage, saveLevelsConfigToStorage, tickGame, toggleAudio, togglePause } from "@game/engine";
import { buildLayoutFromGrid, createInitialEditorLevel, normalizeEditorLevel, parseLevelsConfig, serializeLevelToJson, serializeLevelsConfigToJson, validateLevel, type EditorLevelDraft } from "@game/levelEditor";

type EditorTool = "wall" | "breakable" | "empty" | "player" | "exit" | "powerup" | "enemy";
const CONTROL_SETTINGS_KEY = "controls.default";

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") {
    return true;
  }

  return target.isContentEditable;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toEditorLevelFromApiItem(item: unknown): EditorLevelDraft | null {
  if (!isRecord(item)) {
    return null;
  }

  const levelKey = typeof item.level_key === "string" ? item.level_key.trim() : "";
  if (!levelKey) {
    return null;
  }

  const payload = isRecord(item.payload_json) ? item.payload_json : {};
  const payloadLayout = Array.isArray(payload.layout) ? payload.layout.filter((row): row is string => typeof row === "string") : undefined;

  return normalizeEditorLevel({
    ...(payload as Partial<EditorLevelDraft>),
    id: levelKey,
    name: typeof item.name === "string" && item.name.trim() ? item.name : typeof payload.name === "string" ? payload.name : levelKey,
    path: typeof item.path === "string" && item.path.trim() ? item.path : typeof payload.path === "string" ? payload.path : `${levelKey}.json`,
    layout: payloadLayout,
  });
}

function App() {
  const [gameState, setGameState] = useState(() => loadGameStateFromStorage() ?? createInitialGameState());
  useGameAudio(gameState);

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
  const [editorTool, setEditorTool] = useState<EditorTool>("wall");
  const [editorMessage, setEditorMessage] = useState<string>("");
  const isPaintingRef = useRef(false);
  const directionByCode = useMemo(() => toDirectionByCode(controlBindings), [controlBindings]);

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
    let isDisposed = false;

    const loadRuntimeLevelsConfig = async () => {
      try {
        const response = await fetch("./config/levels.json", { cache: "no-store" });
        if (!response.ok || isDisposed) {
          return;
        }

        const payload = await response.text();
        const parsed = parseLevelsConfig(payload);
        const localLevels = parsed.levels.map((level) => normalizeEditorLevel(level));
        if (localLevels.length === 0 || isDisposed) {
          return;
        }

        persistEditorLevels(localLevels);
        saveLevelsConfigToStorage(localLevels);
        setSelectedLevelId((currentId) => {
          if (localLevels.some((level) => level.id === currentId)) {
            return currentId;
          }

          return localLevels[0].id;
        });
        setEditorLevel((currentLevel) => {
          const selected = localLevels.find((level) => level.id === currentLevel.id);
          return selected ?? localLevels[0];
        });
      } catch {
        // Local runtime config is optional; keep bundled/storage levels on failure.
      }
    };

    const syncOnlineLevels = async () => {
      let response;
      try {
        response = await listLevels();
      } catch {
        return;
      }

      if (!response.ok) {
        return;
      }

      const items: unknown[] = Array.isArray(response.items) ? response.items : [];
      const onlineLevels = items.map(toEditorLevelFromApiItem).filter((level): level is EditorLevelDraft => level !== null);
      if (onlineLevels.length === 0 || isDisposed) {
        return;
      }

      persistEditorLevels(onlineLevels);
      saveLevelsConfigToStorage(onlineLevels);
      setSelectedLevelId((currentId) => {
        if (onlineLevels.some((level) => level.id === currentId)) {
          return currentId;
        }

        return onlineLevels[0].id;
      });
      setEditorLevel((currentLevel) => {
        const selected = onlineLevels.find((level) => level.id === currentLevel.id);
        return selected ?? onlineLevels[0];
      });

      setGameState((currentState) => {
        if (currentState.status === "playing" && currentState.score === 0 && currentState.bombs.length === 0) {
          return createInitialGameState(currentState.levelIndex);
        }

        return currentState;
      });
    };

    void loadRuntimeLevelsConfig().then(syncOnlineLevels);

    return () => {
      isDisposed = true;
    };
  }, []);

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
    setGameState(freshState);
    setShowResetOverlay(false);
  };

  const handleResetCancel = () => {
    setShowResetOverlay(false);
  };

  const handleWinAction = () => {
    const nextState = hasNextLevel(gameState) ? advanceToNextLevel(gameState) : createInitialGameState();
    clearGameStateFromStorage();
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

  const selectEditorLevelById = (levelId: string) => {
    const selected = editorLevels.find((level) => level.id === levelId);
    if (selected) {
      selectEditorLevel(selected);
    }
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

  const handleExportOnlineLevelsConfig = async () => {
    const response = await listLevels();
    if (!response.ok) {
      setEditorMessage(response.error ?? response.message ?? "Nem sikerült online pályákat exportálni.");
      return;
    }

    const items: unknown[] = Array.isArray(response.items) ? response.items : [];
    const onlineLevels = items.map(toEditorLevelFromApiItem).filter((level): level is EditorLevelDraft => level !== null);
    if (onlineLevels.length === 0) {
      setEditorMessage("Nincs exportálható online pálya.");
      return;
    }

    const payload = serializeLevelsConfigToJson(onlineLevels);
    await saveConfigFile(payload, "levels.json");
    setEditorMessage(`Online konfiguráció exportálva (${onlineLevels.length} pálya).`);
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

  const handleSaveLevelOnline = async () => {
    const normalizedLevel = normalizeEditorLevel(editorLevel);
    const issues = validateLevel(normalizedLevel);
    if (issues.length > 0) {
      setEditorMessage(issues.join(" \n"));
      return;
    }

    const response = await saveLevel({
      level_key: normalizedLevel.id,
      name: normalizedLevel.name,
      path: normalizedLevel.path,
      payload_json: normalizedLevel,
    });

    if (!response.ok) {
      setEditorMessage(response.error ?? response.message ?? "Nem sikerült az online mentés.");
      return;
    }

    const savedLevel = toEditorLevelFromApiItem(response.item) ?? normalizedLevel;
    const nextLevels = [...editorLevels.filter((level) => level.id !== savedLevel.id), savedLevel];
    persistEditorLevels(nextLevels);
    saveLevelsConfigToStorage(nextLevels);
    setEditorLevel(savedLevel);
    setSelectedLevelId(savedLevel.id);
    setEditorMessage(response.message ?? "Online mentés sikeres.");
  };

  const handleLoadLevelsOnline = async () => {
    const response = await listLevels();
    if (!response.ok) {
      setEditorMessage(response.error ?? response.message ?? "Nem sikerült betölteni az online pályákat.");
      return;
    }

    const items: unknown[] = Array.isArray(response.items) ? response.items : [];
    const onlineLevels = items.map(toEditorLevelFromApiItem).filter((level): level is EditorLevelDraft => level !== null);

    if (onlineLevels.length === 0) {
      setEditorMessage("Online pálya nem található, maradt a lokális lista.");
      return;
    }

    persistEditorLevels(onlineLevels);
    saveLevelsConfigToStorage(onlineLevels);
    setEditorLevel(onlineLevels[0]);
    setSelectedLevelId(onlineLevels[0].id);
    setEditorMessage(`Online pályák betöltve (${onlineLevels.length}).`);
  };

  const handleDeleteLevelOnline = async () => {
    const levelId = editorLevel.id.trim();
    if (!levelId) {
      setEditorMessage("Az online törléshez érvényes pálya ID szükséges.");
      return;
    }

    const response = await deleteLevelApi(levelId);
    if (!response.ok) {
      setEditorMessage(response.error ?? response.message ?? "Nem sikerült törölni az online pályát.");
      return;
    }

    const nextLevels = editorLevels.filter((level) => level.id !== levelId);
    if (nextLevels.length === 0) {
      const fallback = createInitialEditorLevel();
      persistEditorLevels([fallback]);
      saveLevelsConfigToStorage([fallback]);
      setEditorLevel(fallback);
      setSelectedLevelId(fallback.id);
      setEditorMessage("Online pálya törölve. Új alappálya létrehozva.");
      return;
    }

    persistEditorLevels(nextLevels);
    saveLevelsConfigToStorage(nextLevels);
    setEditorLevel(nextLevels[0]);
    setSelectedLevelId(nextLevels[0].id);
    setEditorMessage(response.message ?? "Online pálya törölve.");
  };

  const handleSaveControlsOnline = async () => {
    const response = await saveSettings({
      settings_key: CONTROL_SETTINGS_KEY,
      payload_json: controlBindings,
    });

    if (!response.ok) {
      setControlMessage(response.error ?? response.message ?? "Nem sikerült online menteni a vezérlést.");
      return;
    }

    setControlMessage(response.message ?? "Vezérlés online mentve.");
  };

  const handleLoadControlsOnline = async () => {
    const response = await getSettings(CONTROL_SETTINGS_KEY);
    if (!response.ok) {
      setControlMessage(response.error ?? response.message ?? "Nem sikerült betölteni az online vezérlést.");
      return;
    }

    const payload = isRecord(response.item) && isRecord(response.item.payload_json) ? response.item.payload_json : {};
    const nextBindings = normalizeControlBindings(payload as Partial<ControlBindings>);
    setControlBindings(nextBindings);
    setPendingControlAction(null);
    setControlMessage(response.message ?? "Vezérlés online betöltve.");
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
          <AdminView
            editorLevels={editorLevels}
            editorLevel={editorLevel}
            selectedLevelId={selectedLevelId}
            editorTool={editorTool}
            editorMessage={editorMessage}
            onSelectLevelById={selectEditorLevelById}
            onCreateLevel={() => {
              const freshLevel = createInitialEditorLevel();
              const nextLevels = [...editorLevels, freshLevel];
              persistEditorLevels(nextLevels);
              selectEditorLevel(freshLevel);
              setEditorMessage("Új pálya létrehozva.");
            }}
            onDeleteLevel={() => {
              const nextLevels = editorLevels.filter((level) => level.id !== editorLevel.id);
              if (nextLevels.length === 0) {
                const fallback = createInitialEditorLevel();
                persistEditorLevels([fallback]);
                selectEditorLevel(fallback);
                setEditorMessage("A lista nem lehet üres, új alappálya létrehozva.");
                return;
              }
              persistEditorLevels(nextLevels);
              selectEditorLevel(nextLevels[0]);
              setEditorMessage("Pálya törölve.");
            }}
            onSetEditorTool={setEditorTool}
            onSetEditorLevelName={(value) => setEditorLevel((current) => ({ ...current, name: value }))}
            onSetEditorLevelId={(value) => setEditorLevel((current) => ({ ...current, id: value }))}
            onSetEditorLevelPath={(value) => setEditorLevel((current) => ({ ...current, path: value }))}
            onSetEditorLevelTimeLeft={(value) => setEditorLevel((current) => ({ ...current, timeLeft: value }))}
            onSetEditorLevelMaxBombs={(value) => setEditorLevel((current) => ({ ...current, maxActiveBombs: value }))}
            onEditorCellPointerDown={(x, y, event) => handleEditorCellPointerDown(x, y, event)}
            onEditorCellPointerEnter={handleEditorCellPointerEnter}
            onEditorCellPointerUp={handleEditorCellPointerUp}
            onExportLevel={handleExportLevel}
            onExportLevelsConfig={handleExportLevelsConfig}
            onExportOnlineLevelsConfig={handleExportOnlineLevelsConfig}
            onImportLevel={handleImportLevel}
            onImportLevelsConfig={handleImportLevelsConfig}
            onSaveLevelOnline={handleSaveLevelOnline}
            onLoadLevelsOnline={handleLoadLevelsOnline}
            onDeleteLevelOnline={handleDeleteLevelOnline}
            controlBindings={controlBindings}
            pendingControlAction={pendingControlAction}
            controlMessage={controlMessage}
            onBeginKeyCapture={beginKeyCapture}
            onApplyPreset={applyPreset}
            onSaveControlsOnline={handleSaveControlsOnline}
            onLoadControlsOnline={handleLoadControlsOnline}
          />
        ) : (
          <GameView
            gameState={gameState}
            board={board}
            bombSet={bombSet}
            enemySet={enemySet}
            deadEnemySet={deadEnemySet}
            blastSet={blastSet}
            powerUpKey={powerUpKey}
            exitKey={exitKey}
            allEnemiesCleared={allEnemiesCleared}
            exitBlink={exitBlink}
            showResetOverlay={showResetOverlay}
            onWinAction={handleWinAction}
            onResetRequest={handleResetRequest}
            onResetConfirm={handleResetConfirm}
            onResetCancel={handleResetCancel}
            onTogglePause={handleTogglePause}
            onMove={handleMove}
            onPlaceBomb={handlePlaceBomb}
          />
        )}
      </main>
    </div>
  );
}

export default App;
