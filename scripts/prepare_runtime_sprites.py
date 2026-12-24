#!/usr/bin/env python3
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "plan"
OUTPUT = ROOT / "src" / "assets" / "sprites"
CELL_WIDTH = 96
CELL_HEIGHT = 128
ATLAS_COLUMNS = 8


SPRITES = [
    ("player-idle", "bomberman.jpg", (108, 316, 190, 446)),
    ("player-walk-down-1", "bomberman.jpg", (188, 316, 258, 446)),
    ("player-walk-down-2", "bomberman.jpg", (258, 316, 322, 446)),
    ("player-walk-down-3", "bomberman.jpg", (318, 316, 382, 446)),
    ("player-walk-up-1", "bomberman.jpg", (393, 316, 461, 446)),
    ("player-walk-up-2", "bomberman.jpg", (453, 316, 521, 446)),
    ("player-walk-up-3", "bomberman.jpg", (513, 316, 581, 446)),
    ("player-walk-side-1", "bomberman.jpg", (594, 316, 658, 446)),
    ("player-walk-side-2", "bomberman.jpg", (655, 316, 718, 446)),
    ("player-walk-side-3", "bomberman.jpg", (714, 316, 778, 446)),
    ("knockout-dark", "bomberman.jpg", (887, 316, 968, 446)),
    ("knockout-dizzy", "bomberman.jpg", (959, 316, 1057, 446)),
    ("enemy", "bomberman.jpg", (108, 488, 194, 620)),
    ("bomb-1", "bombs.jpg", (224, 52, 364, 236)),
    ("bomb-2", "bombs.jpg", (423, 52, 567, 236)),
    ("bomb-3", "bombs.jpg", (617, 52, 759, 236)),
    ("bomb-4", "bombs.jpg", (812, 52, 964, 236)),
    ("crate", "bombs.jpg", (112, 520, 262, 666)),
    ("barrel", "bombs.jpg", (616, 520, 774, 668)),
    ("power-bomb", "bombs.jpg", (124, 704, 242, 828)),
    ("power-fire", "bombs.jpg", (287, 704, 406, 828)),
    ("power-speed", "bombs.jpg", (452, 704, 569, 828)),
    ("explosion", "bombs.jpg", (220, 330, 338, 434)),
]


def remove_white_matte(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size
    visited = set()
    stack = [
        *((x, 0) for x in range(width)),
        *((x, height - 1) for x in range(width)),
        *((0, y) for y in range(height)),
        *((width - 1, y) for y in range(height)),
    ]

    while stack:
        x, y = stack.pop()
        if (x, y) in visited or not (0 <= x < width and 0 <= y < height):
            continue
        visited.add((x, y))
        red, green, blue, _ = pixels[x, y]
        if red < 235 or green < 235 or blue < 235:
            continue
        pixels[x, y] = (red, green, blue, 0)
        stack.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))

    return rgba


def remove_edge_fragments(image: Image.Image) -> Image.Image:
    width, height = image.size
    pixels = image.load()
    visited = set()
    components: list[list[tuple[int, int]]] = []

    for start_y in range(height):
        for start_x in range(width):
            if (start_x, start_y) in visited or pixels[start_x, start_y][3] == 0:
                continue

            component = []
            stack = [(start_x, start_y)]
            visited.add((start_x, start_y))
            while stack:
                x, y = stack.pop()
                component.append((x, y))
                for next_x in range(max(0, x - 1), min(width, x + 2)):
                    for next_y in range(max(0, y - 1), min(height, y + 2)):
                        point = (next_x, next_y)
                        if point not in visited and pixels[next_x, next_y][3] > 0:
                            visited.add(point)
                            stack.append(point)
            components.append(component)

    if not components:
        return image

    largest_area = max(len(component) for component in components)
    for component in components:
        touches_edge = any(x == 0 or y == 0 or x == width - 1 or y == height - 1 for x, y in component)
        if touches_edge and len(component) < largest_area / 2:
            for x, y in component:
                pixels[x, y] = (0, 0, 0, 0)

    return image


def fit_image(image: Image.Image, name: str) -> Image.Image:
    image = remove_edge_fragments(image)
    bounds = image.getbbox()
    if not bounds:
        raise ValueError(f"{name}: sprite crop contains no visible pixels")

    left, top, right, bottom = bounds
    if left == 0 or top == 0 or right == image.width or bottom == image.height:
        raise ValueError(f"{name}: sprite is clipped by crop boundary: {bounds} in {image.size}")

    image = image.crop(bounds)

    image.thumbnail((CELL_WIDTH - 8, CELL_HEIGHT - 8), Image.Resampling.LANCZOS)
    target = Image.new("RGBA", (CELL_WIDTH, CELL_HEIGHT), (0, 0, 0, 0))
    target.alpha_composite(image, ((CELL_WIDTH - image.width) // 2, (CELL_HEIGHT - image.height) // 2))
    return target


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    rows = (len(SPRITES) + ATLAS_COLUMNS - 1) // ATLAS_COLUMNS
    atlas = Image.new("RGBA", (ATLAS_COLUMNS * CELL_WIDTH, rows * CELL_HEIGHT), (0, 0, 0, 0))
    frames = {}

    for index, (name, source_name, crop) in enumerate(SPRITES):
        source = Image.open(PLAN / source_name)
        sprite = fit_image(remove_white_matte(source.crop(crop)), name)
        column = index % ATLAS_COLUMNS
        row = index // ATLAS_COLUMNS
        x = column * CELL_WIDTH
        y = row * CELL_HEIGHT
        atlas.alpha_composite(sprite, (x, y))
        frames[name] = {
            "frame": {"x": x, "y": y, "w": CELL_WIDTH, "h": CELL_HEIGHT},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": CELL_WIDTH, "h": CELL_HEIGHT},
            "sourceSize": {"w": CELL_WIDTH, "h": CELL_HEIGHT},
        }

    atlas.save(OUTPUT / "atomic-sprites.png", optimize=True)
    (OUTPUT / "atomic-sprites.json").write_text(
        __import__("json").dumps(
            {
                "frames": frames,
                "meta": {
                    "image": "atomic-sprites.png",
                    "format": "RGBA8888",
                    "size": {"w": atlas.width, "h": atlas.height},
                    "scale": "1",
                },
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
