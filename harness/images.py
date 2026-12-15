"""Makes the post-sized screenshots and the side-by-side image for one comparison.

Reads report/screenshots/full/ (written by grade.mjs) and runs.json in the comparison
folder. The first run in runs.json goes on the left.

Usage: python harness/images.py <comparison-folder>      (run from the repository root)
"""
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont

if len(sys.argv) != 2:
    sys.exit("Usage: python harness/images.py <comparison-folder>")
base = pathlib.Path(sys.argv[1])
runs = json.loads((base / "runs.json").read_text(encoding="utf-8"))["runs"]
out = base / "report" / "screenshots"
full = out / "full"

SUBTITLES = {"pi": "local · Strata + Pi", "claude": "cloud · Claude Code CLI"}
WIDTHS = {"home": 1200, "empty": 1200, "mobile": 480}
PANEL_WIDTH, PAD, CAPTION = 900, 24, 92
CROP_WIDTH, CROP_HEIGHT = 1500, 1380  # the app's column in a 2560x1600 capture


def font(size, bold=False):
    for name in ["segoeuib.ttf", "arialbd.ttf"] if bold else ["segoeui.ttf", "arial.ttf"]:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size)


def to_width(image, width):
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


panels = []
for name, run in runs.items():
    for kind, width in WIDTHS.items():
        image = Image.open(full / f"{name}-{kind}.png").convert("RGB")
        to_width(image, width).save(out / f"{name}-{kind}.png", optimize=True)
    home = Image.open(full / f"{name}-home.png").convert("RGB")
    left = (home.width - CROP_WIDTH) // 2
    panels.append((run, to_width(home.crop((left, 0, left + CROP_WIDTH, CROP_HEIGHT)), PANEL_WIDTH)))

height = max(panel.height for _, panel in panels) + CAPTION + PAD * 2
canvas = Image.new("RGB", (PANEL_WIDTH * len(panels) + PAD * (len(panels) + 1), height), "#111827")
draw = ImageDraw.Draw(canvas)
for index, (run, panel) in enumerate(panels):
    x = PAD + index * (PANEL_WIDTH + PAD)
    draw.text((x + 4, PAD - 4), run["label"], font=font(38, bold=True), fill="#f9fafb")
    draw.text((x + 4, PAD + 44), SUBTITLES[run["provider"]], font=font(24), fill="#9ca3af")
    canvas.paste(panel, (x, CAPTION + PAD))
canvas.save(out / "side-by-side.png", optimize=True)
print(f"wrote {out / 'side-by-side.png'} {canvas.size}")
