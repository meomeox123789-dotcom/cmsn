"""Pixel-art helper library used by the asset generators.

Light always comes from the TOP-LEFT so every sprite and the ground share one
consistent shading direction – this is what makes the 2.5D look read correctly.
"""
import math
import random
import numpy as np
from PIL import Image, ImageDraw

LIGHT = np.array([-0.55, -0.70, 0.45])
LIGHT = LIGHT / np.linalg.norm(LIGHT)

BAYER4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=float) / 16.0 - 0.5


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, f):
    """Multiply colour brightness; also nudges hue (shadows go cooler, lights warmer)."""
    r, g, b = c[:3]
    if f < 1:
        k = 1 - f
        r, g, b = r * f - 6 * k, g * f - 2 * k, b * f + 10 * k
    else:
        k = f - 1
        r, g, b = r * f + 14 * k, g * f + 8 * k, b * f - 4 * k
    return tuple(int(max(0, min(255, v))) for v in (r, g, b))


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


class Spr:
    """Tiny RGBA canvas with integer-pixel drawing (no anti-aliasing)."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def px(self, x, y, c, a=255):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((int(x), int(y)), (*c[:3], a))

    def r(self, x, y, w, h, c, a=255):
        self.d.rectangle([x, y, x + w - 1, y + h - 1], fill=(*c[:3], a))

    def ell(self, cx, cy, rx, ry, c, a=255):
        self.d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(*c[:3], a))

    def poly(self, pts, c, a=255):
        self.d.polygon(pts, fill=(*c[:3], a))

    def line(self, x0, y0, x1, y1, c, a=255):
        self.d.line([x0, y0, x1, y1], fill=(*c[:3], a))

    def paste(self, other, x, y):
        self.img.alpha_composite(other.img if isinstance(other, Spr) else other, (int(x), int(y)))

    def arr(self):
        return np.array(self.img)

    def set_arr(self, a):
        self.img = Image.fromarray(a.astype(np.uint8), 'RGBA')
        self.d = ImageDraw.Draw(self.img)

    def flip(self):
        s = Spr(self.w, self.h)
        s.img = self.img.transpose(Image.FLIP_LEFT_RIGHT)
        s.d = ImageDraw.Draw(s.img)
        return s


def soft_shadow(w, h, alpha=70, color=(40, 30, 60)):
    """A pixel-friendly 2-step elliptical contact shadow."""
    s = Spr(w, h)
    s.ell(w // 2, h // 2, w // 2 - 1, h // 2 - 1, color, int(alpha * 0.55))
    s.ell(w // 2, h // 2, int(w * 0.36), max(1, int(h * 0.34)), color, int(alpha * 0.55))
    return s


def outline(img, factor=0.38, pad=1, inner=False):
    """Selective outline: border colour is a darkened copy of the neighbouring pixel."""
    a = np.array(img)
    a = np.pad(a, ((pad, pad), (pad, pad), (0, 0)))
    alpha = a[..., 3] > 40
    out = a.copy()
    h, w = alpha.shape
    best = np.full((h, w, 3), -1.0)
    found = np.zeros((h, w), bool)
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        sh = np.roll(alpha, (dy, dx), (0, 1))
        col = np.roll(a[..., :3], (dy, dx), (0, 1)).astype(float)
        take = sh & ~alpha & ~found
        best[take] = col[take]
        found |= take
    # darken, keep slight purple cast so outlines feel soft instead of pure black
    dark = best * factor + np.array([22, 8, 34]) * (1 - factor) * 0.55
    out[found, :3] = np.clip(dark[found], 0, 255).astype(np.uint8)
    out[found, 3] = 255
    return Image.fromarray(out, 'RGBA')


def dome_shade(height, palette, k=1.6, amb=0.30, noise=0.0, seed=0, bayer=True):
    """Shade a height-field with the global light and quantise to `palette`.

    height: 2D float array (0 outside). Returns RGBA uint8 array.
    """
    gy, gx = np.gradient(height)
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(height)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx, ny, nz = nx / ln, ny / ln, nz / ln
    inten = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    inten = np.clip(inten * (1 - amb) + amb, 0, 1)
    if noise:
        rng = np.random.default_rng(seed)
        inten = inten + (rng.random(height.shape) - 0.5) * noise
    n = len(palette)
    hh, ww = height.shape
    yy, xx = np.mgrid[0:hh, 0:ww]
    thr = BAYER4[yy % 4, xx % 4] * 0.55 if bayer else 0
    lvl = np.clip(np.floor(inten * n + thr), 0, n - 1).astype(int)
    pal = np.array(palette, dtype=np.uint8)
    out = np.zeros((hh, ww, 4), np.uint8)
    out[..., :3] = pal[lvl]
    out[..., 3] = (height > 0.001) * 255
    return out


def blob_height(w, h, circles, power=1.0):
    """Union of hemispheres -> height-field (gives scalloped, lobed silhouettes)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    hgt = np.zeros((h, w))
    for cx, cy, r in circles:
        d2 = (xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2
        v = np.sqrt(np.maximum(r * r - d2, 0)) ** power
        hgt = np.maximum(hgt, v)
    return hgt


def speckle(arr, rng, tone_lo, tone_hi, count, mask_fn=None, hi_prob=0.5):
    """Sprinkle 1-2px leaf highlights/shadows over a shaded blob."""
    h, w = arr.shape[:2]
    for _ in range(count):
        x, y = rng.integers(0, w), rng.integers(0, h)
        if arr[y, x, 3] == 0:
            continue
        c = tone_hi if rng.random() < hi_prob else tone_lo
        arr[y, x, :3] = c
        if rng.random() < 0.4 and x + 1 < w and arr[y, x + 1, 3]:
            arr[y, x + 1, :3] = c
    return arr


def value_noise(w, h, scale, seed, octaves=3):
    """Cheap tileable-ish value noise in [0,1] built from upscaled random grids."""
    rng = np.random.default_rng(seed)
    total = np.zeros((h, w))
    amp, norm = 1.0, 0.0
    for o in range(octaves):
        gw, gh = max(2, int(w / scale) + 2), max(2, int(h / scale) + 2)
        g = rng.random((gh, gw))
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((gw * int(scale), gh * int(scale)), Image.BICUBIC)
        a = np.array(im).astype(float) / 255
        total += a[:h, :w] * amp
        norm += amp
        amp *= 0.5
        scale = max(2, scale / 2)
    return total / norm


def save(img, path):
    import os
    os.makedirs(os.path.dirname(path), exist_ok=True)
    (img.img if isinstance(img, Spr) else img).save(path)
