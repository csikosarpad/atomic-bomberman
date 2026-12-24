export interface EnemyState {
  id: string;
  x: number;
  y: number;
  alive: boolean;
  trapped: boolean;
}

export function createEnemy(x: number, y: number, id: string): EnemyState {
  return { id, x, y, alive: true, trapped: false };
}

export const DEFAULT_ENEMY_COUNT = 5;
