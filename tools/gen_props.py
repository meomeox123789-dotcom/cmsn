"""Generates the prop atlas: trees, house, castle, chest, gates, crystals, items, FX."""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pixel_lib import *
from scipy import ndimage

PROPS = {}   # name -> (PIL.Image, pivot_x, pivot_y)


def add(name, img, px, py):
    img = img.img if isinstance(img, Spr) else img
    if getattr(img, '_padded', False):
        px, py = px + 1, py + 1
    PROPS[name] = (img, px, py)


def pal(*hexes):
    return [rgb(h) for h in hexes]


def foliage(w, h, circles, palette, seed, speck=60, k=1.15):
    hh = blob_height(w, h, circles)
    arr = dome_shade(hh, palette, k=k, amb=0.26, noise=0.12, seed=seed)
    rng = np.random.default_rng(seed)
    speckle(arr, rng, palette[0], palette[-1], speck)
    return arr


def ground_shadow(S, cx, cy, rx, ry, a=70, off=0):
    if not hasattr(S, 'sh'):
        S.sh = Spr(S.w, S.h)
    S.sh.ell(cx + off, cy, rx, ry, (40, 36, 70), int(a * 0.6))
    S.sh.ell(cx + off, cy, int(rx * 0.72), max(1, int(ry * 0.7)), (40, 36, 70), int(a * 0.55))


def fo(S, f=0.4):
    """Outline the body only, then put the (un-outlined) shadow underneath."""
    body = outline(S.img, f)                       # padded by 1px on every side
    out = Image.new('RGBA', body.size, (0, 0, 0, 0))
    if hasattr(S, 'sh'):
        out.alpha_composite(S.sh.img, (1, 1))
    out.alpha_composite(body)
    out._padded = True
    return out


