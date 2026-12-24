import { beforeEach, describe, expect, it } from "vitest";
import { advanceToNextLevel, canMove, createInitialGameState, getAvailableLevels, hasNextLevel, loadGameStateFromStorage, movePlayer, placeBomb, saveCustomLevelsToStorage, saveGameStateToStorage, saveLevelsConfigToStorage, tickGame, togglePause } from "@game/engine";

describe("game engine", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("creates a bordered board with a starting player position", () => {
    const state = createInitialGameState();

    expect(state.width).toBe(15);
    expect(state.height).toBe(11);
    expect(state.player).toEqual({ x: 3, y: 1, lives: 3, speed: 1 });
    expect(state.board[0][0]).toBe("wall");
  });

  it("prevents movement into walls", () => {
    const state = createInitialGameState();

    expect(canMove(state, 0, 1)).toBe(false);
    expect(canMove(state, 1, 1)).toBe(true);
  });

  it("moves the player when the target is walkable", () => {
    const state = createInitialGameState();

    const moved = movePlayer(state, "right");

    expect(moved.player).toEqual({ x: 4, y: 1, lives: 3, speed: 1 });
  });

  it("loses immediately when the player moves into an enemy", () => {
    const state = createInitialGameState();
    const withAdjacentEnemy = {
      ...state,
      enemies: [{ ...state.enemies[0], x: 4, y: 1, alive: true }],
    };

    const moved = movePlayer(withAdjacentEnemy, "right");

    expect(moved.player).toMatchObject({ x: 4, y: 1, lives: 2 });
    expect(moved.status).toBe("lost");
  });

  it("does not tunnel through a wall when movement speed exceeds one", () => {
    const state = createInitialGameState();
    state.board[1][4] = "wall";

    const moved = movePlayer(
      { ...state, player: { ...state.player, speed: 2 } },
      "right",
    );

    expect(moved.player.x).toBe(3);
  });

  it("blocks movement into breakable and wall cells", () => {
    const state = createInitialGameState();
    state.board[1][4] = "breakable";
    state.board[1][5] = "wall";

    const blockedByBreakable = movePlayer(state, "right");
    const blockedByWall = movePlayer({ ...state, player: { x: 4, y: 1, lives: 3, speed: 1 } }, "right");

    expect(blockedByBreakable.player).toEqual({ x: 3, y: 1, lives: 3, speed: 1 });
    expect(blockedByWall.player).toEqual({ x: 4, y: 1, lives: 3, speed: 1 });
  });

  it("places a bomb at the player's position", () => {
    const state = createInitialGameState();

    const withBomb = placeBomb(state);

    expect(withBomb.bombs).toHaveLength(1);
    expect(withBomb.bombs[0]).toMatchObject({ x: 3, y: 1, timer: 3 });
  });

  it("limits simultaneously active bombs and allows placing again after an explosion", () => {
    const state = createInitialGameState();

    const withFirstBomb = placeBomb(state);
    const withSecondBomb = placeBomb({
      ...withFirstBomb,
      player: { ...withFirstBomb.player, x: 2, y: 1 },
    });
    const blockedThirdBomb = placeBomb({
      ...withSecondBomb,
      player: { ...withSecondBomb.player, x: 3, y: 1 },
    });

    expect(withSecondBomb.bombs).toHaveLength(2);
    expect(blockedThirdBomb.bombs).toHaveLength(2);

    const afterExplosion = tickGame({
      ...withSecondBomb,
      enemies: withSecondBomb.enemies.map((enemy) => ({ ...enemy, alive: false })),
      bombs: [
        { x: 1, y: 1, timer: 0, range: 2 },
        { x: 2, y: 1, timer: 3, range: 2 },
      ],
      player: { ...withSecondBomb.player, x: 3, y: 3 },
    });
    const withBombAgain = placeBomb(afterExplosion);

    expect(withBombAgain.bombs).toHaveLength(2);
    expect(withBombAgain.bombs.some((bomb) => bomb.x === 3 && bomb.y === 3)).toBe(true);
  });

  it("explodes bombs and clears breakable tiles after their timer expires", () => {
    const state = createInitialGameState();
    state.board[1][2] = "breakable";

    const withBomb = placeBomb(state);
    const exploded = tickGame({
      ...withBomb,
      bombs: [{ x: 1, y: 1, timer: 0, range: 2 }],
    });

    expect(exploded.bombs).toHaveLength(0);
    expect(exploded.explosions.length).toBeGreaterThan(0);
    expect(exploded.board[1][2]).toBe("empty");
  });

  it("shows the blast up to a breakable tile but not behind it", () => {
    const state = createInitialGameState();
    state.board[1][4] = "breakable";
    const exploded = tickGame({
      ...state,
      bombs: [{ x: 3, y: 1, timer: 0, range: 4 }],
      enemies: [{ ...state.enemies[0], x: 5, y: 1 }],
    });

    expect(exploded.explosions).toEqual(
      expect.arrayContaining([{ x: 4, y: 1 }]),
    );
    expect(exploded.explosions).not.toEqual(
      expect.arrayContaining([{ x: 5, y: 1 }]),
    );
    expect(exploded.enemies[0].alive).toBe(true);
    expect(exploded.board[1][4]).toBe("empty");
  });

  it("does not render or apply blast damage through a solid wall", () => {
    const state = createInitialGameState();
    state.board[1][4] = "wall";
    const exploded = tickGame({
      ...state,
      bombs: [{ x: 3, y: 1, timer: 0, range: 4 }],
      player: { ...state.player, x: 5, y: 1 },
      enemies: [{ ...state.enemies[0], x: 5, y: 1 }],
    });

    expect(exploded.explosions).not.toEqual(
      expect.arrayContaining([{ x: 4, y: 1 }, { x: 5, y: 1 }]),
    );
    expect(exploded.enemies[0].alive).toBe(true);
    expect(exploded.player.lives).toBe(3);
  });

  it("round-trips the game state through localStorage", () => {
    const state = createInitialGameState();
    const nextState = movePlayer(state, "right");

    saveGameStateToStorage(nextState);
    const restored = loadGameStateFromStorage();

    expect(restored).toEqual(nextState);
  });

  it("normalizes legacy saved states that omit newer fields", () => {
    const state = createInitialGameState();
    const legacyState = JSON.parse(JSON.stringify(state));
    delete legacyState.deadEnemyRemains;

    window.localStorage.setItem("atomic-bomberman-save-v1", JSON.stringify(legacyState));
    const restored = loadGameStateFromStorage();

    expect(restored?.deadEnemyRemains).toEqual([]);
    expect(restored?.exit).toEqual({ x: 11, y: 9 });
    expect(restored?.status).toBe("playing");
  });

  it("clamps an out-of-range level index to a valid level after loading", () => {
    const state = createInitialGameState();
    const legacyState = JSON.parse(JSON.stringify(state));
    legacyState.levelIndex = 99;

    window.localStorage.setItem("atomic-bomberman-save-v1", JSON.stringify(legacyState));
    const restored = loadGameStateFromStorage();

    expect(restored?.levelIndex).toBe(5);
    expect(restored?.exit).toEqual({ x: 11, y: 9 });
  });

  it("adds custom levels from storage to the available level list", () => {
    saveCustomLevelsToStorage([
      {
        id: "stored-custom-level",
        name: "Custom Level",
        timeLeft: 60,
        maxActiveBombs: 1,
        player: { x: 1, y: 1, lives: 3, speed: 1 },
        exit: { x: 3, y: 3 },
        powerUp: null,
        enemies: [{ x: 3, y: 1 }],
        layout: ["WWW", "W.W", "WWW"],
      },
    ]);

    const levels = getAvailableLevels();

    expect(levels).toHaveLength(7);
    expect(levels[6]).toMatchObject({ id: "stored-custom-level", name: "Custom Level" });
  });

  it("stores and restores a full config payload with folder paths", () => {
    saveLevelsConfigToStorage([
      {
        id: "field-1-level-1",
        name: "Field 1",
        path: "field_1/level_1.json",
        timeLeft: 60,
        maxActiveBombs: 1,
        player: { x: 1, y: 1, lives: 3, speed: 1 },
        exit: { x: 3, y: 3 },
        powerUp: null,
        enemies: [{ x: 3, y: 1 }],
        layout: ["WWW", "W.W", "WWW"],
      },
    ]);

    const levels = getAvailableLevels();

    expect(levels).toEqual(expect.arrayContaining([expect.objectContaining({ id: "field-1-level-1", path: "field_1/level_1.json" })]));
  });

  it("kills an enemy when the explosion reaches it and prevents respawn", () => {
    const state = createInitialGameState();
    const enemy = state.enemies[0];
    state.enemies[0] = { ...enemy, x: 3, y: 3, alive: true };

    const exploded = tickGame({
      ...state,
      bombs: [{ x: 3, y: 3, timer: 0, range: 1 }],
    });

    expect(exploded.enemies[0].alive).toBe(false);
    expect(exploded.enemies[0].x).toBe(3);
    expect(exploded.enemies[0].y).toBe(3);
  });

  it("decrements lives and ends the game immediately when the player is hit", () => {
    const state = createInitialGameState();

    const exploded = tickGame({
      ...state,
      player: { ...state.player, x: 3, y: 3 },
      bombs: [{ x: 3, y: 3, timer: 0, range: 1 }],
    });

    expect(exploded.player.lives).toBe(2);
    expect(exploded.status).toBe("lost");
  });

  it("moves enemies toward the player through walkable paths", () => {
    const state = createInitialGameState();
    const withSingleEnemy = {
      ...state,
      enemies: [{ id: "test-enemy", x: 3, y: 3, alive: true, trapped: false }],
    };

    const ticked = tickGame(withSingleEnemy);

    expect(ticked.enemies[0].x).toBe(3);
    expect(ticked.enemies[0].y).toBe(2);
  });

  it("preserves enemy identities when another enemy is destroyed", () => {
    const state = createInitialGameState();
    const survivingEnemy = state.enemies[1];

    const ticked = tickGame({
      ...state,
      bombs: [{ x: state.enemies[0].x, y: state.enemies[0].y, timer: 0, range: 1 }],
      player: { ...state.player, x: 3, y: 1 },
    });

    const survivor = ticked.enemies.find((enemy) => enemy.id === survivingEnemy.id);
    expect(survivor?.alive).toBe(true);
    expect(ticked.enemies.find((enemy) => enemy.id === state.enemies[0].id)?.alive).toBe(false);
  });

  it("prevents enemies from moving into the same cell", () => {
    const state = createInitialGameState();
    const enemies = [
      { ...state.enemies[0], id: "enemy-a", x: 3, y: 3 },
      { ...state.enemies[1], id: "enemy-b", x: 5, y: 3 },
    ];
    const ticked = tickGame({
      ...state,
      player: { ...state.player, x: 4, y: 1 },
      enemies,
    });

    const occupied = ticked.enemies.map((enemy) => `${enemy.x},${enemy.y}`);
    expect(new Set(occupied).size).toBe(occupied.length);
  });

  it("supports pause and freezes simulation while paused", () => {
    const state = createInitialGameState();
    const paused = togglePause(state);
    const afterTick = tickGame(paused);
    const resumed = togglePause(paused);

    expect(paused.status).toBe("paused");
    expect(afterTick).toEqual(paused);
    expect(resumed.status).toBe("playing");
  });

  it("advances from level 1 to level 2 while preserving score and player progress", () => {
    const levelOne = {
      ...createInitialGameState(0),
      score: 120,
      player: { x: 9, y: 9, lives: 2, speed: 2 },
      status: "won" as const,
    };

    const next = advanceToNextLevel(levelOne);

    expect(hasNextLevel(levelOne)).toBe(true);
    expect(next.levelIndex).toBe(1);
    expect(next.score).toBe(120);
    expect(next.player.lives).toBe(2);
    expect(next.player.speed).toBe(2);
    expect(next.status).toBe("playing");
    expect(next.bombs).toEqual([]);
  });

  it("keeps the current lives when moving to a new level", () => {
    const levelOne = {
      ...createInitialGameState(0),
      player: { x: 1, y: 1, lives: 5, speed: 2 },
    };

    const next = advanceToNextLevel(levelOne);

    expect(next.player.lives).toBe(5);
    expect(next.player.speed).toBe(2);
  });

  it("opens the exit once all enemies are cleared and wins when the player reaches it", () => {
    const state = createInitialGameState();
    const cleared = {
      ...state,
      enemies: state.enemies.map((enemy) => ({ ...enemy, alive: false, deathTimer: 0 })),
      player: { ...state.player, x: 10, y: 9 },
    };

    const afterTick = tickGame(cleared);
    const won = movePlayer(afterTick, "right");

    expect(afterTick.exit).toEqual({ x: 11, y: 9 });
    expect(won.status).toBe("won");
  });
});
