"""
يولّد صورًا توضيحية بهوية الجمعية لوضع العرض التجريبي (بدلًا من صور حقيقية).
python3 scripts/dev/make-demo-images.py
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT_DIRS = [ROOT / "apps/web/public/demo", ROOT / "apps/admin/public/demo"]
W, H = 1200, 800
S = 2  # رسم بدقة مضاعفة ثم تصغير لتنعيم الحواف

GREEN = (16, 92, 51)
GREEN_L = (43, 144, 95)
GREEN_XL = (181, 227, 199)
ORANGE = (232, 147, 47)
ORANGE_L = (248, 192, 110)
SAND = (248, 244, 234)
SAND_D = (230, 220, 195)
CREAM = (253, 251, 246)
BROWN = (168, 88, 22)

PALETTES = [
    (GREEN, GREEN_L), (SAND_D, SAND), (ORANGE, ORANGE_L), (GREEN_L, GREEN_XL),
    (SAND, ORANGE_L), (GREEN, (10, 60, 34)), (ORANGE_L, SAND), (GREEN_XL, SAND),
    (BROWN, ORANGE), (SAND_D, GREEN_XL), (GREEN_L, ORANGE_L), ((10, 60, 34), GREEN_L),
]


def gradient(c1, c2):
    img = Image.new("RGB", (W * S, H * S), c1)
    px = img.load()
    for y in range(H * S):
        for x in range(0, W * S, 4):
            t = (x / (W * S) * 0.55 + y / (H * S) * 0.45)
            c = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
            for dx in range(4):
                if x + dx < W * S:
                    px[x + dx, y] = c
    return img


def bokeh(img, rnd, color):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(14):
        r = rnd.randint(40, 220) * S
        x, y = rnd.randint(0, W * S), rnd.randint(0, H * S)
        d.ellipse((x - r, y - r, x + r, y + r), fill=color + (rnd.randint(14, 38),))
    layer = layer.filter(ImageFilter.GaussianBlur(18 * S))
    img.paste(layer, (0, 0), layer)


def plate(d, cx, cy, r, food):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=CREAM, outline=SAND_D, width=6 * S)
    d.ellipse((cx - r * 0.72, cy - r * 0.72, cx + r * 0.72, cy + r * 0.72), outline=SAND_D, width=3 * S)
    for i in range(7):
        a = i / 7 * math.tau
        fx, fy = cx + math.cos(a) * r * 0.35, cy + math.sin(a) * r * 0.35
        fr = r * 0.18
        d.ellipse((fx - fr, fy - fr, fx + fr, fy + fr), fill=food[i % len(food)])


def box(d, x, y, w, h, color):
    d.rounded_rectangle((x, y, x + w, y + h), radius=14 * S, fill=color)
    d.rectangle((x, y + h * 0.18, x + w, y + h * 0.26), fill=tuple(max(0, c - 30) for c in color))
    d.rounded_rectangle((x + w * 0.42, y, x + w * 0.58, y + h * 0.5), radius=4 * S, fill=SAND)


def wheat(d, x, y, h, color):
    d.line((x, y, x, y + h), fill=color, width=8 * S)
    for i in range(6):
        yy = y + i * h * 0.11
        for side in (-1, 1):
            d.ellipse((x + side * 34 * S - 22 * S, yy - 12 * S, x + side * 34 * S + 22 * S, yy + 30 * S), fill=color)
    d.ellipse((x - 18 * S, y - 50 * S, x + 18 * S, y + 10 * S), fill=color)


def bread(d, cx, cy, w, h):
    d.ellipse((cx - w, cy - h, cx + w, cy + h), fill=(214, 152, 80))
    for i in range(-2, 3):
        d.arc((cx + i * w * 0.32 - w * 0.2, cy - h * 0.7, cx + i * w * 0.32 + w * 0.2, cy + h * 0.2), 200, 340, fill=(250, 214, 160), width=6 * S)


def house(d, x, y, s, color, roof):
    d.rectangle((x, y, x + s, y + s * 0.8), fill=color)
    d.polygon([(x - s * 0.12, y), (x + s / 2, y - s * 0.55), (x + s * 1.12, y)], fill=roof)
    d.rectangle((x + s * 0.4, y + s * 0.4, x + s * 0.6, y + s * 0.8), fill=SAND)


def truck(d, x, y, s):
    d.rounded_rectangle((x, y, x + s * 1.5, y + s * 0.8), radius=12 * S, fill=GREEN)
    d.rounded_rectangle((x + s * 1.5, y + s * 0.25, x + s * 2.05, y + s * 0.8), radius=12 * S, fill=ORANGE)
    d.rectangle((x + s * 1.6, y + s * 0.33, x + s * 1.9, y + s * 0.5), fill=SAND)
    for wx in (x + s * 0.35, x + s * 1.7):
        d.ellipse((wx - s * 0.17, y + s * 0.68, wx + s * 0.17, y + s * 1.02), fill=(40, 40, 40))
        d.ellipse((wx - s * 0.07, y + s * 0.78, wx + s * 0.07, y + s * 0.92), fill=SAND_D)


def bag(d, cx, cy, s, color):
    d.rounded_rectangle((cx - s / 2, cy - s * 0.3, cx + s / 2, cy + s * 0.6), radius=16 * S, fill=color)
    d.arc((cx - s * 0.25, cy - s * 0.65, cx + s * 0.25, cy - s * 0.05), 180, 360, fill=tuple(max(0, c - 40) for c in color), width=10 * S)
    d.ellipse((cx - s * 0.12, cy, cx + s * 0.12, cy + s * 0.24), fill=SAND)


def bubble(d, x, y, w, h, color):
    d.rounded_rectangle((x, y, x + w, y + h), radius=40 * S, fill=color)
    d.polygon([(x + w * 0.2, y + h), (x + w * 0.12, y + h + 50 * S), (x + w * 0.38, y + h)], fill=color)
    for i in range(3):
        d.rounded_rectangle((x + 40 * S, y + 40 * S + i * 46 * S, x + w - 40 * S - i * 60 * S, y + 64 * S + i * 46 * S), radius=10 * S, fill=SAND)


def compose(index, rnd):
    c1, c2 = PALETTES[index % len(PALETTES)]
    img = gradient(c1, c2)
    bokeh(img, rnd, (255, 255, 255))
    d = ImageDraw.Draw(img)
    cx, cy = W * S // 2, H * S // 2
    food = [ORANGE, GREEN_L, (214, 152, 80), (200, 60, 50), ORANGE_L]
    kind = index % 12
    if kind == 0:
        for i, (dx, dy) in enumerate([(-260, 60), (0, -40), (260, 60)]):
            box(d, cx + dx * S - 150 * S, cy + dy * S - 110 * S, 300 * S, 220 * S, [SAND_D, ORANGE_L, CREAM][i])
    elif kind == 1:
        for i, dx in enumerate((-300, 0, 300)):
            bag(d, cx + dx * S, cy + 40 * S, 240 * S, [ORANGE, GREEN_L, SAND_D][i])
    elif kind == 2:
        plate(d, cx - 230 * S, cy, 190 * S, food)
        d.rounded_rectangle((cx + 60 * S, cy - 220 * S, cx + 380 * S, cy + 220 * S), radius=24 * S, fill=CREAM)
        for i in range(5):
            y = cy - 160 * S + i * 76 * S
            d.ellipse((cx + 100 * S, y, cx + 140 * S, y + 40 * S), fill=GREEN_L)
            d.rounded_rectangle((cx + 160 * S, y + 10 * S, cx + 340 * S, y + 30 * S), radius=8 * S, fill=SAND_D)
    elif kind == 3:
        bubble(d, cx - 360 * S, cy - 230 * S, 440 * S, 300 * S, CREAM)
        wheat(d, cx + 230 * S, cy - 200 * S, 420 * S, ORANGE)
    elif kind == 4:
        for i, (dx, dy) in enumerate([(-280, -40), (0, 60), (280, -40)]):
            plate(d, cx + dx * S, cy + dy * S, 150 * S, food[i:] + food[:i])
    elif kind == 5:
        d.ellipse((cx + 260 * S, cy - 300 * S, cx + 420 * S, cy - 140 * S), fill=CREAM)
        d.ellipse((cx + 300 * S, cy - 320 * S, cx + 460 * S, cy - 160 * S), fill=c1)
        box(d, cx - 300 * S, cy - 60 * S, 280 * S, 220 * S, ORANGE_L)
        box(d, cx + 20 * S, cy - 20 * S, 240 * S, 180 * S, SAND_D)
    elif kind == 6:
        d.pieslice((cx - 330 * S, cy - 330 * S, cx + 330 * S, cy + 330 * S), 0, 180, fill=(196, 128, 60))
        for i in range(5):
            x = cx - 220 * S + i * 110 * S
            d.ellipse((x - 60 * S, cy - 90 * S, x + 60 * S, cy + 30 * S), fill=food[i % len(food)])
        d.arc((cx - 260 * S, cy - 300 * S, cx + 260 * S, cy + 120 * S), 180, 360, fill=(150, 90, 40), width=18 * S)
    elif kind == 7:
        truck(d, cx - 380 * S, cy - 140 * S, 340 * S)
    elif kind == 8:
        d.ellipse((cx - 160 * S, cy - 260 * S, cx + 160 * S, cy + 60 * S), fill=ORANGE_L)
        d.rounded_rectangle((cx - 80 * S, cy + 40 * S, cx + 80 * S, cy + 160 * S), radius=20 * S, fill=SAND_D)
        for a in range(0, 360, 45):
            r1, r2 = 200 * S, 260 * S
            x1, y1 = cx + math.cos(math.radians(a)) * r1, cy - 100 * S + math.sin(math.radians(a)) * r1
            x2, y2 = cx + math.cos(math.radians(a)) * r2, cy - 100 * S + math.sin(math.radians(a)) * r2
            d.line((x1, y1, x2, y2), fill=CREAM, width=14 * S)
    elif kind == 9:
        for i, (dx, dy) in enumerate([(-250, -60), (60, 20), (300, -90), (-60, 160)]):
            bread(d, cx + dx * S, cy + dy * S, 170 * S, 90 * S)
    elif kind == 10:
        for i, dx in enumerate((-380, -110, 160)):
            house(d, cx + dx * S, cy - 40 * S, 230 * S, [CREAM, SAND_D, CREAM][i], [ORANGE, GREEN, BROWN][i])
    else:
        d.ellipse((cx - 330 * S, cy - 200 * S, cx + 70 * S, cy + 200 * S), fill=GREEN_L + (0,))
        d.ellipse((cx - 70 * S, cy - 200 * S, cx + 330 * S, cy + 200 * S), outline=CREAM, width=26 * S)
        d.ellipse((cx - 330 * S, cy - 200 * S, cx + 70 * S, cy + 200 * S), outline=ORANGE, width=26 * S)
    img = img.resize((W, H), Image.LANCZOS)
    noise = Image.effect_noise((W, H), 10).convert("RGB")
    return Image.blend(img, noise, 0.035)


def placeholder_svg():
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0e9d8"/><stop offset="1" stop-color="#d9f2e2"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/><g fill="none" stroke="#105c33" stroke-opacity=".35" stroke-width="10" stroke-linecap="round"><path d="M300 110v170"/><path d="M300 150c-30-10-45-30-45-30M300 190c-30-10-45-30-45-30M300 150c30-10 45-30 45-30M300 190c30-10 45-30 45-30"/></g></svg>"""


def main():
    rnd = random.Random(7)
    for out in OUT_DIRS:
        out.mkdir(parents=True, exist_ok=True)
    for i in range(12):
        img = compose(i, rnd)
        for out in OUT_DIRS:
            img.save(out / f"photo-{i + 1:02d}.jpg", quality=80, optimize=True, progressive=True)
    for out in OUT_DIRS:
        (out / "placeholder.svg").write_text(placeholder_svg(), encoding="utf-8")
    print("✓ صور العرض")


if __name__ == "__main__":
    main()
