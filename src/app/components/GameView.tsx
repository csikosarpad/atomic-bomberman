import { hasNextLevel, type GameState } from "@game/engine";
import type { TranslationSet } from "@app/i18n";
import { PixiGameBoard } from "@app/components/PixiGameBoard";
import { GameHud } from "@app/components/GameHud";

interface GameViewProps {
  gameState: GameState;
  showResetOverlay: boolean;
  onWinAction: () => void;
  onResetRequest: () => void;
  onResetConfirm: () => void;
  onResetCancel: () => void;
  onTogglePause: () => void;
  onToggleAudio: () => void;
  onMove: (direction: "up" | "down" | "left" | "right") => void;
  onPlaceBomb: () => void;
  t: (key: keyof TranslationSet, values?: Record<string, string | number>) => string;
}

export function GameView({
  gameState,
  showResetOverlay,
  onWinAction,
  onResetRequest,
  onResetConfirm,
  onResetCancel,
  onTogglePause,
  onToggleAudio,
  onMove,
  onPlaceBomb,
  t,
}: GameViewProps) {
  return (
    <>
      <div className="game-stage">
        <GameHud
          gameState={gameState}
          onTogglePause={onTogglePause}
          onToggleAudio={onToggleAudio}
          onResetRequest={onResetRequest}
          t={t}
        />
        <PixiGameBoard gameState={gameState} label={t("gameBoardLabel")} />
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
      </div>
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
    </>
  );
}
