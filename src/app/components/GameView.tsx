import { hasNextLevel, type CellType, type GameState } from "@game/engine";
import { resolveCellClass, toCellKey } from "@app/board";
import type { TranslationSet } from "@app/i18n";

interface GameViewProps {
  gameState: GameState;
  board: CellType[][];
  bombSet: Set<string>;
  enemySet: Set<string>;
  deadEnemySet: Set<string>;
  blastSet: Set<string>;
  powerUpKey: string | null;
  exitKey: string | null;
  allEnemiesCleared: boolean;
  exitBlink: boolean;
  showResetOverlay: boolean;
  onWinAction: () => void;
  onResetRequest: () => void;
  onResetConfirm: () => void;
  onResetCancel: () => void;
  onTogglePause: () => void;
  onMove: (direction: "up" | "down" | "left" | "right") => void;
  onPlaceBomb: () => void;
  t: (key: keyof TranslationSet, values?: Record<string, string | number>) => string;
}

export function GameView({
  gameState,
  board,
  bombSet,
  enemySet,
  deadEnemySet,
  blastSet,
  powerUpKey,
  exitKey,
  allEnemiesCleared,
  exitBlink,
  showResetOverlay,
  onWinAction,
  onResetRequest,
  onResetConfirm,
  onResetCancel,
  onTogglePause,
  onMove,
  onPlaceBomb,
  t,
}: GameViewProps) {
  return (
    <>
      {(gameState.status === "won" || gameState.status === "lost") && (
        <div className="overlay" role="status" aria-live="polite">
          <h2>{gameState.status === "won" ? t("wonTitle") : t("lostTitle")}</h2>
          <p>{gameState.status === "won" ? t("wonMessage") : t("lostMessage")}</p>
          {gameState.status === "won" ? (
            <button type="button" onClick={onWinAction}>
              {hasNextLevel(gameState) ? t("nextLevel") : t("newGame")}
            </button>
          ) : (
            <button type="button" onClick={onResetRequest}>
              {t("retry")}
            </button>
          )}
        </div>
      )}
      {gameState.status === "paused" && (
        <div className="overlay" role="status" aria-live="polite">
          <h2>{t("pausedTitle")}</h2>
          <p>{t("pausedMessage")}</p>
          <button type="button" onClick={onTogglePause}>
            {t("continue")}
          </button>
        </div>
      )}
      {showResetOverlay && (
        <dialog className="overlay" open aria-label="Reset confirmation">
          <h2>{t("resetConfirmTitle")}</h2>
          <p>{t("resetConfirmMessage")}</p>
          <div className="overlay-actions">
            <button type="button" onClick={onResetConfirm}>
              {t("yes")}
            </button>
            <button type="button" onClick={onResetCancel}>
              {t("no")}
            </button>
          </div>
        </dialog>
      )}
      <div className="mobile-controls" aria-label={t("mobileControlsLabel")}>
        <button type="button" className="control-button" onClick={() => onMove("up")}>
          ↑
        </button>
        <div className="control-row">
          <button type="button" className="control-button" onClick={() => onMove("left")}>
            ←
          </button>
          <button type="button" className="control-button bomb-button" onClick={onPlaceBomb}>
            💣
          </button>
          <button type="button" className="control-button" onClick={() => onMove("right")}>
            →
          </button>
        </div>
        <button type="button" className="control-button" onClick={() => onMove("down")}>
          ↓
        </button>
      </div>
      <div className="board" role="grid" aria-label={t("gameBoardLabel")}>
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
  );
}
