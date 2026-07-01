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

import type { PowerUpState } from "./powerups";
import { createEnemy, DEFAULT_ENEMY_COUNT, type EnemyState } from "./enemies";

export type GameStatus = "playing" | "won" | "lost";

interface DeadEnemyRemain extends ExplosionCell {
  ttl: number;
}

export interface GameState {
  width: number;
  height: number;
  board: CellType[][];
  player: PlayerState;
  bombs: BombState[];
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

export const DEFAULT_WIDTH = 11;
export const DEFAULT_HEIGHT = 11;
const STORAGE_KEY = "atomic-bomberman-save-v1";

export function createInitialGameState(): GameState {
  const width = DEFAULT_WIDTH;
  const height = DEFAULT_HEIGHT;
  const board = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        return "wall";
      }
      if (x % 2 === 0 && y % 2 === 0) {
        return "wall";
      }
      if (x === 1 && y === 1) {
        return "empty";
      }
      if (x === 2 && y === 1) {
        return "empty";
      }
      if (x === 1 && y === 2) {
        return "empty";
      }
      if (x === width - 2 && y === height - 2) {
        return "empty";
      }
      if (x > 1 && y > 1 && (x + y) % 2 === 0) {
        return "breakable";
      }
      return "empty";
    })
  );

  return {
    width,
    height,
    board,
    player: { x: 1, y: 1, lives: 3, speed: 1 },
    bombs: [],
    explosions: [],
    timeLeft: 90,
    score: 0,
    powerUp: { x: 3, y: 3, type: "bomb" },
    audioEnabled: true,
    enemies: Array.from({ length: DEFAULT_ENEMY_COUNT }, (_, index) =>
      createEnemy(4 + index * 1, 4 + (index % 2) * 1)
    ),
    blastPreview: [],
    exit: { x: width - 2, y: height - 2 },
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
    const fallback = createInitialGameState();

    return {
      ...fallback,
      ...parsed,
      player: {
        ...fallback.player,
        ...(parsed.player ?? {}),
      },
      board: parsed.board ?? fallback.board,
      bombs: parsed.bombs ?? fallback.bombs,
      explosions: parsed.explosions ?? fallback.explosions,
      enemies: parsed.enemies ?? fallback.enemies,
      blastPreview: parsed.blastPreview ?? fallback.blastPreview,
      exit: parsed.exit ?? fallback.exit,
      deadEnemyRemains: parsed.deadEnemyRemains ?? fallback.deadEnemyRemains,
      powerUp: parsed.powerUp ?? fallback.powerUp,
      audioEnabled: parsed.audioEnabled ?? fallback.audioEnabled,
      status: parsed.status ?? fallback.status,
      timeLeft: parsed.timeLeft ?? fallback.timeLeft,
      score: parsed.score ?? fallback.score,
      width: parsed.width ?? fallback.width,
      height: parsed.height ?? fallback.height,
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

export function canMove(state: GameState, nextX: number, nextY: number): boolean {
  if (!Number.isInteger(nextX) || !Number.isInteger(nextY)) {
    return false;
  }

  if (nextX < 0 || nextY < 0 || nextX >= state.width || nextY >= state.height) {
    return false;
  }

  const target = state.board[nextY][nextX];
  return target !== "wall" && target !== "breakable";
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

  const steps = state.player.speed;
  const nextX = state.player.x + delta.x * steps;
  const nextY = state.player.y + delta.y * steps;

  if (!canMove(state, nextX, nextY)) {
    return state;
  }

  const nextState = {
    ...state,
    player: { ...state.player, x: nextX, y: nextY },
  };

  const reachedExit = nextState.exit && nextState.player.x === nextState.exit.x && nextState.player.y === nextState.exit.y;
  const allEnemiesCleared = nextState.enemies.every((enemy) => !enemy.alive);
  const status = nextState.player.lives <= 0 || nextState.timeLeft <= 0 ? "lost" : reachedExit && allEnemiesCleared ? "won" : "playing";

  if (nextState.powerUp && nextState.powerUp.x === nextX && nextState.powerUp.y === nextY) {
    const collected = nextState.powerUp.type;
    return {
      ...nextState,
      powerUp: null,
      player: {
        ...nextState.player,
        lives: collected === "bomb" ? nextState.player.lives + 1 : nextState.player.lives,
        speed: collected === "speed" ? nextState.player.speed + 1 : nextState.player.speed,
      },
      status,
    };
  }

  return {
    ...nextState,
    status,
  };
}

export function placeBomb(state: GameState): GameState {
  if (state.status !== "playing") {
    return state;
  }

  if (state.bombs.some((bomb) => bomb.x === state.player.x && bomb.y === state.player.y)) {
    return state;
  }

  return {
    ...state,
    bombs: [...state.bombs, { x: state.player.x, y: state.player.y, timer: 3, range: 2 }],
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

      cells.push({ x: nextX, y: nextY });

      if (state.board[nextY][nextX] === "wall") {
        break;
      }
    }
  }

  return cells;
}

export function tickGame(state: GameState): GameState {
  if (state.status !== "playing") {
    const nextDeadEnemyRemains = state.deadEnemyRemains
      .map((cell) => ({ ...cell, ttl: (cell.ttl ?? 3) - 1 }))
      .filter((cell) => (cell.ttl ?? 3) > 0);

    return {
      ...state,
      deadEnemyRemains: nextDeadEnemyRemains,
    };
  }

  const nextDeadEnemyRemains = state.deadEnemyRemains
    .map((cell) => ({ ...cell, ttl: (cell.ttl ?? 3) - 1 }))
    .filter((cell) => (cell.ttl ?? 3) > 0);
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
  const survivors = aliveEnemies.filter((enemy) => !blastedEnemies.some((blastedEnemy) => blastedEnemy.x === enemy.x && blastedEnemy.y === enemy.y));
  const movedEnemies = survivors.map((enemy) => moveEnemy(state, enemy));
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
  const nextPlayer = playerHit || playerCaughtByEnemy ? { ...state.player, lives: 0 } : state.player;

  const nextEnemies = enemies.map((enemy) => {
    if (explosionCells.some(({ x, y }) => enemy.x === x && enemy.y === y)) {
      return { ...enemy, alive: false, trapped: false };
    }

    return enemy;
  });

  const allEnemiesCleared = nextEnemies.every((enemy) => !enemy.alive);
  const exitReached = state.exit && nextPlayer.x === state.exit.x && nextPlayer.y === state.exit.y;
  const nextStatus = nextPlayer.lives <= 0 || state.timeLeft <= 1 || playerCaughtByEnemy ? "lost" : exitReached && allEnemiesCleared ? "won" : state.status;

  const deadEnemyRemains = [
    ...nextDeadEnemyRemains,
    ...blastedEnemies.map((enemy) => ({ x: enemy.x, y: enemy.y, ttl: 3 })),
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

function moveEnemy(state: GameState, enemy: EnemyState): EnemyState {
  const bombDanger = state.bombs.some((bomb) => Math.abs(bomb.x - enemy.x) + Math.abs(bomb.y - enemy.y) <= 2);

  const candidates = [
    { x: enemy.x + 1, y: enemy.y },
    { x: enemy.x - 1, y: enemy.y },
    { x: enemy.x, y: enemy.y + 1 },
    { x: enemy.x, y: enemy.y - 1 },
  ].filter(({ x, y }) => {
    if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
      return false;
    }

    const target = state.board[y][x];
    return target !== "wall" && target !== "breakable";
  });

  if (bombDanger) {
    const safest = candidates
      .filter(({ x, y }) => !state.bombs.some((bomb) => Math.abs(bomb.x - x) + Math.abs(bomb.y - y) <= 2))
      .sort((a, b) => {
        const distanceA = Math.abs(a.x - state.player.x) + Math.abs(a.y - state.player.y);
        const distanceB = Math.abs(b.x - state.player.x) + Math.abs(b.y - state.player.y);
        return distanceA - distanceB;
      })[0];

    if (safest) {
      return { ...enemy, x: safest.x, y: safest.y };
    }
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
