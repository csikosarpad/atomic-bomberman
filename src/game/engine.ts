export type CellType = "empty" | "wall" | "breakable";

export interface PlayerState {
  x: number;
  y: number;
  lives: number;
  speed: number;
}

export interface BombState {
  x: number;
  y: number;
  timer: number;
  range: number;
}

export interface ExplosionCell {
  x: number;
  y: number;
}

import levelsConfig from "@config/levels.json";
import type { PowerUpState } from "@game/powerups";
import { createEnemy, type EnemyState } from "@game/enemies";
import { BOARD_COLUMNS, BOARD_ROWS, normalizeLayoutToBoard, shiftBoardPosition } from "@game/boardConfig";

export type GameStatus = "playing" | "paused" | "won" | "lost";

interface DeadEnemyRemain extends ExplosionCell {
  ttl: number;
}

export interface GameState {
  levelIndex: number;
  width: number;
  height: number;
  board: CellType[][];
  player: PlayerState;
  bombs: BombState[];
  maxActiveBombs: number;
  explosions: ExplosionCell[];
  timeLeft: number;
  score: number;
  powerUp: PowerUpState | null;
  audioEnabled: boolean;
  enemies: EnemyState[];
  blastPreview: ExplosionCell[];
  exit: ExplosionCell | null;
  status: GameStatus;
  deadEnemyRemains: DeadEnemyRemain[];
}

export const DEFAULT_WIDTH = BOARD_COLUMNS;
export const DEFAULT_HEIGHT = BOARD_ROWS;
const STORAGE_KEY = "atomic-bomberman-save-v1";
const CUSTOM_LEVELS_STORAGE_KEY = "atomic-bomberman-custom-levels-v1";
const LEVELS_CONFIG_STORAGE_KEY = "atomic-bomberman-levels-config-v1";
const INITIAL_LIVES = 3;
const INITIAL_SPEED = 1;
const INITIAL_TIME_LEFT = 90;
const INITIAL_BLAST_RANGE = 2;
const INITIAL_BOMB_TIMER = 3;
const INITIAL_MAX_ACTIVE_BOMBS = 2;
const DEAD_REMAIN_TTL = 3;

type LevelLayoutSymbol = "W" | "B" | ".";

interface LevelEnemyConfig {
  x: number;
  y: number;
}

export interface LevelConfig {
  id: string;
  name: string;
  path?: string;
  timeLeft: number;
  maxActiveBombs: number;
  player: PlayerState;
  exit: ExplosionCell;
  powerUp: PowerUpState | null;
  enemies: LevelEnemyConfig[];
  layout: string[];
}

interface LevelsConfig {
  levels: LevelConfig[];
}

const DEFAULT_LEVEL_INDEX = 0;
const parsedLevelsConfig = levelsConfig as LevelsConfig;

function getDefaultLevel(): LevelConfig {
  return parsedLevelsConfig.levels[DEFAULT_LEVEL_INDEX];
}

function getCustomLevels(): LevelConfig[] {
  if (typeof window === "undefined") {
    return [];
  }

  const rawValue = window.localStorage.getItem(CUSTOM_LEVELS_STORAGE_KEY);
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue) as { levels?: LevelConfig[] };
    return Array.isArray(parsed.levels) ? parsed.levels : [];
  } catch {
    return [];
  }
}

function getStoredLevelsConfig(): LevelConfig[] {
  if (typeof window === "undefined") {
    return [];
  }

  const rawValue = window.localStorage.getItem(LEVELS_CONFIG_STORAGE_KEY);
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue) as { levels?: LevelConfig[] };
    return Array.isArray(parsed.levels) ? parsed.levels : [];
  } catch {
    return [];
  }
}

