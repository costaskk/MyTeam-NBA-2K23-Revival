"""Draws the app's own pictures for card marks and grading: the hologram of a Holo card, the two round stickers, the pattern of the label.
Used where NBA 2K23 is not installed (the web companion); with the game its own pictures take over, see app/marks.js.
Run: python3 tools/art/marks.py"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parents[2] / "app" / "look" / "fx"
FONT = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"


def field(n, seed, waves=7):
    """A smooth pattern that repeats at the edges, bent by a second one so it flows."""
    r, t = np.random.default_rng(seed), np.arange(n) / n * 2 * math.pi
    x, y = np.meshgrid(t, t)
    bend = sum(np.sin(r.integers(1, 3) * x + r.integers(1, 4) * y + r.uniform(0, 6.28)) for _ in range(3)) * .55
    f = sum(np.sin(r.integers(0, 3) * x + r.integers(1, 4) * y + bend * 1.4 + r.uniform(0, 6.28)) / (1 + k * .35) for k in range(waves))
    f -= f.min()
    return f / f.max()


def spectrum(h, sat, val):
    h = (h % 1)[..., None]
    k = (np.array([5, 3, 1]) + h * 6) % 6
    s, v = np.broadcast_to(sat, h.shape[:-1])[..., None], np.broadcast_to(val, h.shape[:-1])[..., None]
    return v - v * s * np.clip(np.minimum(np.minimum(k, 4 - k), 1), 0, 1)


def pic(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8"), "RGB")


def hologram(n=512):
    t = np.arange(n) / n * 2 * math.pi
    x, y = np.meshgrid(t, t)
    f = y / 2 / math.pi * 2 + .13 * np.sin(x + .8 * np.sin(y)) + .075 * np.sin(2 * x - y + 1.3) + .06 * np.sin(3 * y + 2 * x) + .03 * np.sin(5 * x + 2 * y)
    return pic(spectrum(f + .06, .55 + .12 * np.sin(2 * y + x), .97 + 0 * f))


def silk(n, seed, cols, folds=2.2):
    """Colours that run into each other like foil in the light."""
    f, g = field(n, seed), field(n, seed + 1)
    c = np.array([[int(k[i:i + 2], 16) for i in (1, 3, 5)] for k in cols]) / 255
    h = ((f * folds + g * .5) % 1) * len(c)
    i, k = h.astype(int) % len(c), (h % 1)[..., None]
    k = k * k * (3 - 2 * k)
    a = c[i] * (1 - k) + c[(i + 1) % len(c)] * k
    return pic(a * (.93 + .1 * np.sin(f * 17 + g * 4))[..., None])


def words(im, text, size, alpha, tilt=24):
    d = max(im.size) * 2
    t, f = Image.new("L", (d, d), 0), ImageFont.truetype(FONT, size)
    p, w = ImageDraw.Draw(t), int(ImageDraw.Draw(t).textlength(text, f)) + size // 2
    for r, y in enumerate(range(0, d, int(size * 1.35))):
        for x in range(-(r * w // 2) % w - w, d, w):
            p.text((x, y), text, 255, f, stroke_width=0)
    t = t.rotate(tilt, Image.BICUBIC).crop((d // 2 - im.width // 2, d // 2 - im.height // 2, d // 2 - im.width // 2 + im.width, d // 2 - im.height // 2 + im.height))
    edge = t.filter(ImageFilter.FIND_EDGES)
    im.paste((255, 255, 255), mask=t.point(lambda v: int(v * alpha)))
    im.paste((40, 30, 70), mask=edge.point(lambda v: int(v * alpha * 1.6)))
    return im


def disc(face, n=384):
    m = Image.new("L", (n, n), 0)
    ImageDraw.Draw(m).ellipse((3, 3, n - 4, n - 4), fill=255)
    ImageDraw.Draw(face).ellipse((n * .055, n * .055, n * .945, n * .945), outline=(255, 255, 255), width=round(n * .024))
    face = face.convert("RGBA")
    face.putalpha(m)
    return face.resize((192, 192), Image.LANCZOS)


def gavel(im, n=384):
    """A yellow auction hammer with its block, a white bar across."""
    w = Image.new("RGBA", (n * 2, n * 2), 0)
    p, y = ImageDraw.Draw(w), (255, 210, 84, 255)
    c = n
    p.rounded_rectangle((c - 118, c - 62, c + 118, c + 62), 12, fill=y)
    for s in (-1, 1):
        p.rounded_rectangle((c + s * 122 - 17, c - 84, c + s * 122 + 17, c + 84), 13, fill=y)
    p.rounded_rectangle((c - 27, c + 40, c + 27, c + 316), 27, fill=y)
    w = w.rotate(44, Image.BICUBIC, center=(c, c)).resize((n, n), Image.LANCZOS)
    im.paste(w, (-14, -30), w)
    p = ImageDraw.Draw(im)
    p.rounded_rectangle((n * .2, n * .74, n * .56, n * .795), 8, fill=y[:3])
    p.pieslice((n * .25, n * .64, n * .51, n * .84), 180, 360, fill=y[:3])
    bar = Image.new("L", (n, n), 0)
    ImageDraw.Draw(bar).line((n * .2, n * .8, n * .8, n * .2), fill=255, width=round(n * .062))
    im.paste((255, 255, 255), mask=bar)
    return im


def label(w=640, h=96):
    im = silk(640, 21, ['#6f7fe0', '#9a68d8', '#3f9fb8', '#d879c0', '#5560b8', '#7fc4d0'], 2.6).crop((0, 200, w, 200 + h))
    return words(im, "MT ", 22, .34, 14)


hologram().save(OUT / "holo.webp", quality=84)
disc(words(silk(384, 31, ['#f7a9d6', '#cdb7f5', '#a5daf0', '#bdeed0', '#f3d6ee', '#e79ae0']), "MyTEAM ", 46, .16)).save(OUT / "seal_oo.webp", quality=90)
disc(gavel(words(silk(384, 47, ['#e01f8c', '#a514a0', '#ff5a52', '#c22f74', '#8a2fc0', '#f0459a']), "MyTEAM ", 46, .12))).save(OUT / "seal_na.webp", quality=90)
label().save(OUT / "holo_mt.webp", quality=84)
print("drawn", *(f.name + " " + str(f.stat().st_size // 1024) + " KB" for f in sorted(OUT.glob("holo*.webp")) + sorted(OUT.glob("seal*.webp"))))
