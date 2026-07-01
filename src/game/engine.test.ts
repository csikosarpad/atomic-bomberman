import { beforeEach, describe, expect, it } from "vitest";
import { canMove, createInitialGameState, loadGameStateFromStorage, movePlayer, placeBomb, saveGameStateToStorage, tickGame } from "./engine";

describe("game engine", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("creates a bordered board with a starting player position", () => {
    const state = createInitialGameState();

    expect(state.width).toBe(11);
    expect(state.height).toBe(11);
    expect(state.player).toEqual({ x: 1, y: 1, lives: 3, speed: 1 });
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

    expect(moved.player).toEqual({ x: 2, y: 1, lives: 3, speed: 1 });
  });

  it("blocks movement into breakable and wall cells", () => {
    const state = createInitialGameState();
    state.board[1][2] = "breakable";
    state.board[1][3] = "wall";

    const blockedByBreakable = movePlayer(state, "right");
    const blockedByWall = movePlayer({ ...state, player: { x: 2, y: 1, lives: 3, speed: 1 } }, "right");

    expect(blockedByBreakable.player).toEqual({ x: 1, y: 1, lives: 3, speed: 1 });
    expect(blockedByWall.player).toEqual({ x: 2, y: 1, lives: 3, speed: 1 });
  });

  it("places a bomb at the player's position", () => {
    const state = createInitialGameState();

    const withBomb = placeBomb(state);

    expect(withBomb.bombs).toHaveLength(1);
    expect(withBomb.bombs[0]).toMatchObject({ x: 1, y: 1, timer: 3 });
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
    expect(restored?.exit).toEqual({ x: 9, y: 9 });
    expect(restored?.status).toBe("playing");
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

  it("kills the player when the explosion reaches them", () => {
    const state = createInitialGameState();

    const exploded = tickGame({
      ...state,
      player: { ...state.player, x: 3, y: 3 },
      bombs: [{ x: 3, y: 3, timer: 0, range: 1 }],
    });

    expect(exploded.player.lives).toBe(0);
  });

  it("opens the exit once all enemies are cleared and wins when the player reaches it", () => {
    const state = createInitialGameState();
    const cleared = {
      ...state,
      enemies: state.enemies.map((enemy) => ({ ...enemy, alive: false, deathTimer: 0 })),
      player: { ...state.player, x: 8, y: 9 },
    };

    const afterTick = tickGame(cleared);
    const won = movePlayer(afterTick, "right");

    expect(afterTick.exit).toEqual({ x: 9, y: 9 });
    expect(won.status).toBe("won");
  });
});