function mergeLevels(...sources: LevelConfig[][]): LevelConfig[] {
  const merged: LevelConfig[] = [];
  const seenIds = new Set<string>();

  for (const source of sources) {
    for (const level of source) {
      const key = level.id ?? `${level.name}:${level.layout.join("|")}`;
      if (seenIds.has(key)) {
        continue;
      }

      seenIds.add(key);
      merged.push(level);
    }
  }

  return merged;
}

export function getAvailableLevels(): LevelConfig[] {
  return mergeLevels(parsedLevelsConfig.levels, getCustomLevels(), getStoredLevelsConfig()).map((level) => {
    const normalized = normalizeLayoutToBoard(level.layout);
    return {
      ...level,
      layout: normalized.layout,
      player: shiftBoardPosition(level.player, normalized.offset),
      exit: shiftBoardPosition(level.exit, normalized.offset),
      powerUp: level.powerUp ? shiftBoardPosition(level.powerUp, normalized.offset) : null,
      enemies: level.enemies.map((enemy) => shiftBoardPosition(enemy, normalized.offset)),
    };
  });
}

function getLevelByIndex(levelIndex: number): LevelConfig {
  const availableLevels = getAvailableLevels();
  if (availableLevels.length === 0) {
    return getDefaultLevel();
  }

  const clampedIndex = Math.max(0, Math.min(levelIndex, availableLevels.length - 1));
  return availableLevels[clampedIndex];
}

export function getLevelCount(): number {
  return getAvailableLevels().length;
}

function toCellType(symbol: string): CellType {
  const typed = symbol as LevelLayoutSymbol;

  if (typed === "W") {
    return "wall";
  }

  if (typed === "B") {
    return "breakable";
  }

  return "empty";
}

function buildBoardFromLayout(layout: string[]): CellType[][] {
  return layout.map((row) => row.split("").map((symbol) => toCellType(symbol)));
}

function isWalkable(state: GameState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
    return false;
  }

  const cell = state.board[y][x];
  return cell !== "wall" && cell !== "breakable";
}

function decayDeadEnemyRemains(remains: DeadEnemyRemain[]): DeadEnemyRemain[] {
  return remains
    .map((cell) => ({ ...cell, ttl: (cell.ttl ?? DEAD_REMAIN_TTL) - 1 }))
    .filter((cell) => (cell.ttl ?? DEAD_REMAIN_TTL) > 0);
}

function deriveStatus(state: GameState, player: PlayerState): GameStatus {
  const reachedExit = state.exit?.x === player.x && state.exit?.y === player.y;
  const allEnemiesCleared = state.enemies.every((enemy) => !enemy.alive);
  const caughtByEnemy = state.enemies.some((enemy) => enemy.alive && enemy.x === player.x && enemy.y === player.y);

  if (player.lives <= 0 || state.timeLeft <= 0 || caughtByEnemy) {
    return "lost";
  }

  if (reachedExit && allEnemiesCleared) {
    return "won";
  }

  return "playing";
}

export function createInitialGameState(levelIndex = DEFAULT_LEVEL_INDEX): GameState {
  const effectiveLevelIndex = Math.max(0, Math.min(levelIndex, getLevelCount() - 1));
  const level = getLevelByIndex(effectiveLevelIndex);
  const board = buildBoardFromLayout(level.layout);
  const height = board.length;
  const width = board[0]?.length ?? DEFAULT_WIDTH;

  return {
    levelIndex: effectiveLevelIndex,
    width,
    height,
    board,
    player: {
      x: level.player.x,
      y: level.player.y,
      lives: level.player.lives ?? INITIAL_LIVES,
      speed: level.player.speed ?? INITIAL_SPEED,
    },
    bombs: [],
    maxActiveBombs: level.maxActiveBombs ?? INITIAL_MAX_ACTIVE_BOMBS,
    explosions: [],
    timeLeft: level.timeLeft ?? INITIAL_TIME_LEFT,
    score: 0,
    powerUp: level.powerUp,
    audioEnabled: true,
    enemies: level.enemies.map((enemy, index) => createEnemy(enemy.x, enemy.y, `${level.id}:enemy:${index}`)),
    blastPreview: [],
    exit: level.exit,
    status: "playing",
    deadEnemyRemains: [],
  };
}

