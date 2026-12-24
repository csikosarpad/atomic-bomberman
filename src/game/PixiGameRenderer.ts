import { Application, Assets, Container, Graphics, Sprite, Spritesheet, type SpritesheetData, type Texture, type Ticker } from "pixi.js";
import wallTextureUrl from "@assets/images/Brickwall6_Texture.png?url";
import atlasTextureUrl from "@assets/sprites/atomic-sprites.png?url";
import atlasData from "@assets/sprites/atomic-sprites.json";
import type { GameState } from "@game/engine";

const CELL_SIZE = 48;
const BOARD_WIDTH = 15 * CELL_SIZE;
const BOARD_HEIGHT = 11 * CELL_SIZE;

type ObjectKind =
  | "player"
  | "enemy"
  | "dead"
  | "bomb"
  | "explosion"
  | "powerup"
  | "exit";

interface ObjectDescriptor {
  key: string;
  kind: ObjectKind;
  x: number;
  y: number;
  texture: string;
  active?: boolean;
}

interface RenderedObject {
  sprite: Sprite;
  kind: ObjectKind;
  targetX: number;
  targetY: number;
  baseScale: number;
  phase: number;
  active: boolean;
  ageMs: number;
  moveElapsedMs: number;
  moving: boolean;
  startX: number;
  startY: number;
  direction: "up" | "down" | "left" | "right";
  hasPosition: boolean;
}

const SPRITE_SIZE: Record<ObjectKind, number> = {
  player: 0.96,
  enemy: 0.9,
  dead: 0.8,
  bomb: 0.86,
  explosion: 1.12,
  powerup: 0.72,
  exit: 0.82,
};

export class PixiGameRenderer {
  private readonly app = new Application();
  private readonly root = new Container();
  private readonly floorLayer = new Container();
  private readonly boardLayer = new Container();
  private readonly objectLayer = new Container({ sortableChildren: true });
  private readonly boardSprites: Sprite[] = [];
  private readonly renderedObjects = new Map<string, RenderedObject>();
  private sheet: Spritesheet | null = null;
  private wallTexture: Texture | null = null;
  private host: HTMLElement | null = null;
  private initialized = false;
  private disposed = false;
  private applicationDestroyed = false;
  private elapsedMs = 0;
  private simulationRunning = true;
  private lastBoard: GameState["board"] | null = null;
  private tickerListener = (ticker: Ticker) => this.updateAnimations(ticker);
  private resizeListener = () => this.layoutStage();

  async initialize(host: HTMLElement): Promise<void> {
    this.host = host;
    await this.app.init({
      width: Math.max(host.clientWidth, BOARD_WIDTH),
      height: Math.max(host.clientHeight, BOARD_HEIGHT),
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      eventFeatures: {
        move: false,
        globalMove: false,
        click: false,
        wheel: false,
      },
    });

    if (this.disposed) {
      this.destroy();
      return;
    }

    const atlasTexture = await Assets.load<Texture>(atlasTextureUrl);
    this.wallTexture = await Assets.load<Texture>(wallTextureUrl);
    this.sheet = new Spritesheet(atlasTexture, atlasData as unknown as SpritesheetData);
    await this.sheet.parse();

    if (this.disposed) {
      this.destroy();
      return;
    }

    this.buildFloor();
    this.root.addChild(this.floorLayer, this.boardLayer, this.objectLayer);
    this.app.stage.addChild(this.root);
    this.app.canvas.setAttribute("role", "img");
    this.app.canvas.setAttribute("aria-label", "Atomic Bomberman game board");
    this.app.canvas.className = "pixi-board-canvas";
    host.replaceChildren(this.app.canvas);
    this.app.renderer.on("resize", this.resizeListener);
    this.app.ticker.add(this.tickerListener);
    this.initialized = true;
    this.layoutStage();
  }

