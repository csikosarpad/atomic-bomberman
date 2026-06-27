export type PowerUpType = "bomb" | "speed";

export interface PowerUpState {
  x: number;
  y: number;
  type: PowerUpType;
}

export function createPowerUp(x: number, y: number, type: PowerUpType): PowerUpState {
  return { x, y, type };
}