export function saveGameStateToStorage(state: GameState): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadGameStateFromStorage(): GameState | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rawState = window.localStorage.getItem(STORAGE_KEY);
  if (!rawState) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawState) as Partial<GameState>;
    const rawLevelIndex = parsed.levelIndex ?? DEFAULT_LEVEL_INDEX;
    const normalizedLevelIndex = Math.max(0, Math.min(rawLevelIndex, getLevelCount() - 1));
    const fallback = createInitialGameState(normalizedLevelIndex);
    const levelIndexChanged = rawLevelIndex !== normalizedLevelIndex;
    const boardDimensionsChanged =
      parsed.width !== undefined &&
      parsed.height !== undefined &&
      (parsed.width !== fallback.width || parsed.height !== fallback.height);

    return {
      ...fallback,
      ...parsed,
      player: levelIndexChanged || boardDimensionsChanged ? fallback.player : parsed.player ? { ...fallback.player, ...parsed.player } : fallback.player,
      board: levelIndexChanged || boardDimensionsChanged ? fallback.board : parsed.board ?? fallback.board,
      bombs: levelIndexChanged || boardDimensionsChanged ? fallback.bombs : parsed.bombs ?? fallback.bombs,
      maxActiveBombs: levelIndexChanged ? fallback.maxActiveBombs : parsed.maxActiveBombs ?? fallback.maxActiveBombs,
      explosions: levelIndexChanged || boardDimensionsChanged ? fallback.explosions : parsed.explosions ?? fallback.explosions,
      enemies: levelIndexChanged || boardDimensionsChanged
        ? fallback.enemies
        : parsed.enemies?.map((enemy, index) => ({
            ...enemy,
            id: enemy.id ?? `${fallback.enemies[index]?.id ?? `loaded:enemy:${index}`}`,
          })) ?? fallback.enemies,
      blastPreview: levelIndexChanged || boardDimensionsChanged ? fallback.blastPreview : parsed.blastPreview ?? fallback.blastPreview,
      exit: levelIndexChanged || boardDimensionsChanged ? fallback.exit : parsed.exit ?? fallback.exit,
      deadEnemyRemains: levelIndexChanged || boardDimensionsChanged ? fallback.deadEnemyRemains : parsed.deadEnemyRemains ?? fallback.deadEnemyRemains,
      powerUp: levelIndexChanged || boardDimensionsChanged ? fallback.powerUp : parsed.powerUp ?? fallback.powerUp,
      audioEnabled: parsed.audioEnabled ?? fallback.audioEnabled,
      status: parsed.status ?? fallback.status,
      levelIndex: normalizedLevelIndex,
      timeLeft: levelIndexChanged || boardDimensionsChanged ? fallback.timeLeft : parsed.timeLeft ?? fallback.timeLeft,
      score: parsed.score ?? fallback.score,
      width: boardDimensionsChanged ? fallback.width : parsed.width ?? fallback.width,
      height: boardDimensionsChanged ? fallback.height : parsed.height ?? fallback.height,
    };
  } catch {
    return null;
  }
}

export function clearGameStateFromStorage(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}

export function saveCustomLevelsToStorage(levels: LevelConfig[]): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(CUSTOM_LEVELS_STORAGE_KEY, JSON.stringify({ levels }));
  window.localStorage.setItem(LEVELS_CONFIG_STORAGE_KEY, JSON.stringify({ levels }));
}

export function saveLevelsConfigToStorage(levels: LevelConfig[]): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(LEVELS_CONFIG_STORAGE_KEY, JSON.stringify({ levels }));
}

export function canMove(state: GameState, nextX: number, nextY: number): boolean {
  if (!Number.isInteger(nextX) || !Number.isInteger(nextY)) {
    return false;
  }

  if (!isWalkable(state, nextX, nextY)) {
    return false;
  }

  return true;
}