  update(gameState: GameState): void {
    if (!this.initialized || !this.sheet || !this.wallTexture) {
      return;
    }

    this.simulationRunning = gameState.status !== "paused";
    if (gameState.board !== this.lastBoard) {
      this.rebuildBoard(gameState.board);
      this.lastBoard = gameState.board;
    }

    const activeEnemies = gameState.enemies.filter((enemy) => enemy.alive);
    const descriptors: ObjectDescriptor[] = [];

    if (gameState.exit) {
      descriptors.push({
        key: "exit",
        kind: "exit",
        x: gameState.exit.x,
        y: gameState.exit.y,
        texture: "power-speed",
        active: activeEnemies.length === 0,
      });
    }

    if (gameState.powerUp) {
      descriptors.push({
        key: "powerup",
        kind: "powerup",
        x: gameState.powerUp.x,
        y: gameState.powerUp.y,
        texture: gameState.powerUp.type === "speed" ? "power-speed" : "power-bomb",
      });
    }

    gameState.bombs.forEach((bomb) => {
      const frame = Math.max(1, Math.min(4, 4 - bomb.timer));
      descriptors.push({
        key: `bomb-${bomb.x}-${bomb.y}`,
        kind: "bomb",
        x: bomb.x,
        y: bomb.y,
        texture: `bomb-${frame}`,
      });
    });

    gameState.explosions.forEach((explosion) => {
      descriptors.push({
        key: `explosion-${explosion.x}-${explosion.y}`,
        kind: "explosion",
        x: explosion.x,
        y: explosion.y,
        texture: "explosion",
      });
    });

    gameState.deadEnemyRemains.forEach((enemy) => {
      descriptors.push({
        key: `dead-${enemy.x}-${enemy.y}`,
        kind: "dead",
        x: enemy.x,
        y: enemy.y,
        texture: "knockout-dark",
      });
    });

    activeEnemies.forEach((enemy) => {
      descriptors.push({
        key: enemy.id,
        kind: "enemy",
        x: enemy.x,
        y: enemy.y,
        texture: "enemy",
      });
    });

    descriptors.push({
      key: "player",
      kind: "player",
      x: gameState.player.x,
      y: gameState.player.y,
      texture: "player-idle",
      active: gameState.status !== "lost",
    });

    this.syncObjects(descriptors);
  }

  destroy(): void {
    if (this.applicationDestroyed) {
      return;
    }

    this.disposed = true;
    if (!this.app.renderer) {
      return;
    }

    if (this.initialized) {
      this.app.ticker.remove(this.tickerListener);
    }

    this.app.renderer.off("resize", this.resizeListener);
    this.app.destroy(
      { removeView: true, releaseGlobalResources: true },
      { children: true, context: true },
    );
    this.applicationDestroyed = true;
    this.host = null;
    this.sheet?.destroy(false);
    this.sheet = null;
    this.initialized = false;
  }

  private buildFloor(): void {
    const floor = new Graphics();
    floor
      .rect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)
      .fill({ color: 0x171b20 });

