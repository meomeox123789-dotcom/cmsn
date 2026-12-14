"""Bakes the 1664x1120 overworld ground, the animated lake overlay, the bridge and the vignette.

Everything is drawn at 1:1 with a fixed top-left light so cliffs, walls and props share
one shading direction.  Also exports water-collision rectangles so art and physics match.
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pixel_lib import *
from scipy import ndimage
from scipy.spatial import cKDTree

W, H = 1664, 1120
yy, xx = np.mgrid[0:H, 0:W]
BY = BAYER4[yy % 4, xx % 4]

LAKE = (96, 608, 480, 928)         # x0,y0,x1,y1
BRIDGE_X = (272, 352)


def P(*hx):
    return np.array([rgb(h) for h in hx], dtype=np.uint8)


def rect(x0, y0, x1, y1):
    m = np.zeros((H, W), bool)
    m[max(0, y0):y1, max(0, x0):x1] = True
    return m


def toned(v, pal, spread=0.9):
    n = len(pal)
    lvl = np.clip(np.floor((np.clip(v, 0, 0.9999) + BY * spread / n) * n), 0, n - 1).astype(int)
    return pal[lvl]


def put(arr, mask, rgbarr):
    arr[mask] = rgbarr[mask]


def organic(mask, blur=6, amp=0.35, seed=1, scale=14):
    """Round the corners of a rectangular mask and wobble its edge with noise."""
    im = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    f = np.array(im).astype(float) / 255
    n = value_noise(W, H, scale, seed, 2) - 0.5
    return (f + n * amp) > 0.5


from PIL import ImageFilter


def voronoi(cell, seed, jitter=0.42):
    rng = np.random.default_rng(seed)
    pts = []
    for gy in range(-1, H // cell + 2):
        for gx in range(-1, W // cell + 2):
            pts.append((gx * cell + cell / 2 + (rng.random() - .5) * 2 * jitter * cell,
                        gy * cell + cell / 2 + (rng.random() - .5) * 2 * jitter * cell))
    pts = np.array(pts)
    tree = cKDTree(pts)
    q = np.c_[xx.ravel(), yy.ravel()]
    d, idx = tree.query(q, k=2)
    d1, d2 = d[:, 0].reshape(H, W), d[:, 1].reshape(H, W)
    site = pts[idx[:, 0]].reshape(H, W, 2)
    return idx[:, 0].reshape(H, W), d1, d2, site


def bevelled_stones(base_tones, cell, seed, mortar, hi, lo, tone_noise=0.18):
    """Voronoi flagstones/cobbles with a top-left bevel highlight and bottom-right shadow."""
    cid, d1, d2, site = voronoi(cell, seed)
    e = d2 - d1
    rng = np.random.default_rng(seed + 9)
    per_cell = rng.random(cid.max() + 1)
    tone = base_tones[np.clip((per_cell[cid] * len(base_tones)).astype(int), 0, len(base_tones) - 1)].astype(float)
    vx, vy = site[..., 0] - xx, site[..., 1] - yy
    ln = np.sqrt(vx * vx + vy * vy) + 1e-6
    lit = -(vx * LIGHT[0] + vy * LIGHT[1]) / ln / np.sqrt(LIGHT[0] ** 2 + LIGHT[1] ** 2)
    out = tone.copy()
    # soft dome shading inside each stone
    dome = np.clip(d1 / (cell * 0.55), 0, 1)
    out += (lit[..., None] * 10) * (dome[..., None] ** 1.5)
    edge_hi = (e < 3.2) & (lit > 0.15)
    edge_lo = (e < 3.2) & (lit < -0.15)
    mort = e < 1.6
    out[edge_hi] = np.array(hi, float)
    out[edge_lo] = np.array(lo, float)
    out[mort] = np.array(mortar, float)
    n = (value_noise(W, H, 5, seed + 3, 1) - 0.5) * 255 * tone_noise * 0.25
    out += n[..., None]
    return np.clip(out, 0, 255).astype(np.uint8), mort


def scatter(draw_fn, mask, count, seed, margin=2):
    rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return
    for i in rng.choice(len(xs), size=min(count, len(xs)), replace=False):
        draw_fn(int(xs[i]), int(ys[i]), rng)


def main(out):
    rng = np.random.default_rng(7)
    ground = np.zeros((H, W, 3), np.uint8)

    # ------------------------------------------------------------ region masks
    village = rect(64, 64, 544, 544)
    forest = rect(544, 64, 1024, 544)
    lakez = rect(64, 544, 544, 1024)
    cave = rect(544, 544, 1072, 1024)
    castle = rect(1072, 544, 1600, 1024)
    inner = village | forest | lakez | cave | castle
    void = ~inner

    big = value_noise(W, H, 90, 2, 2)
    mid = value_noise(W, H, 26, 3, 2)
    fine = value_noise(W, H, 7, 4, 1)
    base_v = big * 0.35 + mid * 0.45 + fine * 0.20

    # ------------------------------------------------------------ biomes
    put(ground, void, toned(base_v * 0.8, P('#14302f', '#1a3d38', '#214a43', '#2a5a4f')))
    put(ground, village, toned(base_v * 1.0, P('#5aa95a', '#6cbd60', '#7fcf6d', '#95de7c', '#aeeb96')))
    put(ground, forest, toned(base_v * 0.95, P('#245246', '#2c6353', '#357660', '#438a6d', '#559e7d')))
    put(ground, lakez, toned(base_v * 1.0, P('#5cb287', '#6cc596', '#80d6a6', '#98e4b8', '#b3f0cc')))
    put(ground, cave, toned(base_v * 0.9, P('#2f2846', '#3a3257', '#463d69', '#554b7c', '#665c8f')))

    # castle courtyard: staggered pink/cream pavers with gold inlay border
    pav, mort = bevelled_stones(P('#f4d6df', '#f8e2e7', '#efc9d6', '#fbeaed'), 26, 21, (205, 160, 182), (255, 246, 248), (200, 150, 176))
    calm = toned(value_noise(W, H, 30, 23, 2) * 0.6 + 0.2, P('#f6dbe3', '#f9e5ea', '#fcecef'))
    pav = (pav.astype(float) * 0.45 + calm.astype(float) * 0.55).astype(np.uint8)
    put(ground, castle, pav)

    # ------------------------------------------------------------ dappled light / moss patches in forest
    light = organic(forest & (value_noise(W, H, 40, 11, 2) > 0.62), 3, 0.2, 12)
    ground[light] = np.clip(ground[light].astype(int) + 14, 0, 255)
    moss = forest & (value_noise(W, H, 22, 15, 2) > 0.7)
    ground[moss] = np.clip(ground[moss].astype(int) + np.array([-6, 10, -4]), 0, 255)
    # cave: glowing crack network (Voronoi edges) + flagstone relief
    cs, cmort = bevelled_stones(P('#4a4270', '#514878', '#443c68', '#58507f'), 34, 33, (24, 20, 40), (112, 102, 156), (30, 26, 52))
    put(ground, cave, cs)
    glow = cave & cmort & (value_noise(W, H, 60, 17, 1) > 0.62)
    ground[glow] = (96, 196, 220)
    # castle plaza inlay
    gold = (236, 196, 108)
    ground[rect(1072, 544, 1600, 1024) & ~rect(1076, 548, 1596, 1020)] = (236, 196, 108)

    # ------------------------------------------------------------ roads
    road_raw = (rect(272, 272, 832, 336) | rect(272, 304, 336, 832) | rect(752, 304, 816, 832)
                | rect(272, 736, 1296, 800) | rect(1024, 752, 1168, 816)
                | rect(1260, 736, 1620, 800) | rect(1392, 736, 1488, 760))
    # the lake covers part of the bottom road; the bridge handles that crossing.
    road = organic(road_raw, 7, 0.55, 5, 10) & inner
    # fatten slightly where a road crosses the ridge gaps so stairs read as a landing
    cob, cob_m = bevelled_stones(P('#d6a974', '#e2b985', '#caa070', '#dcb27c'), 15, 41, (150, 106, 78), (246, 222, 170), (150, 108, 80))
    # darker, cooler cobbles in forest/cave
    cob_dark, _ = bevelled_stones(P('#7c8a86', '#889692', '#707e7a', '#93a09b'), 15, 43, (46, 66, 62), (190, 206, 198), (58, 76, 72))
    cob_cave, _ = bevelled_stones(P('#8a7fb0', '#9a8ec2', '#7c70a4', '#a89cd0'), 15, 47, (40, 34, 68), (206, 196, 240), (54, 46, 86))
    road_tex = cob.copy()
    road_tex[forest] = cob_dark[forest]
    road_tex[cave] = cob_cave[cave]
    # road rim: slightly raised kerb on the lit (top-left) side, soft shadow on the other
    er = ndimage.binary_erosion(road, iterations=2)
    rim = road & ~er
    shifted = np.roll(road, (2, 2), (0, 1))
    shadow = (~road) & shifted
    ground[shadow] = (ground[shadow] * 0.78).astype(np.uint8)
    put(ground, road, road_tex)
    ground[rim] = (road_tex[rim] * 0.8).astype(np.uint8)
    lit_rim = rim & np.roll(~road, (1, 1), (0, 1))
    ground[lit_rim] = np.clip(road_tex[lit_rim].astype(int) + 26, 0, 255)

    # grass tufts hugging the road edge to soften it
    edge_zone = ndimage.binary_dilation(road, iterations=5) & ~road & (village | forest | lakez)
    def tuft(x, y, r_):
        base = ground[y, x]
        c = np.clip(base.astype(int) + np.array([-16, -4, -14]), 0, 255)
        c2 = np.clip(base.astype(int) + np.array([14, 18, 8]), 0, 255)
        for dx, h in ((-2, 3), (0, 5), (2, 3)):
            for k in range(h):
                if 0 <= y - k < H and 0 <= x + dx < W and not road[y - k, x + dx]:
                    ground[y - k, x + dx] = c2 if k == h - 1 else c
    scatter(lambda x, y, r_: tuft(x, y, r_), edge_zone, 2200, 51)

    # ------------------------------------------------------------ lake
    lx0, ly0, lx1, ly1 = LAKE
    lake_rect = rect(lx0, ly0, lx1, ly1)
    water = organic(lake_rect, 14, 0.55, 8, 18) & lake_rect
    dist_in = ndimage.distance_transform_edt(water)
    dist_out = ndimage.distance_transform_edt(~water)
    sand = (~water) & (dist_out < 13) & (lakez | village)
    sand_tex = toned(value_noise(W, H, 6, 61, 2), P('#e9d29a', '#f1dfae', '#f7e8c0', '#fbf0d0'))
    put(ground, sand, sand_tex)
    wet = sand & (dist_out < 4)
    ground[wet] = (ground[wet] * np.array([0.86, 0.9, 0.95])).astype(np.uint8)
    # pebbles on the sand
    def pebble(x, y, r_):
        c = [(196, 170, 140), (170, 150, 130), (220, 200, 170)][int(r_.integers(0, 3))]
        ground[y, x] = c
        if r_.random() < 0.5 and x + 1 < W:
            ground[y, x + 1] = tuple(max(0, v - 30) for v in c)
    scatter(pebble, sand & (dist_out > 3), 380, 61)
    wtone = np.clip(dist_in / 46.0, 0, 1)
    wv = 1 - wtone * 0.85 + (value_noise(W, H, 18, 71, 2) - 0.5) * 0.25
    wpal = P('#1f6f8a', '#2a86a0', '#38a0b4', '#58bcc4', '#8cd8d4', '#c6f0e6')
    wcol = toned(np.clip(1 - wv * 0.95, 0, 0.99) * 0.78 + 0.06, wpal[::-1])
    put(ground, water, wcol)
    foam = water & (dist_in < 3)
    ground[foam] = (214, 246, 240)
    foam2 = water & (dist_in >= 3) & (dist_in < 5) & (BY > 0.0)
    ground[foam2] = (150, 222, 220)
    # soft shadow cast by the shore onto the water (top & left edge = light side casts shadow to the right/down)
    sh = water & np.roll(~water, (3, 3), (0, 1)) & ~foam
    ground[sh] = (ground[sh] * 0.82).astype(np.uint8)

    # ------------------------------------------------------------ ridges / walls (2.5D)
    # Horizontal ridge: grass lip -> rock face -> contact shadow
    def h_ridge(x0, x1, y, face=24, rock=None, ivy=False, seed=0):
        rock = rock if rock is not None else P('#6b5f7e', '#857896', '#9c90ad', '#b5aac3')
        r_ = np.random.default_rng(seed)
        for x in range(x0, x1):
            top = y - 4
            # lip
            for dy in range(-6, -3):
                ground[y + dy, x] = np.clip(ground[y + dy, x].astype(int) * (0.92 if dy < -4 else 1.08), 0, 255)
            for dy in range(-4, face):
                t = (dy + 4) / (face + 4)
                tone = 3 if dy < -2 else (2 if t < 0.35 else (1 if t < 0.8 else 0))
                c = rock[tone].astype(int)
                # vertical striations / cracks
                if ((x * 7 + (x // 13) * 5) % 11 == 0) and 2 < dy < face - 3:
                    c = c * 0.78
                if ((x + dy // 6 * 9) % 17 == 0) and dy % 6 == 0:
                    c = c * 0.7
                ground[y + dy, x] = np.clip(c, 0, 255)
        # grass overhang on top of the face
        for x in range(x0, x1):
            ground[y - 4, x] = np.clip(ground[y - 6, x].astype(int) + 18, 0, 255)
            ground[y - 3, x] = np.clip(ground[y - 7, x].astype(int) - 22, 0, 255)
            if (x * 3) % 7 < 3:
                ground[y - 2, x] = np.clip(ground[y - 7, x].astype(int) - 14, 0, 255)
        # contact shadow below the face
        for dy in range(face, face + 12):
            a = 0.55 * (1 - (dy - face) / 12.0)
            for x in range(x0, x1):
                ground[y + dy, x] = (ground[y + dy, x] * (1 - a) + np.array([30, 24, 50]) * a).astype(np.uint8)
        if ivy:
            for _ in range((x1 - x0) // 14):
                ix = int(r_.integers(x0 + 4, x1 - 4)); ln = int(r_.integers(8, face))
                for k in range(ln):
                    ground[y - 2 + k, ix + (k // 5 % 2)] = (62, 140, 80) if k % 3 else (110, 190, 100)
                ground[y - 2 + ln, ix] = (255, 170, 200)

    # Vertical wall/hedge (top-down: cap + side shadow)
    def v_wall(x, y0, y1, kind, seed=0):
        r_ = np.random.default_rng(seed)
        half = 11
        for yv in range(y0, y1):
            for dx in range(-half, half):
                xx_ = x + dx
                if kind == 'hedge':
                    n = ((yv // 7 + (dx // 7)) % 2) * 0.12
                    t = (dx + half) / (2 * half)
                    tone = np.array([62, 138, 78]) if t < 0.3 else (np.array([46, 112, 68]) if t < 0.7 else np.array([34, 86, 58]))
                    c = tone * (1 + n) + (30 if (yv % 9 == 0 and 0.2 < t < 0.5) else 0)
                    # little flowers
                    if (yv * 13 + xx_ * 7) % 53 == 0:
                        c = np.array([255, 150, 190])
                    ground[yv, xx_] = np.clip(c, 0, 255)
                elif kind == 'stone':
                    t = (dx + half) / (2 * half)
                    tone = np.array([196, 190, 214]) if t < 0.25 else (np.array([158, 150, 184]) if t < 0.65 else np.array([112, 104, 142]))
                    if (yv % 14 == 0) or (dx in (-1, 0) and (yv // 14) % 2 == 0 and yv % 14 < 3):
                        tone = tone * 0.7
                    ground[yv, xx_] = np.clip(tone, 0, 255)
                else:  # crystal rock wall
                    t = (dx + half) / (2 * half)
                    tone = np.array([112, 98, 168]) if t < 0.3 else (np.array([80, 68, 130]) if t < 0.7 else np.array([52, 44, 92]))
                    if (yv * 5 + dx * 3) % 31 == 0:
                        tone = np.array([160, 230, 240])
                    ground[yv, xx_] = np.clip(tone, 0, 255)
        # soft drop shadow to the east (light from the left)
        for yv in range(y0, y1):
            for dx in range(half, half + 7):
                a = 0.5 * (1 - (dx - half) / 7.0)
                ground[yv, x + dx] = (ground[yv, x + dx] * (1 - a) + np.array([26, 22, 44]) * a).astype(np.uint8)

    h_ridge(64, 266, 544, 24, P('#6e7a62', '#8a9a78', '#a6b690', '#c4d2a8'), ivy=True, seed=1)
    h_ridge(342, 544, 544, 24, P('#6e7a62', '#8a9a78', '#a6b690', '#c4d2a8'), ivy=True, seed=2)
    h_ridge(544, 746, 544, 26, P('#4a3f66', '#625684', '#7a6ea0', '#9488bc'), seed=3)
    h_ridge(822, 1024, 544, 26, P('#4a3f66', '#625684', '#7a6ea0', '#9488bc'), seed=4)
    h_ridge(1024, 1620, 544, 26, P('#5a4a76', '#74629a', '#8c7ab4', '#a898ce'), ivy=True, seed=5)
    v_wall(544, 64, 266, 'hedge', 1); v_wall(544, 342, 544, 'hedge', 2)
    v_wall(544, 544, 746, 'stone', 3); v_wall(544, 822, 1024, 'stone', 4)
    v_wall(1072, 544, 746, 'crystal', 5); v_wall(1072, 822, 1024, 'crystal', 6)

    # ------------------------------------------------------------ decals: flowers, tufts, stones, runes
    def flower(x, y, r_):
        c = [(255, 150, 190), (255, 255, 255), (255, 226, 120), (200, 170, 255), (255, 190, 150)][int(r_.integers(0, 5))]
        for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
            if 0 <= x + dx < W and 0 <= y + dy < H:
                ground[y + dy, x + dx] = c
        ground[y, x] = (255, 230, 110)
    free_grass = (village | lakez) & ~road & ~water & ~sand & ~ndimage.binary_dilation(road, iterations=4)
    clusters = value_noise(W, H, 48, 91, 2) > 0.56
    scatter(flower, free_grass & clusters, 1500, 81)
    scatter(flower, free_grass & ~clusters, 160, 82)

    def blade(x, y, r_):
        c_d = np.clip(ground[y, x].astype(int) + np.array([-22, -8, -18]), 0, 255)
        c_l = np.clip(ground[y, x].astype(int) + np.array([16, 22, 10]), 0, 255)
        h_ = int(r_.integers(3, 6))
        for k in range(h_):
            ground[y - k, x] = c_l if k == h_ - 1 else c_d
            if h_ > 3 and k > 0:
                ground[y - k, x + 2] = c_d if k < h_ - 1 else c_l
    scatter(blade, (village | lakez | forest) & ~road & ~water & ~sand, 4500, 83)

    def leaf(x, y, r_):
        c = [(214, 130, 70), (232, 176, 88), (170, 90, 80)][int(r_.integers(0, 3))]
        ground[y, x] = c; ground[y, min(W - 1, x + 1)] = tuple(int(v * 0.8) for v in c)
    scatter(leaf, forest & ~road, 260, 84)

    def glowflower(x, y, r_):
        for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
            ground[y + dy, x + dx] = (150, 210, 255)
        ground[y, x] = (255, 255, 255)
    scatter(glowflower, forest & ~road & (value_noise(W, H, 40, 92, 1) > 0.6), 70, 85)

    def shard(x, y, r_):
        c = [(150, 230, 240), (230, 160, 240), (180, 160, 255)][int(r_.integers(0, 3))]
        ground[y, x] = c; ground[y - 1, x] = c
    scatter(shard, cave & ~road, 120, 86)

    # castle: carpet from door to plaza + star emblem
    carpet = rect(1416, 744, 1464, 800) | rect(1424, 800, 1456, 832)
    ground[carpet] = (218, 64, 110)
    ground[rect(1416, 744, 1420, 800) | rect(1460, 744, 1464, 800)] = (246, 206, 108)
    for y_ in range(748, 832, 8):
        ground[y_:y_ + 2, 1420:1460] = (246, 206, 108)
    cx_, cy_ = 1440, 880
    for r_ in range(0, 46):
        for a in np.linspace(0, 2 * math.pi, 360):
            x = int(cx_ + math.cos(a) * r_ * 1.4); y = int(cy_ + math.sin(a) * r_)
            if 0 <= x < W and 0 <= y < H and r_ in (44, 45, 33):
                ground[y, x] = (236, 196, 108)
    for k in range(5):
        a = -math.pi / 2 + k * 2 * math.pi / 5
        b = a + 4 * math.pi / 5
        for t in np.linspace(0, 1, 60):
            x = int(cx_ + (math.cos(a) * (1 - t) + math.cos(b) * t) * 32 * 1.4)
            y = int(cy_ + (math.sin(a) * (1 - t) + math.sin(b) * t) * 32)
            ground[y, x] = (236, 196, 108); ground[y, x + 1] = (236, 196, 108)

    # cave: faint rune circle
    rcx, rcy = 780, 690
    for a in np.linspace(0, 2 * math.pi, 900):
        for r_ in (60, 54):
            x = int(rcx + math.cos(a) * r_ * 1.35); y = int(rcy + math.sin(a) * r_ * 0.9)
            ground[y, x] = (120, 220, 240) if r_ == 60 else (170, 130, 255)

    # soft vignette baked into outer ring so the world edge fades toward the forest
    fade = ndimage.distance_transform_edt(inner) / 40.0
    ring = inner & (fade < 1)
    ground[ring] = (ground[ring] * (0.78 + 0.22 * fade[ring][:, None])).astype(np.uint8)

    Image.fromarray(ground).save(f'{out}/maps/ground.png')

    # ------------------------------------------------------------ lake animation overlay (4 frames)
    bw = lx1 - lx0 + 8; bh = ly1 - ly0 + 8
    frames = Image.new('RGBA', (bw * 4, bh), (0, 0, 0, 0))
    wsub = water[ly0 - 4:ly1 + 4, lx0 - 4:lx1 + 4]
    din = dist_in[ly0 - 4:ly1 + 4, lx0 - 4:lx1 + 4]
    sy, sx = np.mgrid[0:bh, 0:bw]
    for f in range(4):
        a = np.zeros((bh, bw, 4), np.uint8)
        # drifting diagonal wave bands
        phase = f * (2 * math.pi / 4)
        wave = np.sin((sx * 0.11 + sy * 0.045) + phase) + np.sin((sx * 0.047 - sy * 0.09) - phase * 1.0 + 1.7)
        crest = (wave > 1.55) & wsub & (din > 5)
        crest &= ((sx + sy * 2) % 3 != 0)
        a[crest] = (230, 255, 252, 190)
        trough = (wave < -1.6) & wsub & (din > 5)
        a[trough] = (20, 90, 120, 90)
        spark = ((sx * 13 + sy * 7 + f * 31) % 97 == 0) & wsub & (din > 6)
        a[spark] = (255, 255, 255, 255)
        # shoreline foam breathing
        foam_w = wsub & (din < 5 + (1 if f % 2 else 0)) & (din >= 3)
        a[foam_w] = (240, 255, 252, 150)
        frames.paste(Image.fromarray(a, 'RGBA'), (f * bw, 0))
    frames.save(f'{out}/maps/water_anim.png')

    # ------------------------------------------------------------ bridge (separate overlay above water)
    bx0, bx1 = BRIDGE_X
    by0, by1 = ly0 - 26, ly1 + 26
    bwid = (bx1 - bx0) + 24
    bhei = by1 - by0 + 24
    B = Spr(bwid, bhei)
    ox, oy = 8, 6          # pad
    # shadow on the water (down-right)
    for k in range(10):
        B.r(ox + 8 + k // 2, oy + 12 + k, (bx1 - bx0), by1 - by0, (14, 50, 70), 6)
    plank = [rgb('#8a5a3c'), rgb('#a8734c'), rgb('#c68d5c'), rgb('#dea872')]
    for i, y in enumerate(range(0, by1 - by0, 7)):
        tone = plank[(i * 5 + 1) % 4 if i % 3 else 2]
        B.r(ox, oy + y, bx1 - bx0, 6, tone)
        B.r(ox, oy + y, bx1 - bx0, 1, plank[3])
        B.r(ox, oy + y + 6, bx1 - bx0, 1, rgb('#5a3a2a'))
        # nails
        B.px(ox + 4, oy + y + 3, rgb('#4a3a3a')); B.px(ox + bx1 - bx0 - 5, oy + y + 3, rgb('#4a3a3a'))
        if i % 4 == 1:
            B.r(ox + 20 + (i * 11) % 30, oy + y + 2, 12, 1, plank[1])
    # side beams
    for side in (0, 1):
        sx0 = ox + (0 if side == 0 else (bx1 - bx0 - 8))
        B.r(sx0, oy, 8, by1 - by0, rgb('#6a4430')); B.r(sx0, oy, 3 if side == 0 else 2, by1 - by0, rgb('#a46c4c'))
        for y in range(8, by1 - by0, 34):
            # post with cap and rope
            B.r(sx0 - 1, oy + y, 10, 14, rgb('#5a3a2a')); B.r(sx0 - 1, oy + y, 4, 14, rgb('#8a5a3c'))
            B.r(sx0 - 2, oy + y - 4, 12, 5, rgb('#a46c4c')); B.r(sx0 - 2, oy + y - 4, 12, 2, rgb('#dea872'))
            B.r(sx0 + 2, oy + y - 8, 4, 4, rgb('#f6cf6c')); B.px(sx0 + 3, oy + y - 8, (255, 255, 255))
            if y + 34 < by1 - by0:
                B.line(sx0 + 3, oy + y + 6, sx0 + 3, oy + y + 36, rgb('#d9b27a'))
    B.img = outline(B.img, 0.5, pad=1)
    B.img = B.img.crop((1, 1, 1 + bwid, 1 + bhei))
    B.img.save(f'{out}/maps/bridge.png')
    json.dump({'x': bx0 - ox, 'y': by0 - oy, 'w': bwid, 'h': bhei}, open(f'{out}/maps/bridge.json', 'w'))

    # ------------------------------------------------------------ water collision rectangles (inset 6px, bridge excluded)
    solid = ndimage.binary_erosion(water, iterations=7)
    solid[:, bx0:bx1] = False
    rects = []
    step = 8
    for y in range(ly0 - 8, ly1 + 8, step):
        row = solid[y:y + step, :].all(axis=0)
        x = lx0 - 8
        while x < lx1 + 8:
            if row[x]:
                s = x
                while x < lx1 + 8 and row[x]:
                    x += 1
                rects.append([s, y, x - s, step])
            else:
                x += 1
    # merge identical vertical runs
    merged = []
    for r_ in rects:
        for m in merged:
            if m[0] == r_[0] and m[2] == r_[2] and m[1] + m[3] == r_[1]:
                m[3] += r_[3]; break
        else:
            merged.append(r_)
    json.dump({'water': merged, 'lake': list(LAKE), 'bridge': list(BRIDGE_X)}, open(f'{out}/maps/world.json', 'w'))
    print('world baked;', len(merged), 'water collision rects')


def vignette(out):
    w, h = 960, 640
    y, x = np.mgrid[0:h, 0:w]
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    a = np.clip((d - 0.55) / 0.75, 0, 1) ** 1.6 * 150
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., :3] = (24, 14, 40)
    arr[..., 3] = a.astype(np.uint8)
    os.makedirs(f'{out}/effects', exist_ok=True)
    Image.fromarray(arr, 'RGBA').save(f'{out}/effects/vignette.png')


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'public/assets'
    os.makedirs(f'{out}/maps', exist_ok=True)
    main(out)
    vignette(out)