export function movePlayer(state: GameState, direction: "up" | "down" | "left" | "right"): GameState {
  if (state.status !== "playing") {
    return state;
  }

  const delta = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  }[direction];

  let nextX = state.player.x;
  let nextY = state.player.y;
  let caughtByEnemy = false;
  let collectedPowerUp = state.powerUp;

  for (let step = 0; step < state.player.speed; step += 1) {
    const candidateX = nextX + delta.x;
    const candidateY = nextY + delta.y;
    if (!canMove(state, candidateX, candidateY)) {
      break;
    }

    nextX = candidateX;
    nextY = candidateY;
    caughtByEnemy = state.enemies.some(
      (enemy) => enemy.alive && enemy.x === candidateX && enemy.y === candidateY,
    );
    if (caughtByEnemy) {
      break;
    }
    if (collectedPowerUp?.x === candidateX && collectedPowerUp.y === candidateY) {
      break;
    }
  }

  if (nextX === state.player.x && nextY === state.player.y) {
    return state;
  }

  const nextState = {
    ...state,
    player: { ...state.player, x: nextX, y: nextY },
  };
  const status = deriveStatus(nextState, nextState.player);

  if (collectedPowerUp?.x === nextX && collectedPowerUp.y === nextY) {
    const collected = collectedPowerUp.type;
    return {
      ...nextState,
      powerUp: null,
      player: {
        ...nextState.player,
        lives: collected === "bomb"
          ? nextState.player.lives + 1 - (caughtByEnemy ? 1 : 0)
          : Math.max(0, nextState.player.lives - (caughtByEnemy ? 1 : 0)),
        speed: collected === "speed" ? nextState.player.speed + 1 : nextState.player.speed,
      },
      status,
    };
  }

  return {
    ...nextState,
    player: caughtByEnemy
      ? { ...nextState.player, lives: Math.max(0, nextState.player.lives - 1) }
      : nextState.player,
    status,
  };
}

export function placeBomb(state: GameState): GameState {
  if (state.status !== "playing") {
    return state;
  }

  if (state.bombs.length >= state.maxActiveBombs) {
    return state;
  }

  if (state.bombs.some((bomb) => bomb.x === state.player.x && bomb.y === state.player.y)) {
    return state;
  }

  return {
    ...state,
    bombs: [...state.bombs, { x: state.player.x, y: state.player.y, timer: INITIAL_BOMB_TIMER, range: INITIAL_BLAST_RANGE }],
    blastPreview: [],
  };
}

function getBlastCells(state: GameState, x: number, y: number, range: number): ExplosionCell[] {
  const cells: ExplosionCell[] = [{ x, y }];

  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    for (let step = 1; step <= range; step += 1) {
      const nextX = x + dx * step;
      const nextY = y + dy * step;

      if (nextX < 0 || nextY < 0 || nextX >= state.width || nextY >= state.height) {
        break;
      }

      const cell = state.board[nextY][nextX];
      if (cell === "wall") {
        break;
      }

      cells.push({ x: nextX, y: nextY });

      if (cell === "breakable") {
        break;
      }
    }
  }

  return cells;
}

