import type { ChangeEvent, PointerEvent } from "react";
import type { EditorLevelDraft } from "@game/levelEditor";
import { ACTION_LABELS, DEFAULT_CONTROL_BINDINGS, formatKeyCode, type ControlAction, type ControlBindings, WASD_CONTROL_BINDINGS } from "@app/controls";
import type { TranslationSet } from "@app/i18n";

type EditorTool = "wall" | "breakable" | "empty" | "player" | "exit" | "powerup" | "enemy";

interface AdminViewProps {
  editorLevels: EditorLevelDraft[];
  editorLevel: EditorLevelDraft;
  selectedLevelId: string;
  editorTool: EditorTool;
  editorMessage: string;
  onSelectLevelById: (id: string) => void;
  onCreateLevel: () => void;
  onDeleteLevel: () => void;
  onSetEditorTool: (tool: EditorTool) => void;
  onSetEditorLevelName: (value: string) => void;
  onSetEditorLevelId: (value: string) => void;
  onSetEditorLevelPath: (value: string) => void;
  onSetEditorLevelTimeLeft: (value: number) => void;
  onSetEditorLevelMaxBombs: (value: number) => void;
  onEditorCellPointerDown: (x: number, y: number, event: PointerEvent<HTMLButtonElement>) => void;
  onEditorCellPointerEnter: (x: number, y: number) => void;
  onEditorCellPointerUp: (event: PointerEvent<HTMLButtonElement>) => void;
  onExportLevel: () => void;
  onExportLevelsConfig: () => void;
  onExportOnlineLevelsConfig: () => void;
  onSaveLevelOnline: () => void;
  onLoadLevelsOnline: () => void;
  onDeleteLevelOnline: () => void;
  onImportLevel: (event: ChangeEvent<HTMLInputElement>) => void;
  onImportLevelsConfig: (event: ChangeEvent<HTMLInputElement>) => void;
  controlBindings: ControlBindings;
  pendingControlAction: ControlAction | null;
  controlMessage: string;
  onBeginKeyCapture: (action: ControlAction) => void;
  onApplyPreset: (preset: ControlBindings, name: string) => void;
  onSaveControlsOnline: () => void;
  onLoadControlsOnline: () => void;
  t: (key: keyof TranslationSet, values?: Record<string, string | number>) => string;
}

