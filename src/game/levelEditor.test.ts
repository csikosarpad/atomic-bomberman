import { describe, expect, it } from "vitest";
import { buildLayoutFromGrid, normalizeEditorLevel, parseLevelsConfig, serializeLevelsConfigToJson, validateLevel, type EditorCell, type EditorLevelDraft, type LevelConfigLike } from "@game/levelEditor";

describe("level editor helpers", () => {
  it("builds a layout string array from a grid", () => {
    const grid: EditorCell[][] = [
      ["W", "W", "W"],
      ["W", ".", "W"],
      ["W", "B", "W"],
    ];

    expect(buildLayoutFromGrid(grid)).toEqual(["WWW", "W.W", "WBW"]);
  });

  it("parses a valid levels payload into level configs", () => {
    const payload = JSON.stringify({
      levels: [
        {
          id: "custom-1",
          name: "Custom",
          timeLeft: 120,
          maxActiveBombs: 3,
          player: { x: 1, y: 1, lives: 3, speed: 1 },
          exit: { x: 3, y: 3 },
          powerUp: { x: 2, y: 2, type: "bomb" },
          enemies: [{ x: 3, y: 1 }],
          layout: ["WWW", "W.W", "WWW"],
        },
      ],
    });

    const parsed = parseLevelsConfig(payload);

    expect(parsed.levels).toHaveLength(1);
    expect(parsed.levels[0].name).toBe("Custom");
  });

  it("reports missing player and exit positions", () => {
    const level = {
      id: "broken",
      name: "Broken",
      timeLeft: 60,
      maxActiveBombs: 2,
      player: { x: -1, y: -1, lives: 3, speed: 1 },
      exit: { x: -1, y: -1 },
      powerUp: null,
      enemies: [],
      layout: ["WWW", "W.W", "WWW"],
    } as unknown as LevelConfigLike;

    const issues = validateLevel(normalizeEditorLevel(level as unknown as Partial<EditorLevelDraft>));

    expect(issues).toEqual(expect.arrayContaining(["playerMissing", "exitMissing"]));
  });

  it("normalizes legacy 11x11 levels to the fixed 15x11 playfield", () => {
    const level = normalizeEditorLevel({
      player: { x: 1, y: 1, lives: 3, speed: 1 },
      exit: { x: 9, y: 9 },
      enemies: [{ x: 8, y: 1 }],
      layout: [
        "WWWWWWWWWWW",
        "W.........W",
        "W.W.W.W.W.W",
        "W.........W",
        "W.W.W.W.W.W",
        "W.........W",
        "W.W.W.W.W.W",
        "W.........W",
        "W.W.W.W.W.W",
        "W.........W",
        "WWWWWWWWWWW",
      ],
    });

    expect(level.layout).toHaveLength(11);
    expect(level.layout.every((row) => row.length === 15)).toBe(true);
    expect(level.player.x).toBe(3);
    expect(level.exit.x).toBe(11);
    expect(level.enemies[0].x).toBe(10);
  });

  it("normalizes folder paths and serializes them into a config payload", () => {
    const level = normalizeEditorLevel({
      id: "field-1-level-1",
      name: "Field 1",
      path: "field_1/level_1.json",
      layout: ["WWW", "W.W", "WWW"],
    });

    const payload = serializeLevelsConfigToJson([level]);
    const parsed = JSON.parse(payload) as { levels: Array<{ id: string; path?: string }> };

    expect(level.path).toBe("field_1/level_1.json");
    expect(parsed.levels[0].path).toBe("field_1/level_1.json");
  });
});
