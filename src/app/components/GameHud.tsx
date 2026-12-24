import type { GameState } from "@game/engine";
import type { TranslationSet } from "@app/i18n";

interface GameHudProps {
  gameState: GameState;
  onTogglePause: () => void;
  onToggleAudio: () => void;
  onResetRequest: () => void;
  t: (key: keyof TranslationSet, values?: Record<string, string | number>) => string;
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.max(0, totalSeconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function Stat({
  icon,
  value,
  label,
  tone,
}: {
  icon: string;
  value: string | number;
  label: string;
  tone?: "danger" | "warning" | "cyan";
}) {
  return (
    <div className={`hud-stat hud-stat--${tone ?? "neutral"}`} aria-label={`${label}: ${value}`}>
      <span className="hud-stat-icon" aria-hidden="true">{icon}</span>
      <span className="hud-stat-value">{value}</span>
    </div>
  );
}

export function GameHud({ gameState, onTogglePause, onToggleAudio, onResetRequest, t }: GameHudProps) {
  const minutes = formatTime(gameState.timeLeft);
  const aliveEnemies = gameState.enemies.filter((enemy) => enemy.alive).length;

  return (
    <section className="game-hud" aria-label="Game status">
      <div className="hud-brand" aria-label={`${t("levelPrefix")} ${gameState.levelIndex + 1}`}>
        <span className="hud-brand-mark">AB</span>
        <span className="hud-brand-level">{String(gameState.levelIndex + 1).padStart(2, "0")}</span>
      </div>

      <div className="hud-timer" aria-label={`${t("timePrefix")}: ${gameState.timeLeft} seconds`}>
        <span className="hud-timer-icon" aria-hidden="true">◷</span>
        <span className="hud-timer-value">{minutes}</span>
        <span className="hud-score">{String(gameState.score).padStart(4, "0")}</span>
      </div>

      <div className="hud-stats">
        <Stat icon="☠" value={aliveEnemies} label={t("enemiesPrefix")} tone="danger" />
        <Stat icon="◆" value={gameState.player.lives} label={t("livesPrefix")} tone="warning" />
        <Stat icon="▰" value={gameState.maxActiveBombs} label={t("bombsPrefix")} tone="cyan" />
        <Stat icon="⚡" value={`x${gameState.player.speed}`} label={t("speedPrefix")} tone="warning" />
      </div>

      <div className="hud-actions">
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={gameState.status === "paused" ? t("pauseResume") : t("pause")}
          title={gameState.status === "paused" ? t("pauseResume") : t("pause")}
        >
          {gameState.status === "paused" ? "▶" : "Ⅱ"}
        </button>
        <button
          type="button"
          className={gameState.audioEnabled ? "active" : ""}
          onClick={onToggleAudio}
          aria-label={`${t("audioLabel")}: ${gameState.audioEnabled ? t("audioOn") : t("audioOff")}`}
          title={`${t("audioLabel")}: ${gameState.audioEnabled ? t("audioOn") : t("audioOff")}`}
        >
          {gameState.audioEnabled ? "♪" : "×"}
        </button>
        <button type="button" onClick={onResetRequest} aria-label={t("reset")} title={t("reset")}>
          ↺
        </button>
      </div>
    </section>
  );
}
