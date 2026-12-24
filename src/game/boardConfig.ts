export const BOARD_COLUMNS = 15;
export const BOARD_ROWS = 11;

export interface BoardPosition {
  x: number;
  y: number;
}

export function normalizeLayoutToBoard(layout: string[]): { layout: string[]; offset: BoardPosition } {
  if (layout.length === BOARD_ROWS && layout.every((row) => row.length === BOARD_COLUMNS)) {
    return { layout: [...layout], offset: { x: 0, y: 0 } };
  }

  if (layout.length === BOARD_ROWS && layout.every((row) => row.length === 11)) {
    return {
      layout: layout.map((row, y) =>
        y === 0 || y === BOARD_ROWS - 1
          ? "W".repeat(BOARD_COLUMNS)
          : `W..${row.slice(1, -1)}..W`,
      ),
      offset: { x: 2, y: 0 },
    };
  }

  const sourceWidth = Math.min(layout.reduce((max, row) => Math.max(max, row.length), 0), BOARD_COLUMNS);
  const sourceHeight = Math.min(layout.length, BOARD_ROWS);
  const offsetX = Math.floor((BOARD_COLUMNS - sourceWidth) / 2);
  const offsetY = Math.floor((BOARD_ROWS - sourceHeight) / 2);
  const normalized = Array.from({ length: BOARD_ROWS }, (_, y) => {
    const row = Array.from({ length: BOARD_COLUMNS }, (_, x) => {
      if (y === 0 || y === BOARD_ROWS - 1 || x === 0 || x === BOARD_COLUMNS - 1) {
        return "W";
      }

      const sourceY = y - offsetY;
      const sourceX = x - offsetX;
      if (sourceY < 0 || sourceY >= sourceHeight || sourceX < 0 || sourceX >= layout[sourceY].length) {
        return ".";
      }

      const symbol = layout[sourceY][sourceX];
      return symbol === "W" || symbol === "B" ? symbol : ".";
    });

    return row.join("");
  });

  return { layout: normalized, offset: { x: offsetX, y: offsetY } };
}

export function shiftBoardPosition<T extends BoardPosition>(position: T, offset: BoardPosition): T {
  return {
    ...position,
    x: position.x < 0 ? position.x : position.x + offset.x,
    y: position.y < 0 ? position.y : position.y + offset.y,
  };
}
