"""Derive web-ready brand assets from the supplied logos.

The originals (DILP.jpeg, cedars.jpeg) are never modified. Both have flat,
opaque backgrounds, so a colour key with a small tolerance produces clean
transparency. Output goes to frontend/public/brand/.

Run (from the project root, using the backend virtual environment):

    backend\\.venv\\Scripts\\python.exe scripts\\derive_brand_assets.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend" / "public" / "brand"


def key_background(image: Image.Image, tolerance: int = 26, protect_colour: bool | None = None) -> Image.Image:
    """Make pixels close to the corner colour transparent, then trim.

    ``protect_colour`` defaults to automatic: saturated pixels are only spared
    when the background is near-grey (the Cedars off-white), so white paper
    gaps clear while coloured artwork survives. A saturated background such as
    the DILP blue is keyed everywhere, including the counters inside letters.
    """
    image = image.convert("RGBA")
    width, height = image.size
    background = image.getpixel((0, 0))
    bg_spread = max(background[:3]) - min(background[:3])
    protect = bg_spread < 20 if protect_colour is None else protect_colour

    pixels = image.load()
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            close_to_background = (
                abs(r - background[0]) <= tolerance
                and abs(g - background[1]) <= tolerance
                and abs(b - background[2]) <= tolerance
            )
            if not close_to_background:
                continue
            if protect and max(r, g, b) - min(r, g, b) > 12:
                continue
            pixels[x, y] = (r, g, b, 0)

    bbox = image.getbbox()
    if bbox:
        image = image.crop(bbox)
    return image


def save(image: Image.Image, name: str, max_width: int | None = None) -> None:
    if max_width and image.width > max_width:
        ratio = max_width / image.width
        image = image.resize((max_width, round(image.height * ratio)), Image.LANCZOS)
    path = OUT / name
    image.save(path, optimize=True)
    print(f"  {name:28} {image.width}x{image.height}  {path.stat().st_size // 1024} KB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    dilp_path = ROOT / "DILP.jpeg"
    cedars_path = ROOT / "cedars.jpeg"

    for path in (dilp_path, cedars_path):
        if not path.exists():
            raise SystemExit(f"Missing source asset: {path}")

    print("Deriving DILP assets:")
    dilp = Image.open(dilp_path)
    save(dilp, "dilp-tile.png", max_width=512)
    mark = key_background(dilp, tolerance=30)
    save(mark, "dilp-mark.png", max_width=1024)
    save(mark, "dilp-mark-small.png", max_width=256)

    tile = dilp.convert("RGB").resize((192, 192), Image.LANCZOS)
    tile.save(OUT / "favicon-192.png", optimize=True)
    print(f"  {'favicon-192.png':28} 192x192")

    print("Deriving Cedars assets:")
    cedars = Image.open(cedars_path)
    save(cedars, "cedars-logo-original.jpeg", max_width=640)
    save(key_background(cedars, tolerance=10), "cedars-logo.png", max_width=640)

    print("Done. Originals untouched.")


if __name__ == "__main__":
    main()
