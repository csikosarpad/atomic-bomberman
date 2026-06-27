export interface EnemyState {
  x: number;
  y: number;
  alive: boolean;
  trapped: boolean;
}

export function createEnemy(x: number, y: number): EnemyState {
  return { x, y, alive: true, trapped: false };
}

export const DEFAULT_ENEMY_COUNT = 5;