export function tickGame(state: GameState): GameState {
  if (state.status === "paused") {
    return state;
  }

  const nextDeadEnemyRemains = decayDeadEnemyRemains(state.deadEnemyRemains);

  if (state.status !== "playing") {
    return {
      ...state,
      deadEnemyRemains: nextDeadEnemyRemains,
    };
  }

  const tickingBombs = state.bombs.map((bomb) => ({ ...bomb, timer: bomb.timer - 1 }));
  const nextBombs = tickingBombs.filter((bomb) => bomb.timer > 0);

  const explodingBombs = tickingBombs.filter((bomb) => bomb.timer <= 0);
  const explosionCells = explodingBombs.flatMap((bomb) => getBlastCells(state, bomb.x, bomb.y, bomb.range));

  const board = state.board.map((row) => [...row]);
  explosionCells.forEach(({ x, y }) => {
    if (board[y][x] === "breakable") {
      board[y][x] = "empty";
    }
  });

  const aliveEnemies = state.enemies.filter((enemy) => enemy.alive);
  const blastedEnemies = aliveEnemies.filter((enemy) => explosionCells.some(({ x, y }) => enemy.x === x && enemy.y === y));
  const survivors = aliveEnemies.filter((enemy) => !blastedEnemies.some((blastedEnemy) => blastedEnemy.id === enemy.id));
  const occupiedCells = new Set(survivors.map((enemy) => `${enemy.x},${enemy.y}`));
  const movedEnemies: EnemyState[] = [];
  for (const enemy of survivors) {
    occupiedCells.delete(`${enemy.x},${enemy.y}`);
    const movedEnemy = moveEnemy(state, enemy, occupiedCells);
    movedEnemies.push(movedEnemy);
    occupiedCells.add(`${movedEnemy.x},${movedEnemy.y}`);
  }
  const deadEnemies = [
    ...state.enemies.filter((enemy) => !enemy.alive),
    ...blastedEnemies.map((enemy) => ({ ...enemy, alive: false, trapped: false })),
  ];
  const enemies = [
    ...deadEnemies,
    ...movedEnemies.map((enemy) => ({ ...enemy, trapped: isTrapped(state, enemy.x, enemy.y) })),
  ];

  const scoreGain = explosionCells.filter(({ x, y }) => state.board[y][x] === "breakable").length;
  const nextScore = state.score + scoreGain;
  const playerHit = explosionCells.some(({ x, y }) => state.player.x === x && state.player.y === y);
  const playerCaughtByEnemy = movedEnemies.some((enemy) => enemy.x === state.player.x && enemy.y === state.player.y);
  const playerDefeatedThisTick = playerHit || playerCaughtByEnemy;
  const nextPlayer = playerDefeatedThisTick ? { ...state.player, lives: Math.max(0, state.player.lives - 1) } : state.player;

  const nextEnemies = enemies.map((enemy) => {
    if (explosionCells.some(({ x, y }) => enemy.x === x && enemy.y === y)) {
      return { ...enemy, alive: false, trapped: false };
    }

    return enemy;
  });

  const allEnemiesCleared = nextEnemies.every((enemy) => !enemy.alive);
  const exitReached = state.exit?.x === nextPlayer.x && state.exit?.y === nextPlayer.y;
  let nextStatus: GameStatus = state.status;

  if (playerDefeatedThisTick || nextPlayer.lives <= 0 || state.timeLeft <= 1) {
    nextStatus = "lost";
  } else if (exitReached && allEnemiesCleared) {
    nextStatus = "won";
  }

  const deadEnemyRemains = [
    ...nextDeadEnemyRemains,
    ...blastedEnemies.map((enemy) => ({ x: enemy.x, y: enemy.y, ttl: DEAD_REMAIN_TTL })),
  ].filter((cell, index, cells) => cells.findIndex((candidate) => candidate.x === cell.x && candidate.y === cell.y) === index);

  return {
    ...state,
    bombs: nextBombs,
    explosions: explosionCells,
    board,
    timeLeft: Math.max(0, state.timeLeft - 1),
    score: nextScore,
    enemies: nextEnemies,
    blastPreview: [],
    player: nextPlayer,
    status: nextStatus,
    deadEnemyRemains,
  };
}

function isTrapped(state: GameState, x: number, y: number): boolean {
  const neighbors = [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 },
  ];

  return neighbors.every(({ x: nextX, y: nextY }) => {
    if (nextX < 0 || nextY < 0 || nextX >= state.width || nextY >= state.height) {
      return true;
    }

    const target = state.board[nextY][nextX];
    return target === "wall" || target === "breakable";
  });
}

