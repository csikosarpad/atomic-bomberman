import { hasNextLevel, type CellType, type GameState } from "@game/engine";
import { resolveCellClass, toCellKey } from "@app/board";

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
}: GameViewProps) {
  return (
    <>
      {(gameState.status === "won" || gameState.status === "lost") && (
        <div className="overlay" role="status" aria-live="polite">
          <h2>{gameState.status === "won" ? "Győztél!" : "Vesztettél!"}</h2>
          <p>{gameState.status === "won" ? "Elérted a kijáratot." : "A bomba, egy szörny vagy az idő elvitt."}</p>
          {gameState.status === "won" ? (
            <button type="button" onClick={onWinAction}>
              {hasNextLevel(gameState) ? "Következő szint" : "Új játék"}
            </button>
          ) : (
            <button type="button" onClick={onResetRequest}>
              Újrapróbálás
            </button>
          )}
        </div>
      )}
      {gameState.status === "paused" && (
        <div className="overlay" role="status" aria-live="polite">
          <h2>Szünet</h2>
          <p>A játék megállítva. Nyomj P-t vagy Resume gombot a folytatáshoz.</p>
          <button type="button" onClick={onTogglePause}>
            Folytatás
          </button>
        </div>
      )}
      {showResetOverlay && (
        <dialog className="overlay" open aria-label="Reset confirmation">
          <h2>Újrakezdés?</h2>
          <p>A mentett állapot törlődik, és új játék kezdődik.</p>
          <div className="overlay-actions">
            <button type="button" onClick={onResetConfirm}>
              Igen
            </button>
            <button type="button" onClick={onResetCancel}>
              Mégsem
            </button>
          </div>
        </dialog>
      )}
      <div className="mobile-controls" aria-label="Mobile controls">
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
  );
}