def trunk(S, cx, top, bot, w, tones):
    d, m, l = tones
    S.poly([(cx - w // 2, top), (cx + w // 2, top), (cx + w // 2 + 3, bot), (cx - w // 2 - 3, bot)], m)
    S.poly([(cx - w // 2, top), (cx - 1, top), (cx - 1, bot), (cx - w // 2 - 3, bot)], l)
    S.poly([(cx + 2, top), (cx + w // 2, top), (cx + w // 2 + 3, bot), (cx + 2, bot)], d)
    for y in range(top + 4, bot - 3, 6):
        S.line(cx - 2, y, cx + 1, y + 2, d)
    S.px(cx + w // 2 + 2, bot - 1, d); S.px(cx - w // 2 - 2, bot - 1, l)


# ------------------------------------------------------------------ trees
def tree(name, w, h, base_y, circles, palette, trunk_tones, seed, extra=None, trunk_w=9, trunk_top=None):
    S = Spr(w, h)
    cx = w // 2
    ground_shadow(S, cx + 8, base_y, 24, 6, 80)
    trunk(S, cx, trunk_top or base_y - 30, base_y, trunk_w, trunk_tones)
    arr = foliage(w, h, circles, palette, seed)
    can = Spr(w, h); can.set_arr(arr)
    if extra:
        extra(can, np.random.default_rng(seed + 1))
    # canopy gets its own contact shadow on the trunk
    S.ell(cx, circles[-1][1] + circles[-1][2] - 6, 10, 3, (30, 28, 50), 70)
    S.paste(can, 0, 0)
    img = fo(S, 0.40)
    add(name, img, cx + 1, base_y + 1)


def make_trees():
    g = pal('#2c5a45', '#3f7d52', '#5aa05a', '#82c765', '#b7e58a')
    def blossoms(can, rng):
        arr = can.arr()
        for _ in range(26):
            x, y = int(rng.integers(8, 62)), int(rng.integers(8, 56))
            if arr[y, x, 3]:
                c = [(255, 140, 176), (255, 196, 214), (255, 240, 170)][int(rng.integers(0, 3))]
                can.px(x, y, c); can.px(x + 1, y, c); can.px(x, y + 1, c)
    tree('tree-0', 72, 92, 84,
         [(36, 28, 18), (21, 38, 14), (51, 38, 14), (36, 42, 17), (25, 24, 11), (47, 24, 11), (36, 16, 11)],
         g, pal('#4a2f3a', '#7a4d4a', '#a66d5c'), 11, blossoms)

    p = pal('#1f4a44', '#2b6a55', '#3f8a63', '#62ae72', '#9ad88e')
    circles = [(32, 70, 14), (20, 66, 11), (44, 66, 11), (32, 56, 12), (22, 52, 9), (42, 52, 9), (32, 42, 11),
               (25, 36, 7), (39, 36, 7), (32, 28, 9), (32, 18, 7), (32, 11, 4)]
    tree('tree-1', 64, 100, 90, circles, p, pal('#3c2b33', '#654637', '#8e6448'), 23, None, 8, 70)

    pk = pal('#8a3f74', '#c25a93', '#ee86b6', '#ffb4d2', '#ffe3ee')
    def petals(can, rng):
        arr = can.arr()
        for _ in range(30):
            x, y = int(rng.integers(8, 62)), int(rng.integers(6, 56))
            if arr[y, x, 3]:
                can.px(x, y, (255, 255, 255))
    tree('tree-2', 72, 92, 84,
         [(36, 26, 18), (20, 36, 14), (52, 36, 14), (36, 42, 16), (24, 22, 11), (48, 22, 11), (36, 14, 10), (14, 44, 8), (58, 44, 8)],
         pk, pal('#4a2f45', '#74485e', '#a06b7c'), 31, petals)

    mp = pal('#1f3b66', '#2f5d93', '#4a8cc0', '#72c3d6', '#bff3e8')
    def orbs(can, rng):
        arr = can.arr()
        for _ in range(9):
            x, y = int(rng.integers(10, 60)), int(rng.integers(10, 56))
            if arr[y, x, 3]:
                can.r(x - 1, y - 1, 3, 3, (255, 244, 170)); can.px(x, y, (255, 255, 255))
                can.px(x - 2, y, (255, 230, 130), 140); can.px(x + 2, y, (255, 230, 130), 140)
    tree('tree-3', 72, 92, 84,
         [(36, 28, 18), (21, 38, 14), (51, 38, 14), (36, 42, 17), (25, 24, 11), (47, 24, 11), (36, 16, 11)],
         mp, pal('#2a2646', '#463d6e', '#6a5e96'), 47, orbs)


def make_bush():
    for i, (palette, flower) in enumerate(((pal('#2f6a48', '#43895a', '#62ad63', '#8dd36f', '#c1ee94'), ((255, 140, 176), (255, 236, 150))),
                                          (pal('#27523f', '#37775a', '#4e9a6a', '#72c183', '#a8e8a4'), ((200, 160, 255), (255, 255, 255))))):
        S = Spr(52, 34)
        ground_shadow(S, 26, 29, 20, 4, 70, 3)
        arr = foliage(52, 34, [(14, 20, 10), (26, 15, 12), (38, 20, 10), (26, 22, 10)], palette, 5 + i, 30)
        b = Spr(52, 34); b.set_arr(arr)
        rng = np.random.default_rng(i)
        for _ in range(7):
            x, y = int(rng.integers(8, 44)), int(rng.integers(8, 26))
            if b.arr()[y, x, 3]:
                c = flower[int(rng.integers(0, 2))]
                b.px(x, y, c); b.px(x + 1, y, c); b.px(x, y + 1, (c[0] - 40, c[1] - 40, c[2] - 20))
        S.paste(b, 0, 0)
        add(f'bush-{i}', fo(S, 0.4), 26, 30)


# ------------------------------------------------------------------ rocks / mushrooms / flowers
def make_rock():
    for i, (w, h, polys) in enumerate((
        (56, 42, [(4, 30), (10, 14), (24, 6), (40, 8), (50, 20), (52, 32), (44, 38), (12, 38)]),
        (30, 24, [(2, 18), (6, 8), (16, 3), (25, 8), (28, 18), (22, 22), (6, 22)]),
    )):
        S = Spr(w, h)
        S.poly(polys, (1, 1, 1))
        mask = S.arr()[..., 3] > 0
        dist = ndimage.distance_transform_edt(mask)
        hgt = np.sqrt(dist) * 2.2
        palette = pal('#3a3552', '#58517a', '#7a7399', '#a29cbd', '#d2cde4')
        arr = dome_shade(hgt, palette, k=1.0, amb=0.3, noise=0.10, seed=70 + i)
        arr[..., 3] = mask * 255
        # moss on upper-left
        rng = np.random.default_rng(i)
        for _ in range(int(w * 0.6)):
            x, y = int(rng.integers(3, w - 3)), int(rng.integers(3, h // 2))
            if mask[y, x] and x < w * 0.7:
                arr[y, x, :3] = (100, 170, 96) if rng.random() < 0.6 else (150, 210, 120)
        R = Spr(w, h); R.set_arr(arr)
        # facet crack lines
        R.line(w // 2, 8, w // 2 - 4, h - 12, (62, 56, 88)); R.line(w // 2 + 8, h // 2, w - 12, h - 10, (62, 56, 88))
        sh = Spr(w + 8, h + 6)
        ground_shadow(sh, w // 2 + 5, h - 2, w // 2, 5, 80, 3)
        sh.paste(R, 2, 0)
        add(f'rock-{i}', fo(sh, 0.4), w // 2 + 3, h - 3)


def make_small():
    # red mushroom
    for name, cap, spot, light in (('mushroom-0', rgb('#d9546a'), (255, 240, 220), rgb('#ff8da0')), ('mushroom-1', rgb('#5ab8d8'), (230, 255, 255), rgb('#9ae8f0'))):
        S = Spr(30, 26)
        ground_shadow(S, 15, 22, 11, 3, 70, 2)
        S.r(12, 12, 6, 10, rgb('#f4e2c4')); S.r(12, 12, 2, 10, rgb('#fff6e2')); S.r(16, 12, 2, 10, rgb('#d8bf98'))
        S.ell(15, 11, 11, 7, cap); S.r(4, 11, 23, 3, cap)
        S.d.pieslice([4, 4, 26, 18], 180, 360, fill=(*shade(cap, 1.15), 255))
        S.ell(11, 7, 4, 2, light)
        for x, y in ((9, 10), (15, 6), (20, 10), (24, 12), (6, 12)):
            S.r(x, y, 2, 2, spot)
        S.r(5, 13, 21, 1, shade(cap, 0.7))
        add(name, fo(S, 0.4), 15, 22)
    # flower patches
    cols = [((255, 120, 160), (255, 200, 214)), ((255, 220, 110), (255, 246, 190)), ((190, 150, 255), (230, 214, 255))]
    for i, (a, b) in enumerate(cols):
        S = Spr(44, 28)
        ground_shadow(S, 22, 23, 17, 3, 50, 1)
        rng = np.random.default_rng(i * 3)
        for _ in range(9):
            x, y = int(rng.integers(6, 38)), int(rng.integers(10, 22))
            S.r(x, y + 2, 1, 5, rgb('#3b7a4a')); S.px(x - 1, y + 4, rgb('#5aa05a')); S.px(x + 1, y + 5, rgb('#5aa05a'))
            S.r(x - 1, y, 3, 3, a); S.px(x, y + 1, rgb('#ffe27a')); S.px(x - 1, y, b)
        add(f'flowers-{i}', S.img, 22, 24)
    # fern
    S = Spr(36, 30)
    ground_shadow(S, 18, 25, 13, 3, 60, 2)
    for ang in (-60, -30, 0, 30, 60):
        for t in range(0, 14, 1):
            x = 18 + int(math.sin(math.radians(ang)) * t * 1.15); y = 24 - int(math.cos(math.radians(ang)) * t * 1.5)
            c = rgb('#3f8a57') if t < 9 else rgb('#7fcf7a')
            S.r(x, y, 2, 2, c)
            if t % 3 == 0:
                S.px(x - 2, y + 1, rgb('#5ab068')); S.px(x + 3, y + 1, rgb('#5ab068'))
    add('fern', fo(S, 0.4), 18, 26)
    # reeds
    S = Spr(28, 44)
    for i, (x, h) in enumerate(((6, 30), (11, 38), (16, 34), (21, 28))):
        S.r(x, 40 - h, 2, h, rgb('#4f9a52')); S.px(x, 40 - h, rgb('#a6dc78'))
        if i % 2 == 0:
            S.r(x - 1, 40 - h - 5, 4, 8, rgb('#8a5a3c')); S.px(x, 40 - h - 5, rgb('#c28f5e'))
    add('reeds', fo(S, 0.4), 14, 41)
    # lily pad
    S = Spr(30, 16)
    S.ell(14, 8, 12, 6, rgb('#3c9a6a')); S.ell(13, 7, 9, 4, rgb('#62c486')); S.poly([(14, 8), (28, 5), (28, 11)], rgb('#3a8aa5'))
    S.ell(11, 6, 3, 2, (255, 170, 200)); S.px(11, 5, (255, 240, 170))
    add('lily', S.img, 15, 8)
    # stump / log
    S = Spr(34, 28)
    ground_shadow(S, 17, 24, 13, 3, 60, 2)
    S.r(6, 10, 22, 14, rgb('#7a4d3a')); S.r(6, 10, 7, 14, rgb('#a46c4c')); S.r(22, 10, 6, 14, rgb('#5a3a30'))
    S.ell(17, 10, 11, 5, rgb('#d9a26c')); S.ell(17, 10, 7, 3, rgb('#c28a58')); S.ell(17, 10, 3, 1, rgb('#a46c4c'))
    S.px(12, 7, (255, 230, 170)); S.px(13, 7, (255, 230, 170))
    add('stump', fo(S, 0.4), 17, 25)


# ------------------------------------------------------------------ structures
def brick(S, x0, y0, x1, y1, tones, bh=8, bw=14, light_cols=None):
    """Brick texture with tonal gradient across x (cylinder-like) – tones from dark to light."""
    for y in range(y0, y1):
        row = (y - y0) // bh
        mortar_y = (y - y0) % bh == bh - 1
        for x in range(x0, x1):
            t = (x - x0) / max(1, (x1 - x0 - 1))
            lvl = 3 - int(min(3.0, max(0.0, t * 3.6 - 0.1)))   # left lighter
            c = tones[lvl]
            off = (bw // 2) if row % 2 else 0
            if mortar_y or (x - x0 + off) % bw == 0:
                c = shade(c, 0.86)
            elif (y - y0) % bh == 0:
                c = shade(c, 1.07)
            S.px(x, y, c)


def make_house():
    W, H = 220, 176
    S = Spr(W, H)
    ground_shadow(S, 100, 154, 98, 12, 80, 12)
    wall = pal('#c9a574', '#e4c796', '#f6e2b8', '#fff2d4')
    # side wall (right) – darker, in oblique projection
    S.poly([(158, 150), (158, 86), (182, 72), (182, 138)], wall[0])
    S.poly([(158, 150), (158, 86), (166, 82), (166, 146)], shade(wall[1], 0.86))
    S.r(158, 142, 24, 1, rgb('#6e5a4c'))
    # front wall
    S.r(22, 86, 136, 64, wall[2]); S.r(22, 86, 136, 6, wall[1])
    for y in range(96, 146, 8):
        S.r(24, y, 132, 1, shade(wall[2], 0.95))
    # timber frame
    tim, timl = rgb('#7a4f3c'), rgb('#a36e4f')
    for x in (22, 62, 112, 154):
        S.r(x, 86, 5, 64, tim); S.r(x, 86, 2, 64, timl)
    S.r(22, 86, 136, 4, tim); S.r(22, 118, 136, 3, tim)
    S.line(27, 90, 62, 118, tim); S.line(27, 91, 62, 119, tim)
    S.line(157, 90, 117, 118, tim); S.line(157, 91, 117, 119, tim)
    # stone foundation
    for x in range(22, 158, 11):
        S.r(x, 144, 10, 7, rgb('#8d8aa0') if (x // 11) % 2 else rgb('#a29eb6')); S.r(x, 144, 10, 1, rgb('#c4c0d6'))
    S.r(22, 150, 136, 1, rgb('#5c5870'))
    # door
    S.r(80, 108, 30, 42, rgb('#5a3a30')); S.r(82, 110, 26, 40, rgb('#a46c4c')); S.r(82, 110, 13, 40, rgb('#c28558'))
    S.r(94, 110, 1, 40, rgb('#7a4d3a')); S.d.pieslice([82, 104, 108, 118], 180, 360, fill=(*rgb('#a46c4c'), 255))
    S.px(102, 130, rgb('#ffe27a')); S.px(102, 131, rgb('#ffe27a'))
    S.r(76, 150, 38, 3, rgb('#a29eb6')); S.r(72, 153, 46, 3, rgb('#8d8aa0')); S.r(72, 153, 46, 1, rgb('#c4c0d6'))
    # windows with shutters + flower boxes
    for wx in (36, 126):
        S.r(wx, 104, 26, 24, rgb('#5a3a30')); S.r(wx + 2, 106, 22, 20, rgb('#8ed4e8'))
        S.r(wx + 2, 106, 22, 7, rgb('#c4f0f8')); S.r(wx + 12, 106, 2, 20, rgb('#5a3a30')); S.r(wx + 2, 115, 22, 2, rgb('#5a3a30'))
        S.line(wx + 4, 124, wx + 9, 118, (255, 255, 255)); S.px(wx + 5, 109, (255, 255, 255))
        S.r(wx - 5, 104, 5, 24, rgb('#4a8a72')); S.r(wx + 26, 104, 5, 24, rgb('#4a8a72'))
        S.r(wx - 5, 104, 2, 24, rgb('#78c4a0')); S.r(wx + 26, 104, 2, 24, rgb('#3a7260'))
        S.r(wx - 3, 128, 32, 6, rgb('#8a5a3c')); S.r(wx - 3, 128, 32, 2, rgb('#b9814f'))
        for fx in range(wx - 2, wx + 28, 4):
            c = [(255, 120, 160), (255, 220, 110), (255, 255, 255)][(fx // 4) % 3]
            S.r(fx, 124, 3, 4, c); S.px(fx + 1, 122, c); S.px(fx, 127, rgb('#4f9a52'))
    # hip roof: front slope + right slope, with eave thickness
    rf = pal('#7a3a4a', '#a54a58', '#cf6a62', '#ec8a72')
    S.poly([(158, 88), (186, 72), (150, 38), (138, 40)], rf[0])   # right slope (shade)
    S.poly([(158, 88), (186, 72), (180, 66), (156, 82)], rf[1])
    front = [(6, 90), (164, 90), (138, 40), (46, 40)]
    S.poly(front, rf[2])
    for r_i, y in enumerate(range(44, 90, 7)):
        t = (y - 40) / 50.0
        xl = 46 + (6 - 46) * t; xr = 138 + (164 - 138) * t
        S.line(int(xl), y, int(xr), y, rf[1])
        off = 7 if r_i % 2 else 0
        for x in range(int(xl) + off, int(xr), 14):
            S.line(x, y, x, y + 6, rf[1])
        S.line(int(xl), y + 1, int(xr), y + 1, rf[3])
    S.poly([(6, 90), (164, 90), (162, 85), (8, 85)], rf[1])          # eave thickness
    S.r(6, 90, 158, 2, rgb('#4a2a32'))
    S.line(46, 40, 138, 40, rf[3]); S.line(46, 41, 138, 41, rf[3])
    S.r(46, 38, 92, 3, rf[1]); S.r(46, 38, 92, 1, rf[3])
    # eave shadow on wall
    S.r(24, 92, 134, 3, shade(wall[2], 0.8), 160)
    # chimney
    S.r(104, 14, 22, 34, rgb('#8d8aa0')); S.r(104, 14, 8, 34, rgb('#a29eb6')); S.r(120, 14, 6, 34, rgb('#6a6684'))
    S.r(101, 10, 28, 6, rgb('#6a6684')); S.r(101, 10, 28, 2, rgb('#a29eb6'))
    for y in range(18, 46, 7):
        S.r(104, y, 22, 1, rgb('#6a6684'))
    # dormer
    S.r(66, 52, 32, 28, wall[2]); S.poly([(62, 54), (102, 54), (82, 34)], rf[2]); S.poly([(62, 54), (82, 34), (82, 54)], rf[3])
    S.r(72, 58, 20, 18, rgb('#5a3a30')); S.r(74, 60, 16, 14, rgb('#8ed4e8')); S.r(74, 60, 16, 5, rgb('#c4f0f8')); S.r(81, 60, 2, 14, rgb('#5a3a30'))
    S.px(82, 36, (255, 232, 130)); S.px(82, 35, (255, 232, 130))
    add('house', fo(S, 0.4), 90, 152)


def make_castle():
    W, H = 360, 330
    S = Spr(W, H)
    cx, base = 180, 296
    ground_shadow(S, cx + 18, base + 6, 150, 14, 90, 0)
    stone = pal('#b78aa6', '#d9a8c0', '#efc6d6', '#fde3ea')
    roof = pal('#5a3f94', '#7a58b8', '#9a78d6', '#bd9cf0')
    gold = rgb('#f6cf6c')

    def cone(x0, x1, ytop, ybase, tones):
        mid = (x0 + x1) // 2
        S.poly([(x0 - 4, ybase), (x1 + 4, ybase), (mid, ytop)], tones[2])
        S.poly([(x0 - 4, ybase), (mid, ybase), (mid, ytop)], tones[3])
        S.poly([(mid + 4, ybase), (x1 + 4, ybase), (mid, ytop)], tones[1])
        S.poly([(mid + 12, ybase), (x1 + 4, ybase), (mid, ytop)], tones[0])
        for y in range(ytop + 8, ybase, 8):
            t = (y - ytop) / (ybase - ytop)
            hw = int((x1 - x0 + 8) / 2 * t)
            S.line(mid - hw, y, mid + hw, y, tones[1])
        S.r(x0 - 4, ybase, x1 - x0 + 9, 3, tones[0]); S.r(x0 - 4, ybase, x1 - x0 + 9, 1, tones[3])
        S.r(mid, ytop - 14, 2, 14, rgb('#5a4a6a'))
        S.poly([(mid + 2, ytop - 14), (mid + 16, ytop - 10), (mid + 2, ytop - 5)], rgb('#ff7aa8'))
        S.px(mid + 8, ytop - 10, (255, 255, 255))

    def windows(x, y, n=1):
        for i in range(n):
            wx = x + i * 14
            S.r(wx, y, 10, 18, rgb('#5a3f6a')); S.d.pieslice([wx, y - 5, wx + 9, y + 5], 180, 360, fill=(*rgb('#5a3f6a'), 255))
            S.r(wx + 2, y + 2, 6, 15, rgb('#ffe9a0')); S.r(wx + 2, y + 2, 3, 15, rgb('#fff6cf')); S.r(wx + 4, y + 2, 1, 15, rgb('#a0744a'))
            S.r(wx + 2, y + 9, 6, 1, rgb('#a0744a')); S.r(wx - 1, y + 18, 12, 2, stone[0])

    # back tower (centre, tallest)
    brick(S, 150, 96, 210, 190, stone)
    cone(150, 210, 20, 96, roof)
    windows(172, 112)
    # side towers
    for x0 in (36, 264):
        brick(S, x0, 112, x0 + 60, base, stone)
        for yy in range(112, base, 1):
            S.px(x0, yy, stone[0]); S.px(x0 + 59, yy, stone[0])
        S.r(x0 - 4, 106, 68, 8, stone[1]); S.r(x0 - 4, 106, 68, 2, stone[3]); S.r(x0 - 4, 112, 68, 2, stone[0])
        cone(x0, x0 + 60, 46, 106, roof)
        windows(x0 + 25, 136); windows(x0 + 25, 200)
    # keep body with crenellations
    brick(S, 96, 150, 264, base, stone, bh=9, bw=16)
    for x in range(96, 264, 22):
        S.r(x, 140, 14, 12, stone[2]); S.r(x, 140, 14, 2, stone[3]); S.r(x + 10, 140, 4, 12, stone[1])
    S.r(94, 150, 172, 5, stone[1]); S.r(94, 150, 172, 1, stone[3]); S.r(94, 155, 172, 2, stone[0], 150)
    windows(128, 178, 1); windows(222, 178, 1); windows(150, 178, 1); windows(200, 178, 1)
    # banners
    for bx in (112, 238):
        S.r(bx, 205, 14, 40, rgb('#e0507f')); S.poly([(bx, 245), (bx + 14, 245), (bx + 7, 254)], rgb('#e0507f'))
        S.r(bx, 205, 3, 40, rgb('#ff7aa8')); S.r(bx + 11, 205, 3, 40, rgb('#b83a68'))
        S.r(bx + 6, 214, 2, 6, gold); S.r(bx + 4, 217, 6, 2, gold); S.px(bx + 7, 228, gold); S.r(bx - 2, 203, 18, 3, gold)
    # door with arch + glow
    S.r(150, 226, 60, 70, rgb('#5a3a50')); S.d.pieslice([150, 200, 210, 252], 180, 360, fill=(*rgb('#5a3a50'), 255))
    S.r(156, 232, 48, 64, rgb('#b27a52')); S.d.pieslice([156, 208, 204, 256], 180, 360, fill=(*rgb('#b27a52'), 255))
    S.r(156, 232, 24, 64, rgb('#cf9a68')); S.d.pieslice([156, 208, 180, 256], 180, 360, fill=(*rgb('#cf9a68'), 255))
    S.r(179, 214, 2, 82, rgb('#6a4030'))
    for yy in (240, 262, 282):
        S.r(156, yy, 48, 3, rgb('#4a3040'))
    S.r(171, 262, 4, 6, gold); S.r(185, 262, 4, 6, gold)
    S.d.arc([148, 198, 212, 254], 180, 360, fill=(*gold, 255), width=3)
    S.r(146, 226, 5, 70, stone[0]); S.r(209, 226, 5, 70, stone[0])
    S.poly([(172, 196), (180, 188), (188, 196), (180, 202)], gold)
    # steps (in front of base)
    for i, y in enumerate((296, 300, 304)):
        w = 74 + i * 10
        S.r(cx - w // 2, y, w, 5, stone[2 - i // 2]); S.r(cx - w // 2, y, w, 1, stone[3]); S.r(cx - w // 2, y + 4, w, 1, stone[0])
    # base shading
    S.r(36, base - 2, 228 + 60, 3, stone[0])
    add('castle', fo(S, 0.40), cx, base + 1)


def make_chest():
    for name, opened in (('chest', False), ('chest-open', True)):
        S = Spr(72, 56)
        ground_shadow(S, 36, 48, 28, 5, 80, 3)
        wood = pal('#5a3a30', '#8a5a3c', '#b9814f', '#dfa468')
        gold = pal('#b8862a', '#e0b04a', '#ffe27a')
        S.r(8, 24, 56, 24, wood[1]); S.r(8, 24, 18, 24, wood[2]); S.r(50, 24, 14, 24, wood[0])
        for y in (28, 36, 44):
            S.line(9, y, 62, y, wood[0], 140)
        S.r(8, 24, 56, 3, gold[1]); S.r(8, 44, 56, 4, gold[0]); S.r(8, 24, 4, 24, gold[1]); S.r(60, 24, 4, 24, gold[0]); S.r(30, 24, 12, 24, gold[1]); S.r(30, 24, 3, 24, gold[2])
        if not opened:
            S.d.pieslice([8, 6, 64, 42], 180, 360, fill=(*wood[2], 255)); S.r(8, 24, 56, 3, wood[2])
            S.d.pieslice([8, 6, 36, 42], 180, 360, fill=(*wood[3], 255))
            S.r(8, 22, 56, 4, gold[1]); S.r(30, 10, 12, 16, gold[1]); S.r(30, 10, 3, 16, gold[2])
            S.d.arc([8, 6, 64, 42], 180, 360, fill=(*gold[0], 255), width=2)
            S.r(33, 26, 6, 8, gold[2]); S.px(35, 29, wood[0]); S.px(35, 30, wood[0])
        else:
            S.r(12, 26, 48, 6, rgb('#fff0a0')); S.r(14, 22, 44, 6, rgb('#ffe27a'))
            for x, y in ((18, 20), (30, 17), (42, 19), (50, 22), (24, 24)):
                S.r(x, y, 4, 3, gold[1]); S.px(x, y, (255, 255, 255))
            S.poly([(8, 24), (64, 24), (60, 4), (12, 4)], wood[2]); S.r(12, 4, 48, 3, gold[1]); S.r(8, 22, 56, 3, gold[1])
            S.r(12, 4, 14, 20, wood[3]); S.r(46, 4, 14, 20, wood[1])
            S.r(8, 24, 56, 3, gold[1])
            S.r(30, 24, 12, 4, gold[2])
        add(name, fo(S, 0.4), 36, 48)


def make_gates():
    stone = pal('#7a5a82', '#a07ca6', '#c9a4c8', '#f0d6ee')
    gold = rgb('#ffe27a')

    def pillar(S, x, y, w, h):
        S.r(x, y + 6, w, h - 6, stone[1]); S.r(x, y + 6, w // 3, h - 6, stone[2]); S.r(x + w - w // 3, y + 6, w // 3, h - 6, stone[0])
        S.r(x - 2, y + 2, w + 4, 6, stone[2]); S.r(x - 2, y + 2, w + 4, 2, stone[3]); S.r(x - 2, y + 7, w + 4, 1, stone[0])
        S.r(x + w // 2 - 1, y - 2, 3, 5, gold); S.px(x + w // 2, y - 3, (255, 255, 255))
        S.r(x - 2, y + h - 3, w + 4, 3, stone[0])

    def field(S, x, y, w, h, vertical):
        S.r(x, y, w, h, (255, 170, 220), 70)
        S.r(x + 1, y, max(1, w - 2), h, (255, 210, 238), 90)
        n = (h if vertical else w) // 10
        for i in range(n):
            px_, py_ = (x + w // 2, y + 5 + i * 10) if vertical else (x + 5 + i * 10, y + h // 2)
            S.poly([(px_, py_ - 3), (px_ + 1, py_ - 1), (px_ + 3, py_), (px_ + 1, py_ + 1), (px_, py_ + 3), (px_ - 1, py_ + 1), (px_ - 3, py_), (px_ - 1, py_ - 1)], (255, 246, 200), 230)
        for a in range(0, (h if vertical else w), 4):
            if vertical:
                S.px(x + 1 + (a // 4 % 2) * max(0, w - 3), y + a, (255, 255, 255), 200)
            else:
                S.px(x + a, y + 1 + (a // 4 % 2) * max(0, h - 3), (255, 255, 255), 200)

    for opened in (False, True):
        tag = 'open' if opened else 'closed'
        V = Spr(34, 92)
        if not opened:
            field(V, 11, 18, 12, 56, True)
        pillar(V, 6, 2, 22, 22); pillar(V, 6, 66, 22, 22)
        add(f'gate-v-{tag}', fo(V, 0.4), 17, 46)
        Hh = Spr(92, 34)
        if not opened:
            field(Hh, 18, 11, 56, 12, False)
        pillar(Hh, 2, 6, 22, 22); pillar(Hh, 66, 6, 22, 22)
        add(f'gate-h-{tag}', fo(Hh, 0.4), 46, 17)


def make_crystals():
    sets = (('crystal-0', pal('#3a2a78', '#5a44b0', '#8a72e0', '#c4b0ff', '#f0e6ff')),
            ('crystal-1', pal('#1f5a78', '#2f88a8', '#58c4d8', '#a0f0f0', '#e6ffff')),
            ('crystal-2', pal('#78285a', '#b04a88', '#e07ab8', '#ffb0dc', '#ffe6f4')))
    for name, p in sets:
        S = Spr(44, 58)
        ground_shadow(S, 22, 52, 16, 4, 80, 2)
        shards = [(22, 50, 7, 42, 0), (13, 52, 5, 26, -3), (31, 52, 5, 22, 3), (8, 50, 3, 14, -5), (36, 50, 3, 16, 5)]
        for cx, by, w, h, lean in shards:
            tip = (cx + lean, by - h)
            L = [(cx - w, by), (cx - w + 1, by - h * 0.55), tip]
            S.poly([(cx - w, by), (cx - w, by - int(h * 0.62)), tip, (cx, by - int(h * 0.62)), (cx, by)], p[3])
            S.poly([(cx, by), (cx, by - int(h * 0.62)), tip, (cx + w, by - int(h * 0.62)), (cx + w, by)], p[1])
            S.poly([(cx - w, by - int(h * 0.62)), (cx, by - int(h * 0.62)), tip], p[4])
            S.line(cx - w + 1, by - 2, cx - w + 1, by - int(h * 0.6), p[4])
            S.line(cx + w - 1, by - 2, cx + w - 1, by - int(h * 0.6), p[0])
            S.px(tip[0], tip[1] + 2, (255, 255, 255))
        add(name, fo(S, 0.35), 22, 52)


def make_decor():
    # lamp post
    S = Spr(30, 78)
    ground_shadow(S, 15, 74, 10, 3, 80, 3)
    S.r(13, 20, 4, 54, rgb('#4a4660')); S.r(13, 20, 1, 54, rgb('#7a7698')); S.r(11, 68, 8, 6, rgb('#5a5678')); S.r(11, 68, 8, 1, rgb('#9a96b8'))
    S.r(7, 6, 16, 16, rgb('#4a4660')); S.r(9, 8, 12, 12, rgb('#ffe9a0')); S.r(9, 8, 6, 12, rgb('#fff6cf')); S.r(14, 8, 1, 12, rgb('#4a4660')); S.r(9, 13, 12, 1, rgb('#4a4660'))
    S.poly([(5, 8), (25, 8), (15, 0)], rgb('#6a4a8a')); S.poly([(5, 8), (15, 8), (15, 0)], rgb('#8a6ab0'))
    add('lamp', fo(S, 0.4), 15, 74)
    # signboard
    S = Spr(132, 52)
    ground_shadow(S, 66, 46, 52, 4, 70, 3)
    S.r(16, 14, 6, 34, rgb('#6a4a3a')); S.r(110, 14, 6, 34, rgb('#6a4a3a')); S.r(16, 14, 2, 34, rgb('#9a6a4c'))
    S.r(4, 4, 124, 30, rgb('#6a4a3a')); S.r(6, 6, 120, 26, rgb('#e8c48a')); S.r(6, 6, 120, 5, rgb('#f6dcaa')); S.r(6, 28, 120, 4, rgb('#c8a06a'))
    for x in (9, 120):
        S.px(x, 9, rgb('#5a3a2a')); S.px(x, 28, rgb('#5a3a2a'))
    add('sign', fo(S, 0.4), 66, 47)
    # bench
    S = Spr(64, 36)
    ground_shadow(S, 32, 31, 26, 4, 70, 3)
    S.r(6, 18, 4, 14, rgb('#4a4660')); S.r(54, 18, 4, 14, rgb('#4a4660'))
    S.r(4, 2, 56, 7, rgb('#b9814f')); S.r(4, 2, 56, 2, rgb('#dfa468')); S.r(4, 8, 56, 1, rgb('#6a4a3a'))
    S.r(2, 14, 60, 8, rgb('#a46c4c')); S.r(2, 14, 60, 2, rgb('#dfa468')); S.r(2, 21, 60, 2, rgb('#6a4a3a'))
    S.r(4, 8, 3, 8, rgb('#4a4660')); S.r(57, 8, 3, 8, rgb('#4a4660'))
    add('bench', fo(S, 0.4), 32, 32)
    # barrel
    S = Spr(30, 36)
    ground_shadow(S, 15, 32, 11, 3, 70, 2)
    S.ell(15, 22, 11, 11, rgb('#a46c4c')); S.r(4, 12, 22, 20, rgb('#a46c4c')); S.r(4, 12, 7, 20, rgb('#cf9460')); S.r(20, 12, 6, 20, rgb('#7a4d3a'))
    S.ell(15, 10, 10, 4, rgb('#dfa468')); S.ell(15, 10, 7, 2, rgb('#c28558'))
    for y in (14, 24):
        S.r(4, y, 22, 3, rgb('#4a4660')); S.r(4, y, 22, 1, rgb('#7a7698'))
    add('barrel', fo(S, 0.4), 15, 33)
    # planter
    S = Spr(40, 30)
    ground_shadow(S, 20, 26, 16, 3, 60, 2)
    S.r(4, 14, 32, 12, rgb('#8a5a3c')); S.r(4, 14, 32, 3, rgb('#b9814f')); S.r(4, 22, 32, 4, rgb('#5a3a30'))
    for x in range(6, 36, 5):
        c = [(255, 120, 160), (255, 220, 110), (210, 170, 255)][(x // 5) % 3]
        S.r(x, 9, 2, 6, rgb('#3b7a4a')); S.r(x - 1, 5, 4, 4, c); S.px(x, 6, (255, 255, 255))
    add('planter', fo(S, 0.4), 20, 27)
    # stalagmite
    for i, (w, h) in enumerate(((40, 56), (30, 40))):
        S = Spr(w, h)
        ground_shadow(S, w // 2, h - 6, w // 2 - 3, 4, 80, 2)
        p = pal('#2e2a48', '#4a4470', '#6c6498', '#948cc0', '#c4bce8')
        base = h - 8
        S.poly([(3, base), (w // 2 - 5, 6 + (h // 6)), (w // 2 + 2, 2), (w - 3, base)], p[2])
        S.poly([(3, base), (w // 2 - 5, 6 + (h // 6)), (w // 2 + 2, 2), (w // 2 - 2, base)], p[3])
        S.poly([(w // 2 + 6, base), (w // 2 + 2, 2), (w - 3, base)], p[1])
        S.line(w // 2 + 1, 6, w // 2 - 4, base - 4, p[4])
        S.line(w // 2 + 8, 14, w // 2 + 10, base - 4, p[0])
        add(f'stalag-{i}', fo(S, 0.4), w // 2, h - 6)


# ------------------------------------------------------------------ items
def make_items():
    # star
    S = Spr(40, 40)
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = 17 if i % 2 == 0 else 8
        pts.append((20 + r * math.cos(a), 20 + r * math.sin(a)))
    S.poly(pts, rgb('#f2a93a'))
    S.poly([pts[0], pts[1], (20, 20), pts[9]], rgb('#ffe27a'))
    S.poly([pts[2], pts[3], (20, 20), pts[1]], rgb('#ffd24a'))
    S.poly([pts[4], pts[5], (20, 20), pts[3]], rgb('#f2a93a'))
    S.poly([pts[6], pts[7], (20, 20), pts[5]], rgb('#e08a2a'))
    S.poly([pts[8], pts[9], (20, 20), pts[7]], rgb('#f7b94a'))
    S.px(18, 12, (255, 255, 255)); S.px(19, 12, (255, 255, 255)); S.px(18, 13, (255, 255, 255))
    S.px(16, 18, (255, 255, 255))
    add('item-star', fo(S, 0.35), 20, 20)
    # memory shard (glass photo)
    S = Spr(36, 40)
    S.poly([(18, 2), (30, 10), (28, 34), (18, 38), (8, 34), (6, 10)], rgb('#6fd0cc'))
    S.poly([(18, 2), (30, 10), (18, 22), (6, 10)], rgb('#b6f6f0'))
    S.poly([(6, 10), (18, 22), (8, 34)], rgb('#8ee6dc'))
    S.poly([(30, 10), (28, 34), (18, 38), (18, 22)], rgb('#3f9aa8'))
    S.r(13, 14, 10, 9, rgb('#fff6e0')); S.r(14, 15, 8, 5, rgb('#ffc2d6')); S.px(17, 17, rgb('#ff6f9a')); S.px(19, 17, rgb('#ff6f9a')); S.px(18, 18, rgb('#ff6f9a'))
    S.px(12, 8, (255, 255, 255)); S.px(13, 8, (255, 255, 255)); S.px(10, 14, (255, 255, 255))
    add('item-memory', fo(S, 0.35), 18, 20)
    # letter
    S = Spr(40, 32)
    S.r(3, 6, 34, 23, rgb('#fff1d6')); S.r(3, 6, 34, 23, rgb('#fff1d6'))
    S.poly([(3, 6), (37, 6), (20, 20)], rgb('#ffd9e4'))
    S.poly([(3, 29), (3, 8), (17, 20)], rgb('#f3dcbc')); S.poly([(37, 29), (37, 8), (23, 20)], rgb('#e8cfa8'))
    S.line(3, 29, 17, 19, rgb('#d9bf98')); S.line(37, 29, 23, 19, rgb('#d9bf98'))
    S.r(3, 28, 34, 1, rgb('#d9bf98'))
    S.ell(20, 19, 4, 4, rgb('#d63a6a')); S.ell(19, 18, 2, 2, rgb('#ff7aa0')); S.px(18, 17, (255, 255, 255))
    S.line(4, 7, 19, 19, rgb('#f6b8cc'))
    add('item-letter', fo(S, 0.35), 20, 16)
    # key
    S = Spr(40, 40)
    S.ell(12, 13, 9, 9, rgb('#e0a83a')); S.ell(12, 13, 5, 5, (0, 0, 0, 0)); S.ell(12, 13, 5, 5, rgb('#6a4a3a'))
    S.ell(11, 12, 4, 4, rgb('#8a5a3c')); S.ell(12, 12, 3, 3, rgb('#4a3030'))
    S.d.arc([3, 4, 21, 22], 200, 300, fill=(*rgb('#ffeaa0'), 255), width=2)
    S.poly([(18, 18), (32, 32), (29, 35), (15, 21)], rgb('#e0a83a')); S.poly([(18, 18), (21, 17), (33, 29), (32, 32)], rgb('#ffe27a'))
    S.r(26, 30, 6, 3, rgb('#b8862a')); S.r(23, 26, 5, 3, rgb('#b8862a')); S.r(29, 34, 5, 3, rgb('#b8862a'))
    S.px(10, 8, (255, 255, 255)); S.px(11, 8, (255, 255, 255))
    add('item-key', fo(S, 0.35), 20, 20)


# ------------------------------------------------------------------ fx
def make_fx():
    yy, xx = np.mgrid[0:64, 0:64]
    d = np.sqrt((xx - 31.5) ** 2 + (yy - 31.5) ** 2) / 31.5
    a = np.clip(1 - d, 0, 1) ** 2.2
    for gname, col in (('glow', (255, 255, 255)), ('glow-warm', (255, 214, 120)), ('glow-pink', (255, 140, 205)),
                       ('glow-cyan', (110, 232, 255)), ('glow-violet', (170, 140, 255)), ('glow-gold', (255, 226, 110)),
                       ('glow-mint', (140, 245, 225))):
        arr = np.zeros((64, 64, 4), np.uint8); arr[..., :3] = col; arr[..., 3] = (a * 235).astype(np.uint8)
        add(gname, Image.fromarray(arr, 'RGBA'), 32, 32)
    for i in range(4):
        S = Spr(13, 13)
        r = [2, 4, 6, 4][i]
        c = (255, 246, 200)
        S.r(6 - r, 6, 2 * r + 1, 1, c); S.r(6, 6 - r, 1, 2 * r + 1, c)
        if r > 3:
            S.r(5, 5, 3, 3, (255, 255, 255)); S.px(4, 4, c, 160); S.px(8, 4, c, 160); S.px(4, 8, c, 160); S.px(8, 8, c, 160)
        S.px(6, 6, (255, 255, 255))
        add(f'spark-{i}', S.img, 6, 6)
    S = Spr(6, 5); S.ell(3, 2, 2, 1, (255, 190, 210)); S.px(2, 1, (255, 235, 242)); add('petal', S.img, 3, 2)
    S = Spr(7, 5); S.ell(3, 2, 3, 2, (120, 200, 110)); S.px(2, 1, (190, 240, 140)); add('leaf', S.img, 3, 2)
    S = Spr(4, 4); S.r(1, 1, 2, 2, (255, 246, 170)); S.px(1, 1, (255, 255, 255)); add('firefly', S.img, 2, 2)
    S = Spr(2, 2); S.r(0, 0, 2, 2, (255, 255, 255)); add('dot', S.img, 1, 1)
    S = Spr(8, 8); S.r(0, 0, 8, 8, (1, 1, 1)); add('block', S.img, 4, 4)
    S = Spr(5, 5); S.r(0, 0, 5, 5, (210, 200, 230)); S.px(1, 1, (255, 255, 255)); add('smoke', S.img, 2, 2)


# ------------------------------------------------------------------ atlas packing
def pack(out_dir):
    items = sorted(PROPS.items(), key=lambda kv: -kv[1][0].height)
    ATLAS_W, pad = 1024, 2
    x = y = row_h = 0
    placed = {}
    for name, (img, px_, py_) in items:
        w, h = img.size
        if x + w + pad > ATLAS_W:
            x = 0; y += row_h + pad; row_h = 0
        placed[name] = (x, y, w, h, px_, py_)
        x += w + pad; row_h = max(row_h, h)
    H = 1
    while H < y + row_h + pad:
        H *= 2
    atlas = Image.new('RGBA', (ATLAS_W, H), (0, 0, 0, 0))
    frames = {}
    for name, (x, y, w, h, px_, py_) in placed.items():
        atlas.alpha_composite(PROPS[name][0], (x, y))
        frames[name] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': False,
                        'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h},
                        'pivot': {'x': px_ / w, 'y': py_ / h}}
    os.makedirs(f'{out_dir}/objects', exist_ok=True)
    atlas.save(f'{out_dir}/objects/props.png')
    json.dump({'frames': frames, 'meta': {'image': 'props.png', 'size': {'w': ATLAS_W, 'h': H}, 'scale': '1'}},
              open(f'{out_dir}/objects/props.json', 'w'), indent=1)
    print('atlas', ATLAS_W, H, len(frames), 'frames')


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'public/assets'
    make_trees(); make_bush(); make_rock(); make_small(); make_house(); make_castle(); make_chest()
    make_gates(); make_crystals(); make_decor(); make_items(); make_fx()
    pack(out)
