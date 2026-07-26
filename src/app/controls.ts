export type ControlAction = "up" | "down" | "left" | "right" | "bomb" | "pause";

export interface ControlBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  bomb: string;
  pause: string;
}

const CONTROL_BINDINGS_STORAGE_KEY = "atomic-bomberman-controls-v1";

export const DEFAULT_CONTROL_BINDINGS: ControlBindings = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  bomb: "Space",
  pause: "KeyP",
};

export const WASD_CONTROL_BINDINGS: ControlBindings = {
  up: "KeyW",
  down: "KeyS",
  left: "KeyA",
  right: "KeyD",
  bomb: "Space",
  pause: "KeyP",
};

export const ACTION_LABELS: Record<ControlAction, string> = {
  up: "Mozgás fel",
  down: "Mozgás le",
  left: "Mozgás balra",
  right: "Mozgás jobbra",
  bomb: "Bomba",
  pause: "Szünet",
};

export function normalizeControlBindings(candidate: Partial<ControlBindings> | null | undefined): ControlBindings {
  return {
    up: candidate?.up || DEFAULT_CONTROL_BINDINGS.up,
    down: candidate?.down || DEFAULT_CONTROL_BINDINGS.down,
    left: candidate?.left || DEFAULT_CONTROL_BINDINGS.left,
    right: candidate?.right || DEFAULT_CONTROL_BINDINGS.right,
    bomb: candidate?.bomb || DEFAULT_CONTROL_BINDINGS.bomb,
    pause: candidate?.pause || DEFAULT_CONTROL_BINDINGS.pause,
  };
}

export function loadControlBindings(): ControlBindings {
  if (typeof window === "undefined") {
    return DEFAULT_CONTROL_BINDINGS;
  }

  const rawValue = window.localStorage.getItem(CONTROL_BINDINGS_STORAGE_KEY);
  if (!rawValue) {
    return DEFAULT_CONTROL_BINDINGS;
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<ControlBindings>;
    return normalizeControlBindings(parsed);
  } catch {
    return DEFAULT_CONTROL_BINDINGS;
  }
}

export function saveControlBindings(bindings: ControlBindings): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(CONTROL_BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
}

export function toDirectionByCode(bindings: ControlBindings): Record<string, "up" | "down" | "left" | "right"> {
  return {
    [bindings.up]: "up",
    [bindings.down]: "down",
    [bindings.left]: "left",
    [bindings.right]: "right",
  };
}

export function formatKeyCode(code: string): string {
  if (code === "Space") {
    return "Space";
  }

  if (code.startsWith("Key")) {
    return code.slice(3).toUpperCase();
  }

  if (code.startsWith("Digit")) {
    return code.slice(5);
  }

  return code;
}