    for (let y = 0; y < 11; y += 1) {
      for (let x = 0; x < 15; x += 1) {
        floor
          .rect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE)
          .fill({ color: (x + y) % 2 === 0 ? 0x303941 : 0x293139 });
        floor
          .rect(x * CELL_SIZE + 3, y * CELL_SIZE + 3, CELL_SIZE - 6, CELL_SIZE - 6)
          .stroke({ color: 0x66727d, width: 1, alpha: 0.18 });
      }
    }

    floor
      .rect(2, 2, BOARD_WIDTH - 4, BOARD_HEIGHT - 4)
      .stroke({ color: 0x89f2d2, width: 4, alpha: 0.4 });
    this.floorLayer.addChild(floor);
  }

  private rebuildBoard(board: GameState["board"]): void {
    if (!this.wallTexture || !this.sheet) {
      return;
    }

    const wallTexture = this.wallTexture;
    const crateTexture = this.sheet.textures.crate;
    while (this.boardSprites.length < board.length * board[0].length) {
      this.boardSprites.push(new Sprite(wallTexture));
    }

    this.boardLayer.removeChildren();
    this.boardSprites.forEach((sprite, index) => {
      const x = index % 15;
      const y = Math.floor(index / 15);
      const cell = board[y]?.[x] ?? "empty";
      if (cell === "empty") {
        return;
      }

      sprite.texture = cell === "wall" ? wallTexture : crateTexture;
      sprite.anchor.set(0.5);
      sprite.position.set(x * CELL_SIZE + CELL_SIZE / 2, y * CELL_SIZE + CELL_SIZE / 2);
      sprite.width = cell === "wall" ? CELL_SIZE : CELL_SIZE * 0.88;
      sprite.height = cell === "wall" ? CELL_SIZE : CELL_SIZE * 0.88;
      this.boardLayer.addChild(sprite);
    });
  }

  private syncObjects(descriptors: ObjectDescriptor[]): void {
    if (!this.sheet) {
      return;
    }

    const nextKeys = new Set(descriptors.map((descriptor) => descriptor.key));
    for (const [key, rendered] of this.renderedObjects) {
      if (!nextKeys.has(key)) {
        rendered.sprite.removeFromParent();
        this.renderedObjects.delete(key);
      }
    }

    descriptors.forEach((descriptor, index) => {
      const texture = this.sheet!.textures[descriptor.texture];
      if (!texture) {
        throw new Error(`Missing sprite frame: ${descriptor.texture}`);
      }

      let rendered = this.renderedObjects.get(descriptor.key);
      if (!rendered) {
        const sprite = new Sprite(texture);
        sprite.anchor.set(0.5);
        rendered = {
          sprite,
          kind: descriptor.kind,
          targetX: 0,
          targetY: 0,
          baseScale: 1,
          phase: (index * 0.73) % (Math.PI * 2),
          active: true,
          ageMs: 0,
          moveElapsedMs: 0,
          moving: false,
          startX: 0,
          startY: 0,
          direction: "down",
          hasPosition: false,
        };
        this.renderedObjects.set(descriptor.key, rendered);
        this.objectLayer.addChild(sprite);
      }

      rendered.sprite.texture = texture;
      rendered.kind = descriptor.kind;
      if (rendered.active !== (descriptor.active ?? true)) {
        rendered.ageMs = 0;
      }
      rendered.active = descriptor.active ?? true;
      const nextTargetX = descriptor.x * CELL_SIZE + CELL_SIZE / 2;
      const nextTargetY = descriptor.y * CELL_SIZE + CELL_SIZE / 2;
      if (!rendered.hasPosition) {
        rendered.sprite.position.set(nextTargetX, nextTargetY);
        rendered.hasPosition = true;
      } else if (nextTargetX !== rendered.targetX || nextTargetY !== rendered.targetY) {
        rendered.startX = rendered.sprite.x;
        rendered.startY = rendered.sprite.y;
        rendered.moveElapsedMs = 0;
        rendered.moving = true;
        if (nextTargetX > rendered.targetX) {
          rendered.direction = "right";
        } else if (nextTargetX < rendered.targetX) {
          rendered.direction = "left";
        } else if (nextTargetY > rendered.targetY) {
          rendered.direction = "down";
        } else {
          rendered.direction = "up";
        }
      }
      rendered.targetX = nextTargetX;
      rendered.targetY = nextTargetY;
      rendered.sprite.zIndex = descriptor.y * 10 + (descriptor.kind === "player" ? 8 : descriptor.kind === "enemy" ? 7 : 5);
      rendered.sprite.alpha =
        descriptor.kind === "dead"
          ? 0.68
          : descriptor.kind === "exit"
            ? descriptor.active
              ? 0.95
              : 0.3
            : 1;
      rendered.baseScale = Math.min(
        (CELL_SIZE * SPRITE_SIZE[descriptor.kind]) / texture.width,
        (CELL_SIZE * SPRITE_SIZE[descriptor.kind]) / texture.height,
      );
      rendered.sprite.scale.set(rendered.baseScale);
      rendered.sprite.visible = true;
    });
  }

  private updateAnimations(ticker: Ticker): void {
    if (!this.simulationRunning) {
      return;
    }

    this.elapsedMs += ticker.deltaMS;

    for (const rendered of this.renderedObjects.values()) {
      const sprite = rendered.sprite;
      rendered.ageMs += ticker.deltaMS;

      if (rendered.moving) {
        rendered.moveElapsedMs += ticker.deltaMS;
        const progress = Math.min(1, rendered.moveElapsedMs / 150);
        const eased = progress * progress * (3 - 2 * progress);
        sprite.position.set(
          rendered.startX + (rendered.targetX - rendered.startX) * eased,
          rendered.startY + (rendered.targetY - rendered.startY) * eased,
        );
        if (progress === 1) {
          rendered.moving = false;
          rendered.moveElapsedMs = 0;
        }
      }

      if (rendered.kind === "player") {
        if (!rendered.active) {
          sprite.texture = this.sheet!.textures["knockout-dizzy"];
          const deathProgress = Math.min(1, rendered.ageMs / 700);
          sprite.alpha = 1 - deathProgress;
          sprite.scale.set(rendered.baseScale * (1 - deathProgress * 0.15), rendered.baseScale * (1 - deathProgress * 0.15));
        } else if (rendered.moving) {
          const frame = Math.floor(rendered.moveElapsedMs / 50) % 3 + 1;
          const textureName =
            rendered.direction === "left" || rendered.direction === "right"
              ? `player-walk-side-${frame}`
              : `player-walk-${rendered.direction === "up" ? "up" : "down"}-${frame}`;
          sprite.texture = this.sheet!.textures[textureName];
        } else {
          sprite.texture = this.sheet!.textures["player-idle"];
          sprite.y = rendered.targetY + Math.sin(this.elapsedMs / 150 + rendered.phase) * 0.8;
        }
        if (rendered.active) {
          const horizontalSign = rendered.direction === "left" ? -1 : 1;
          sprite.scale.set(rendered.baseScale * horizontalSign, rendered.baseScale);
        }
      } else if (rendered.kind === "bomb") {
        const pulse = 1 + Math.sin(this.elapsedMs / 90 + rendered.phase) * 0.08;
        sprite.scale.set(rendered.baseScale * pulse);
      } else if (rendered.kind === "explosion") {
        const pulse = 0.95 + Math.sin(this.elapsedMs / 55) * 0.12;
        sprite.scale.set(rendered.baseScale * pulse);
        sprite.alpha = 0.78 + Math.sin(this.elapsedMs / 55) * 0.18;
      } else if (rendered.kind === "exit") {
        sprite.alpha = rendered.active
          ? 0.72 + (Math.sin(this.elapsedMs / 260) + 1) * 0.13
          : 0.3;
      } else if (rendered.kind === "dead") {
        sprite.texture = rendered.ageMs < 180
          ? this.sheet!.textures["knockout-dark"]
          : this.sheet!.textures["knockout-dizzy"];
        const deathProgress = Math.min(1, rendered.ageMs / 700);
        sprite.alpha = 1 - deathProgress;
        sprite.scale.set(rendered.baseScale * (1 - deathProgress * 0.25));
      } else {
        sprite.scale.set(rendered.baseScale);
      }
    }
  }

  private layoutStage(): void {
    if (!this.host || !this.app.renderer) {
      return;
    }

    const scale = Math.min(this.app.screen.width / BOARD_WIDTH, this.app.screen.height / BOARD_HEIGHT);
    this.root.scale.set(scale);
    this.root.position.set(
      (this.app.screen.width - BOARD_WIDTH * scale) / 2,
      (this.app.screen.height - BOARD_HEIGHT * scale) / 2,
    );
  }
}