function moveEnemy(state: GameState, enemy: EnemyState, occupiedCells: Set<string>): EnemyState {
  const getNeighbors = (x: number, y: number) =>
    [
      { x: x + 1, y },
      { x: x - 1, y },
      { x, y: y + 1 },
      { x, y: y - 1 },
    ].filter((next) => isWalkable(state, next.x, next.y) && !occupiedCells.has(`${next.x},${next.y}`));

  const findNextStepToPlayer = (): { x: number; y: number } | null => {
    const startKey = `${enemy.x},${enemy.y}`;
    const targetKey = `${state.player.x},${state.player.y}`;
    const queue: Array<{ x: number; y: number }> = [{ x: enemy.x, y: enemy.y }];
    const visited = new Set<string>([startKey]);
    const previous = new Map<string, string>();

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) {
        break;
      }

      const currentKey = `${current.x},${current.y}`;
      if (currentKey === targetKey) {
        break;
      }

      for (const next of getNeighbors(current.x, current.y)) {
        const nextKey = `${next.x},${next.y}`;
        if (visited.has(nextKey)) {
          continue;
        }

        visited.add(nextKey);
        previous.set(nextKey, currentKey);
        queue.push(next);
      }
    }

    if (!visited.has(targetKey)) {
      return null;
    }

    let stepKey = targetKey;
    let priorKey = previous.get(stepKey);

    while (priorKey && priorKey !== startKey) {
      stepKey = priorKey;
      priorKey = previous.get(stepKey);
    }

    if (!priorKey) {
      return null;
    }

    const [stepX, stepY] = stepKey.split(",").map(Number);
    return { x: stepX, y: stepY };
  };

  const minBombDistance = (x: number, y: number): number => {
    if (state.bombs.length === 0) {
      return Number.POSITIVE_INFINITY;
    }

    return Math.min(...state.bombs.map((bomb) => Math.abs(bomb.x - x) + Math.abs(bomb.y - y)));
  };

  const bombDanger = state.bombs.some((bomb) => Math.abs(bomb.x - enemy.x) + Math.abs(bomb.y - enemy.y) <= 2);

  const candidates = getNeighbors(enemy.x, enemy.y);

  if (bombDanger) {
    const safest = candidates
      .filter(({ x, y }) => !state.bombs.some((bomb) => Math.abs(bomb.x - x) + Math.abs(bomb.y - y) <= 2))
      .sort((a, b) => {
        return minBombDistance(b.x, b.y) - minBombDistance(a.x, a.y);
      })[0];

    if (safest) {
      return { ...enemy, x: safest.x, y: safest.y };
    }
  }

  const chaseStep = findNextStepToPlayer();
  if (chaseStep) {
    return { ...enemy, x: chaseStep.x, y: chaseStep.y };
  }

  const fallback = candidates[0];
  if (!fallback) {
    return enemy;
  }

  return { ...enemy, x: fallback.x, y: fallback.y };
}

export function toggleAudio(state: GameState): GameState {
  return {
    ...state,
    audioEnabled: !state.audioEnabled,
  };
}

export function togglePause(state: GameState): GameState {
  if (state.status === "won" || state.status === "lost") {
    return state;
  }

  return {
    ...state,
    status: state.status === "paused" ? "playing" : "paused",
  };
}

export function hasNextLevel(state: GameState): boolean {
  return state.levelIndex < getLevelCount() - 1;
}

export function advanceToNextLevel(state: GameState): GameState {
  if (!hasNextLevel(state)) {
    return createInitialGameState(DEFAULT_LEVEL_INDEX);
  }

  const nextState = createInitialGameState(state.levelIndex + 1);

  return {
    ...nextState,
    score: state.score,
    player: {
      ...nextState.player,
      lives: state.player.lives,
      speed: state.player.speed,
    },
  };
}
