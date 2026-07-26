export function toCellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function resolveCellClass(params: {
  isPlayer: boolean;
  bombHere: boolean;
  deadEnemyHere: boolean;
  enemyHere: boolean;
  blastHere: boolean;
  isExitActive: boolean;
  exitBlink: boolean;
  powerUpHere: boolean;
  baseCell: string;
}): string {
  if (params.isPlayer) {
    return "cell player";
  }
  if (params.bombHere) {
    return "cell bomb";
  }
  if (params.deadEnemyHere) {
    return "cell dead";
  }
  if (params.enemyHere) {
    return "cell enemy";
  }
  if (params.blastHere) {
    return "cell blast";
  }
  if (params.isExitActive && params.exitBlink) {
    return "cell exit";
  }
  if (params.powerUpHere) {
    return "cell powerup";
  }
  return `cell ${params.baseCell}`;
}
