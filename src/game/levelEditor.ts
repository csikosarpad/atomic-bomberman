export type EditorCell = "W" | "B" | ".";

export interface EditorLevelDraft {
  id: string;
  name: string;
  path: string;
  timeLeft: number;
  maxActiveBombs: number;
  player: { x: number; y: number; lives: number; speed: number };
  exit: { x: number; y: number };
  powerUp: { x: number; y: number; type: "bomb" | "speed" } | null;
  enemies: Array<{ x: number; y: number }>;
  layout: string[];
}

export interface LevelConfigLike extends Partial<EditorLevelDraft> {}

export interface EditorValidationIssue {
  message: string;
}

export type LevelValidationIssue =
  | "emptyLayout"
  | "minSize"
  | "rowLength"
  | "playerMissing"
  | "exitMissing"
  | "enemyMissing";

export function buildLayoutFromGrid(grid: EditorCell[][]): string[] {
  return grid.map((row) => row.join(""));
}

function slugify(value: string): string {
  const normalized = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return normalized || "level";
}

export function createLevelPath(level: Partial<EditorLevelDraft>, fallbackIndex = 0): string {
  if (level.path && level.path.trim()) {
    return level.path.trim();
  }

  const baseId = level.id ?? `level-${fallbackIndex + 1}`;
  return `${slugify(baseId)}.json`;
}

export function normalizeEditorLevel(input: Partial<EditorLevelDraft> & { layout?: string[] }): EditorLevelDraft {
  return {
    id: input.id ?? "custom-level",
    name: input.name ?? "Új pálya",
    path: createLevelPath(input),
    timeLeft: input.timeLeft ?? 90,
    maxActiveBombs: input.maxActiveBombs ?? 2,
    player: input.player ?? { x: 1, y: 1, lives: 3, speed: 1 },
    exit: input.exit ?? { x: 9, y: 9 },
    powerUp: input.powerUp ?? null,
    enemies: input.enemies ?? [],
    layout: input.layout ?? createInitialEditorLevel().layout,
  };
}

export function createInitialEditorLevel(): EditorLevelDraft {
  return {
    id: "custom-level",
    name: "Új pálya",
    path: "custom-level.json",
    timeLeft: 90,
    maxActiveBombs: 2,
    player: { x: 1, y: 1, lives: 3, speed: 1 },
    exit: { x: 9, y: 9 },
    powerUp: null,
    enemies: [],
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
  };
}

export function parseLevelsConfig(payload: string): { levels: EditorLevelDraft[] } {
  const parsed = JSON.parse(payload) as { levels?: Array<Partial<EditorLevelDraft>> };
  return {
    levels: (parsed.levels ?? []).map((level, index) => normalizeEditorLevel({ ...level, id: level.id ?? `level-${index + 1}` })),
  };
}

export function validateLevel(level: EditorLevelDraft): LevelValidationIssue[] {
  const issues: LevelValidationIssue[] = [];

  if (!level.layout.length) {
    issues.push("emptyLayout");
  }

  const width = level.layout[0]?.length ?? 0;
  const height = level.layout.length;

  if (width < 3 || height < 3) {
    issues.push("minSize");
  }

  if (level.layout.some((row) => row.length !== width)) {
    issues.push("rowLength");
  }

  if (level.player.x < 0 || level.player.y < 0 || level.player.x >= width || level.player.y >= height) {
    issues.push("playerMissing");
  }

  if (level.exit.x < 0 || level.exit.y < 0 || level.exit.x >= width || level.exit.y >= height) {
    issues.push("exitMissing");
  }

  if (level.enemies.length === 0) {
    issues.push("enemyMissing");
  }

  return issues;
}

export function serializeLevelToJson(level: EditorLevelDraft): string {
  return JSON.stringify(
    {
      id: level.id,
      name: level.name,
      path: createLevelPath(level),
      timeLeft: level.timeLeft,
      maxActiveBombs: level.maxActiveBombs,
      player: level.player,
      exit: level.exit,
      powerUp: level.powerUp,
      enemies: level.enemies,
      layout: level.layout,
    },
    null,
    2
  );
}

export function serializeLevelsConfigToJson(levels: EditorLevelDraft[]): string {
  return JSON.stringify(
    {
      levels: levels.map((level) => ({
        id: level.id,
        name: level.name,
        path: createLevelPath(level),
        timeLeft: level.timeLeft,
        maxActiveBombs: level.maxActiveBombs,
        player: level.player,
        exit: level.exit,
        powerUp: level.powerUp,
        enemies: level.enemies,
        layout: level.layout,
      })),
    },
    null,
    2
  );
}