export function AdminView({
  editorLevels,
  editorLevel,
  selectedLevelId,
  editorTool,
  editorMessage,
  onSelectLevelById,
  onCreateLevel,
  onDeleteLevel,
  onSetEditorTool,
  onSetEditorLevelName,
  onSetEditorLevelId,
  onSetEditorLevelPath,
  onSetEditorLevelTimeLeft,
  onSetEditorLevelMaxBombs,
  onEditorCellPointerDown,
  onEditorCellPointerEnter,
  onEditorCellPointerUp,
  onExportLevel,
  onExportLevelsConfig,
  onExportOnlineLevelsConfig,
  onSaveLevelOnline,
  onLoadLevelsOnline,
  onDeleteLevelOnline,
  onImportLevel,
  onImportLevelsConfig,
  controlBindings,
  pendingControlAction,
  controlMessage,
  onBeginKeyCapture,
  onApplyPreset,
  onSaveControlsOnline,
  onLoadControlsOnline,
  t,
}: AdminViewProps) {
  return (
    <section className="editor-panel" aria-label="Level editor">
      <h2>{t("adminTitle")}</h2>
      <p>{t("adminSubtitle")}</p>

      <section className="controls-panel" aria-label="Controls configuration">
        <h3>{t("controlsTitle")}</h3>
        <p>{t("controlsSubtitle")}</p>
        <div className="editor-actions">
          <button type="button" onClick={() => onApplyPreset(DEFAULT_CONTROL_BINDINGS, t("arrowsPreset"))}>
            {t("arrowsPreset")}
          </button>
          <button type="button" onClick={() => onApplyPreset(WASD_CONTROL_BINDINGS, t("wasdPreset"))}>
            {t("wasdPreset")}
          </button>
          <button type="button" onClick={onSaveControlsOnline}>
            {t("controlsSaveOnline")}
          </button>
          <button type="button" onClick={onLoadControlsOnline}>
            {t("controlsLoadOnline")}
          </button>
        </div>
        <div className="controls-grid">
          {(Object.keys(ACTION_LABELS) as ControlAction[]).map((action) => (
            <div key={action} className="control-binding-row">
              <span>{ACTION_LABELS[action]}</span>
              <button type="button" className={pendingControlAction === action ? "active" : ""} onClick={() => onBeginKeyCapture(action)}>
                {formatKeyCode(controlBindings[action])}
              </button>
            </div>
          ))}
        </div>
        {controlMessage && <p className="editor-message">{controlMessage}</p>}
      </section>

      <div className="editor-controls buttons">
        <label>
          {t("levelListLabel")}
          <select value={editorLevels.some((level) => level.id === selectedLevelId) ? selectedLevelId : editorLevel.id} onChange={(event) => onSelectLevelById(event.target.value)}>
            {editorLevels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name} ({level.id})
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onCreateLevel}>
          {t("newLevel")}
        </button>
        <button type="button" onClick={onDeleteLevel}>
          {t("delete")}
        </button>
      </div>

      <div className="editor-controls inputs">
        <label>
          {t("name")}
          <input value={editorLevel.name} onChange={(event) => onSetEditorLevelName(event.target.value)} />
        </label>
        <label>
          ID
          <input value={editorLevel.id} onChange={(event) => onSetEditorLevelId(event.target.value)} />
        </label>
        <label>
          {t("path")}
          <input value={editorLevel.path} onChange={(event) => onSetEditorLevelPath(event.target.value)} />
        </label>
        <label>
          {t("time")}
          <input type="number" value={editorLevel.timeLeft} onChange={(event) => onSetEditorLevelTimeLeft(Number(event.target.value))} />
        </label>
        <label>
          {t("maxBombs")}
          <input type="number" value={editorLevel.maxActiveBombs} onChange={(event) => onSetEditorLevelMaxBombs(Number(event.target.value))} />
        </label>
      </div>

      <div className="tool-palette" role="toolbar" aria-label={t("toolsAria")}>
        {[
          ["wall", t("toolWall")],
          ["breakable", t("toolBreakable")],
          ["empty", t("toolEmpty")],
          ["player", t("toolPlayer")],
          ["exit", t("toolExit")],
          ["powerup", t("toolPowerUp")],
          ["enemy", t("toolEnemy")],
        ].map(([tool, label]) => (
          <button key={tool} type="button" className={editorTool === tool ? "active" : ""} onClick={() => onSetEditorTool(tool as EditorTool)}>
            {label}
          </button>
        ))}
      </div>

      <div className="editor-board" role="grid" aria-label={t("levelEditorAria")}>
        {editorLevel.layout.map((row, y) =>
          row.split("").map((cell, x) => {
            const isPlayer = editorLevel.player.x === x && editorLevel.player.y === y;
            const isExit = editorLevel.exit.x === x && editorLevel.exit.y === y;
            const isPowerUp = editorLevel.powerUp?.x === x && editorLevel.powerUp?.y === y;
            const isEnemy = editorLevel.enemies.some((enemy) => enemy.x === x && enemy.y === y);
            const className = [
              "cell-editor",
              cell === "W" ? "wall" : cell === "B" ? "breakable" : "empty",
              isPlayer ? "player" : "",
              isExit ? "exit" : "",
              isPowerUp ? "powerup" : "",
              isEnemy ? "enemy" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={`${x}-${y}`}
                type="button"
                className={className}
                onPointerDown={(event) => onEditorCellPointerDown(x, y, event)}
                onPointerEnter={() => onEditorCellPointerEnter(x, y)}
                onPointerUp={onEditorCellPointerUp}
                onPointerCancel={onEditorCellPointerUp}
                aria-label={`editor-cell-${x}-${y}`}
              />
            );
          })
        )}
      </div>

      <div className="editor-action-group editor-action-group--online">
        <p className="editor-action-group-title">{t("onlineGroupTitle")}</p>
        <button type="button" onClick={onSaveLevelOnline}>
          {t("levelSaveOnline")}
        </button>
        <button type="button" onClick={onLoadLevelsOnline}>
          {t("levelsLoadOnline")}
        </button>
        <button type="button" onClick={onDeleteLevelOnline}>
          {t("levelDeleteOnline")}
        </button>
      </div>

      <div className="editor-action-group editor-action-group--local">
        <p className="editor-action-group-title">{t("localGroupTitle")}</p>
        <button type="button" onClick={onExportLevel}>
          {t("exportLevel")}
        </button>
        <button type="button" onClick={onExportLevelsConfig}>
          {t("exportLevelsConfig")}
        </button>
        <button type="button" onClick={onExportOnlineLevelsConfig}>
          {t("exportOnlineLevelsConfig")}
        </button>
        <label className="upload-button">
          {t("importLevel")}
          <input type="file" accept="application/json" onChange={onImportLevel} />
        </label>
        <label className="upload-button">
          {t("importLevelsConfig")}
          <input type="file" accept="application/json" onChange={onImportLevelsConfig} />
        </label>
      </div>

      {editorMessage && <p className="editor-message">{editorMessage}</p>}
    </section>
  );
}
