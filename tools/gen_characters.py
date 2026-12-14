"""Generates the player and NPC sprite sheets (pixel art, 3/4 top-down chibi style)."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pixel_lib import *

FW, FH = 40, 56          # frame size
FEET = 51                # y of the last shoe row

SKIN = (rgb('#ffe3cf'), rgb('#f6bf9f'), rgb('#d98e80'))
INK = rgb('#3a2347')

DAO = dict(
    skin=SKIN,
    hair=(rgb('#3b2a60'), rgb('#5a4390'), rgb('#7d63b8'), rgb('#b9a4ea')),
    dress=(rgb('#b8467f'), rgb('#e2679f'), rgb('#f78fba'), rgb('#ffc4da')),
    blouse=(rgb('#fff3e0'), rgb('#ecd2b4')),
    trim=rgb('#f6cf6c'),
    shoe=(rgb('#5a3558'), rgb('#8d5a85')),
    sock=rgb('#fff6ec'),
    eye=(rgb('#4b2f86'), rgb('#7c5bd0'), rgb('#b6a1f5')),
    ribbon=(rgb('#c9457a'), rgb('#ff8db3')),
    flower=(rgb('#ff89b4'), rgb('#ffc2d6'), rgb('#f6cf6c')),
    bag=(rgb('#8a5a3c'), rgb('#b9814f'), rgb('#e0b274')),
    hair_style='long', bag_on=True, wings=False, apron=False, hood=False, book=False, leaf=False,
    buns=False, cape=None, star=False, height=0,
)


def _hair_long_back(S, sp, d, sway):
    hd, hm, hl, hg = sp['hair']
    # hair mass behind the body, falls to mid-back
    S.r(10, 14, 21, 16, hd)
    S.ell(20, 14, 10, 8, hd)
    S.r(10 + sway, 28, 21, 9, hd)
    S.ell(20 + sway, 37, 10, 3, hd)
    S.r(12, 20, 3, 15, hm); S.r(26, 20, 3, 15, hm)
    S.px(13 + sway, 35, hm); S.px(27 + sway, 35, hm)


def _skirt(S, sp, by, d, flare=0, shift=0):
    dd, dm, dl, dh = sp['dress']
    # trapezoid skirt with scalloped hem + folds
    top, bot = 33 + by, 42
    S.poly([(14 + shift, top), (27 + shift, top), (31 + shift + flare, bot), (10 + shift - flare, bot)], dm)
    S.poly([(14 + shift, top), (19 + shift, top), (17 + shift, bot), (10 + shift - flare, bot)], dl)   # lit side
    S.poly([(23 + shift, top), (27 + shift, top), (31 + shift + flare, bot), (26 + shift, bot)], dd)    # shadow side
    for fx in (16, 20, 24):
        S.line(fx + shift, top + 3, fx + shift + (fx - 20) // 3, bot - 1, dd)
    S.px(15 + shift, top + 1, dh); S.px(16 + shift, top + 2, dh)
    # lace hem
    for i in range(10 + shift - flare, 32 + shift + flare, 2):
        S.px(i, bot + 1, sp['sock'])
        S.px(i + 1, bot + 1, dl)
    S.r(10 + shift - flare, bot, 22 + 2 * flare, 1, sp['blouse'][0])


def _flower(S, x, y, sp):
    p0, p1, g = sp['flower']
    for dx, dy in ((0, -2), (-2, 0), (2, 0), (0, 2), (-1, -1), (1, -1), (-1, 1), (1, 1)):
        S.px(x + dx, y + dy, p0)
    S.r(x - 1, y - 1, 3, 3, p1)
    S.px(x, y, g)
    S.px(x - 1, y - 1, (255, 255, 255))


def _bow_ribbon(S, x, y, sp):
    rd, rl = sp['ribbon']
    S.r(x - 3, y - 1, 3, 3, rd); S.r(x + 1, y - 1, 3, 3, rd)
    S.px(x - 3, y, rl); S.px(x - 2, y - 1, rl); S.px(x + 3, y, rl); S.px(x + 2, y - 1, rl)
    S.r(x - 1, y - 1, 3, 3, rl); S.px(x, y, rd)


def _satchel(S, sp, x, y):
    bd, bm, bl = sp['bag']
    S.r(x, y, 7, 8, bd)
    S.r(x + 1, y + 1, 5, 6, bm)
    S.r(x, y, 7, 3, bd)
    S.r(x + 1, y + 1, 5, 2, bl)
    S.px(x + 3, y + 3, sp['trim'])
    S.px(x + 1, y + 5, bl)


def draw_down(sp, pose, sway=0):
    S = Spr(FW, FH)
    by = -1 if pose == 2 else 0
    swing = {0: 0, 1: 1, 2: 0, 3: -1}[pose]
    hd, hm, hl, hg = sp['hair']
    sk, sm, ss = sp['skin']
    dd, dm, dl, dh = sp['dress']
    bl0, bl1 = sp['blouse']
    fl = sp.get('float', 0)

    if sp['wings']:
        wa = 0 if pose in (0, 2) else 2
        for sx in (-1, 1):
            cx = 20 + sx * 7
            S.poly([(cx, 24 + by), (cx + sx * 13, 12 - wa), (cx + sx * 16, 22 - wa), (cx + sx * 6, 35 + by)], (178, 214, 255), 250)
            S.poly([(cx, 26 + by), (cx + sx * 11, 17 - wa), (cx + sx * 13, 25 - wa), (cx + sx * 5, 32 + by)], (232, 246, 255), 250)
            S.poly([(cx + sx * 3, 30 + by), (cx + sx * 9, 27 - wa // 2), (cx + sx * 6, 36 + by)], (255, 210, 235), 250)
            S.line(cx, 27 + by, cx + sx * 13, 14 - wa, (120, 150, 230), 255)
            S.line(cx + sx * 2, 29 + by, cx + sx * 14, 22 - wa, (150, 180, 240), 255)

    if sp['hair_style'] == 'long':
        _hair_long_back(S, sp, 'down', sway)
    elif sp['hair_style'] == 'bob':
        S.r(10, 14, 21, 14, hd); S.ell(20, 14, 10, 8, hd); S.ell(20, 27, 10, 2, hd)
    elif sp['hair_style'] == 'buns':
        S.ell(11, 10, 4, 4, hd); S.ell(29, 10, 4, 4, hd)
        S.ell(11, 10, 2, 2, hm); S.ell(29, 10, 2, 2, hm)
        S.r(10, 14, 21, 12, hd); S.ell(20, 14, 10, 8, hd)
        S.r(11, 20, 3, 8, hd); S.r(27, 20, 3, 8, hd)
    elif sp['hair_style'] == 'short':
        S.r(10, 14, 21, 11, hd); S.ell(20, 14, 10, 8, hd)

    if sp['cape']:
        cd, cm, cl = sp['cape']
        S.poly([(13, 26 + by), (27, 26 + by), (31, 43), (9, 43)], cm)
        S.poly([(13, 26 + by), (17, 26 + by), (13, 43), (9, 43)], cl)
        S.poly([(23, 26 + by), (27, 26 + by), (31, 43), (27, 43)], cd)

    # ---- legs + shoes (front view: forward leg is lower, back leg lifts)
    la = {1: 1, 3: -1}.get(pose, 0)     # left leg vertical offset
    ra = -la
    for lx, off in ((16, la), (22, ra)):
        top = 43
        S.r(lx, top, 3, 6 + min(off, 0) + 0, sm)
        S.r(lx, top, 1, 6, sk)
        S.r(lx, top + 3, 3, 3 + min(off, 0), sp['sock'])
        y0 = 48 + off if off > 0 else 48 + off
        sy = FEET - 2 + off
        S.r(lx - 1, sy, 5, 3, sp['shoe'][0])
        S.r(lx - 1, sy, 5, 1, sp['shoe'][1])
        S.px(lx, sy + 1, sp['shoe'][1])
        S.px(lx + 3, sy + 2, (30, 18, 40))

    if sp['wings'] is False and sp['cape'] is None:
        _skirt(S, sp, by, 'down', flare=1 if pose == 2 else 0)
    elif sp['cape']:
        _skirt(S, sp, by, 'down')
    else:
        _skirt(S, sp, by, 'down', flare=1)

    # ---- torso
    S.r(15, 26 + by, 11, 8, bl0)
    S.r(15, 26 + by, 2, 8, bl0); S.r(24, 27 + by, 2, 7, bl1)
    S.r(16, 29 + by, 9, 5, dm)               # bodice
    S.r(16, 29 + by, 3, 5, dl); S.r(23, 29 + by, 2, 5, dd)
    S.r(16, 33 + by, 9, 1, sp['trim'])        # waist band
    if sp['apron']:
        S.r(17, 29 + by, 7, 14, (255, 246, 232)); S.r(17, 29 + by, 7, 1, (240, 220, 200))
        S.r(18, 31 + by, 5, 1, (244, 205, 215)); S.px(17, 41, (240, 220, 200)); S.px(23, 41, (240, 220, 200))
    S.px(20, 31 + by, sp['trim']); S.px(20, 32 + by, sp['trim'])
    # collar + ribbon
    S.r(17, 26 + by, 7, 2, bl0); S.px(16, 27 + by, bl1); S.px(24, 27 + by, bl1)
    _bow_ribbon(S, 20, 28 + by, sp)

    # ---- arms (puffed sleeves + hands)
    for ax, sgn in ((12, -1), (26, 1)):
        adj = swing * (1 if sgn < 0 else -1)
        S.r(ax, 27 + by, 3, 3, bl0); S.px(ax + (0 if sgn < 0 else 2), 29 + by, bl1)
        S.r(ax + (0 if sgn < 0 else 0), 30 + by, 3, 3, sm)
        S.px(ax + (0 if sgn < 0 else 2), 30 + by, ss) if sgn > 0 else S.px(ax, 30 + by, sk)
        S.r(ax, 33 + by + adj, 3, 2, sk)
        S.px(ax + (1), 35 + by + adj, sm)
    if sp['book']:
        S.r(11, 31 + by, 9, 7, (120, 80, 150)); S.r(12, 32 + by, 7, 5, (255, 240, 205)); S.r(15, 32 + by, 1, 5, (180, 140, 100))
        S.r(11, 31 + by, 9, 1, (170, 120, 200))

    # ---- satchel strap and bag
    if sp['bag_on']:
        S.line(17, 27 + by, 27, 36 + by, sp['bag'][0]); S.line(18, 27 + by, 28, 36 + by, sp['bag'][1])
        _satchel(S, sp, 26, 34 + by + swing)

    # ---- head (face first, hair framed around it so the face stays readable)
    if sp['hood']:
        cd, cm, cl = sp['cape']
        S.ell(20, 14 + by, 11, 9, cm); S.r(9, 14 + by, 23, 13, cm)
        S.r(9, 14 + by, 2, 13, cl); S.r(30, 14 + by, 2, 13, cd); S.r(9, 14 + by, 1, 13, cd)
        for gx in range(14, 25):
            S.px(gx, 8 + by + (abs(gx - 19) // 4), cl)
    S.ell(20, 20 + by, 7, 7, sk)
    S.r(13, 21 + by, 15, 4, sk)
    S.r(14, 25 + by, 13, 1, sm)
    S.px(13, 22 + by, sm); S.px(27, 22 + by, ss)
    if sp['hood']:
        S.poly([(13, 13 + by), (27, 13 + by), (27, 17 + by), (24, 19 + by), (21, 16 + by), (18, 19 + by), (15, 17 + by), (13, 18 + by)], hm)
        S.r(15, 14 + by, 3, 1, hl)
    else:
        # hair cap = top half of an ellipse only, then a zig-zag fringe
        S.d.pieslice([10, 6 + by, 30, 24 + by], 180, 360, fill=(*hm, 255))
        S.r(10, 15 + by, 21, 1, hm)
        S.poly([(11, 14 + by), (29, 14 + by), (29, 18 + by), (26, 19 + by), (24, 17 + by), (21, 20 + by), (19, 17 + by), (16, 19 + by), (14, 17 + by), (11, 19 + by)], hm)
        S.r(10, 15 + by, 3, 13, hm); S.r(28, 15 + by, 3, 13, hm)
        S.r(10, 15 + by, 1, 13, hd); S.r(30, 15 + by, 1, 13, hd)
        S.r(12, 18 + by, 1, 8, hl); S.r(28, 18 + by, 1, 6, hl)
        S.r(15, 16 + by, 1, 1, hl); S.r(23, 15 + by, 2, 1, hl)
        for gx in range(14, 25):                         # crown gloss
            S.px(gx, 9 + by + (abs(gx - 19) // 4), hg)
        S.px(13, 11 + by, hl); S.px(26, 11 + by, hl)
    # eyes
    ex = ((15, 20 + by), (23, 20 + by))
    ey = sp['eye']
    for x, y in ex:
        S.r(x, y, 3, 1, INK)
        S.r(x, y + 1, 3, 2, ey[0])
        S.px(x + 1, y + 2, ey[1]); S.px(x + 2, y + 2, ey[1])
        S.px(x, y + 3, ey[2]); S.px(x + 1, y + 3, ey[2])
        S.px(x, y + 1, (255, 255, 255))
        S.px(x + 2, y + 2, ey[2])
    S.px(14, 22 + by, INK); S.px(26, 22 + by, INK)
    # blush + mouth
    S.px(14, 23 + by, rgb('#f79aa6')); S.px(15, 23 + by, rgb('#f79aa6'))
    S.px(25, 23 + by, rgb('#f79aa6')); S.px(26, 23 + by, rgb('#f79aa6'))
    S.px(19, 24 + by, rgb('#c85a6e')); S.px(20, 24 + by, rgb('#c85a6e'))
    # accessory
    if sp['leaf']:
        S.line(20, 8 + by, 20, 4 + by, (92, 168, 88))
        S.poly([(20, 5 + by), (25, 2 + by), (24, 7 + by)], (130, 212, 110)); S.poly([(20, 6 + by), (16, 4 + by), (17, 8 + by)], (96, 178, 92))
    elif sp['star']:
        S.poly([(20, 3 + by), (21, 6 + by), (24, 6 + by), (22, 8 + by), (23, 11 + by), (20, 9 + by), (17, 11 + by), (18, 8 + by), (16, 6 + by), (19, 6 + by)], rgb('#ffe27a'))
        S.px(20, 6 + by, (255, 255, 255))
    elif sp['hood']:
        pass
    else:
        _flower(S, 28, 9 + by, sp)
    return S


def draw_up(sp, pose, sway=0):
    S = Spr(FW, FH)
    by = -1 if pose == 2 else 0
    swing = {0: 0, 1: 1, 2: 0, 3: -1}[pose]
    hd, hm, hl, hg = sp['hair']
    sk, sm, ss = sp['skin']
    dd, dm, dl, dh = sp['dress']
    # back: bag first (behind hair is wrong for satchel; strap crosses back)
    la = {1: 1, 3: -1}.get(pose, 0)
    for lx, off in ((16, la), (22, -la)):
        S.r(lx, 43, 3, 6, sm); S.r(lx, 46, 3, 3, sp['sock'])
        sy = FEET - 2 + off
        S.r(lx - 1, sy, 5, 3, sp['shoe'][0]); S.r(lx - 1, sy, 5, 1, sp['shoe'][1])
    _skirt(S, sp, by, 'up', flare=1 if pose == 2 else 0)
    S.r(15, 26 + by, 11, 8, sp['blouse'][0]); S.r(16, 28 + by, 9, 6, dm); S.r(16, 28 + by, 3, 6, dl); S.r(23, 28 + by, 2, 6, dd)
    S.r(16, 33 + by, 9, 1, sp['trim'])
    # big back bow
    rd, rl = sp['ribbon']
    S.r(15, 33 + by, 4, 4, rd); S.r(22, 33 + by, 4, 4, rd); S.r(19, 33 + by, 3, 3, rl)
    S.px(15, 33 + by, rl); S.px(25, 33 + by, rl); S.px(17, 37 + by, rd); S.px(23, 37 + by, rd)
    for ax, sgn in ((12, -1), (26, 1)):
        adj = swing * (-1 if sgn < 0 else 1)
        S.r(ax, 27 + by, 3, 3, sp['blouse'][0]); S.r(ax, 30 + by, 3, 3, sm); S.r(ax, 33 + by + adj, 3, 2, sk)
    if sp['bag_on']:
        S.line(17, 26 + by, 27, 36 + by, sp['bag'][0]); S.line(18, 26 + by, 28, 36 + by, sp['bag'][1])
        _satchel(S, sp, 26, 34 + by + swing)
    # hair (whole head)
    if sp['hood']:
        cd, cm, cl = sp['cape']
        S.ell(20, 17 + by, 11, 11, cm); S.r(9, 17 + by, 23, 14, cm); S.ell(20, 31 + by, 11, 3, cm)
        S.r(9, 17 + by, 3, 14, cl); S.r(29, 17 + by, 3, 14, cd); S.line(20, 12 + by, 20, 30 + by, cd)
    else:
        S.ell(20, 17 + by, 10, 10, hm)
        S.r(10, 17 + by, 21, 12, hm); S.r(10 + sway, 29 + by, 21, 8, hm); S.ell(20 + sway, 37 + by, 10, 3, hm)
        S.r(10, 14 + by, 3, 22, hd); S.r(28 + sway, 14 + by, 3, 22, hd)
        S.r(30, 20 + by, 1, 15, hd)
        for gx in range(13, 25):
            S.px(gx, 9 + by + abs(gx - 19) // 4, hg)
        S.r(14, 12 + by, 2, 14, hl); S.r(24, 14 + by, 1, 10, hl); S.r(18, 18 + by, 1, 12, hl)
        S.line(20, 12 + by, 20, 36 + by, hd)
        if sp['buns']:
            S.ell(11, 10, 4, 4, hm); S.ell(29, 10, 4, 4, hm)
        if sp['leaf']:
            S.line(20, 8 + by, 20, 4 + by, (92, 168, 88)); S.poly([(20, 5 + by), (25, 2 + by), (24, 7 + by)], (130, 212, 110))
        elif sp['star']:
            S.ell(20, 6 + by, 2, 2, rgb('#ffe27a'))
        else:
            _flower(S, 28, 9 + by, sp)
    return S


def draw_left(sp, pose, sway=0):
    S = Spr(FW, FH)
    by = -1 if pose in (2,) else 0
    hd, hm, hl, hg = sp['hair']
    sk, sm, ss = sp['skin']
    dd, dm, dl, dh = sp['dress']
    swing = {0: 0, 1: 3, 2: 0, 3: -3}[pose]

    if sp['wings']:
        wa = 0 if pose in (0, 2) else 2
        S.poly([(22, 26 + by), (32, 12 - wa), (36, 22 - wa), (26, 35 + by)], (178, 214, 255), 250)
        S.poly([(23, 27 + by), (31, 17 - wa), (34, 25 - wa), (26, 32 + by)], (232, 246, 255), 250)
    # back hair
    if sp['hair_style'] == 'long':
        S.r(18, 11, 13, 22, hd); S.ell(24, 12, 8, 6, hd); S.r(19 + sway, 30, 12, 7, hd); S.ell(25 + sway, 37, 6, 3, hd)
        S.r(25, 18, 3, 17, hm); S.px(26 + sway, 36, hm)
    elif sp['hair_style'] == 'buns':
        S.ell(25, 9, 4, 4, hd); S.ell(25, 9, 2, 2, hm); S.r(18, 12, 12, 13, hd)
    elif sp['hair_style'] == 'bob':
        S.r(18, 12, 13, 15, hd); S.ell(24, 12, 7, 6, hd)
    else:
        S.r(18, 12, 12, 11, hd)

    if sp['cape']:
        cd, cm, cl = sp['cape']
        S.poly([(16, 26 + by), (27, 26 + by), (30, 43), (13, 43)], cm); S.poly([(22, 26 + by), (27, 26 + by), (30, 43), (24, 43)], cd)

    # legs (side: swing front/back horizontally)
    for lx, off, front in ((18, swing, True), (20, -swing, False)):
        c = sm if not front else sk
        S.r(lx + off, 43, 3, 6, c); S.r(lx + off, 46, 3, 3, sp['sock'])
        S.r(lx + off - 2, FEET - 2, 6, 3, sp['shoe'][0]); S.r(lx + off - 2, FEET - 2, 5, 1, sp['shoe'][1])
        S.px(lx + off - 2, FEET, sp['shoe'][1])

    # skirt (narrower in profile)
    top, bot = 33 + by, 42
    S.poly([(16, top), (25, top), (30, bot), (11, bot)], dm)
    S.poly([(16, top), (20, top), (16, bot), (11, bot)], dl)
    S.poly([(23, top), (25, top), (30, bot), (26, bot)], dd)
    S.line(19, top + 3, 17, bot - 1, dd); S.line(22, top + 3, 23, bot - 1, dd)
    for i in range(11, 31, 2):
        S.px(i, bot + 1, sp['sock']); S.px(i + 1, bot + 1, dl)
    S.r(11, bot, 19, 1, sp['blouse'][0])

    # torso
    S.r(16, 26 + by, 9, 8, sp['blouse'][0]); S.r(16, 29 + by, 9, 5, dm); S.r(16, 29 + by, 2, 5, dl); S.r(23, 29 + by, 2, 5, dd)
    S.r(16, 33 + by, 9, 1, sp['trim'])
    if sp['apron']:
        S.r(15, 29 + by, 4, 14, (255, 246, 232)); S.r(15, 29 + by, 4, 1, (240, 220, 200))
    _bow_ribbon(S, 18, 28 + by, sp) if False else (S.r(15, 27 + by, 3, 3, sp['ribbon'][0]), S.px(15, 27 + by, sp['ribbon'][1]))
    # back satchel
    if sp['bag_on']:
        S.line(17, 27 + by, 26, 35 + by, sp['bag'][0]); S.line(18, 27 + by, 27, 35 + by, sp['bag'][1])
        _satchel(S, sp, 24, 33 + by - (swing // 2))

    # near arm
    ax = 18 - swing // 2 + 1
    S.r(ax, 27 + by, 4, 3, sp['blouse'][0]); S.r(ax, 29 + by, 4, 1, sp['blouse'][1])
    S.r(ax, 30 + by, 3, 4, sm); S.r(ax - 1 + (swing // 2) * -1, 33 + by, 3, 3, sk)
    if sp['book']:
        S.r(11, 31 + by, 8, 7, (120, 80, 150)); S.r(12, 32 + by, 6, 5, (255, 240, 205))

    # head in profile (face toward the left)
    S.ell(18, 20 + by, 7, 7, sk); S.r(11, 21 + by, 13, 4, sk); S.r(12, 25 + by, 11, 1, sm)
    S.px(10, 22 + by, sk)          # nose
    # back-of-head hair + cap + short side fringe
    S.r(21, 14 + by, 9, 14, hm); S.r(29, 14 + by, 1, 14, hd)
    S.d.pieslice([9, 6 + by, 31, 24 + by], 180, 360, fill=(*hm, 255))
    S.r(10, 14 + by, 20, 2, hm)
    S.poly([(10, 14 + by), (23, 14 + by), (23, 21 + by), (21, 22 + by), (20, 18 + by), (16, 19 + by), (13, 17 + by), (10, 19 + by)], hm)
    S.r(24, 16 + by, 1, 9, hl)
    for gx in range(13, 25):
        S.px(gx, 9 + by + abs(gx - 17) // 4, hg)
    S.r(14, 13 + by, 7, 1, hl)
    # ear
    S.px(22, 22 + by, sm); S.px(23, 22 + by, sk); S.px(22, 23 + by, ss)
    # eye
    ey = sp['eye']
    S.r(13, 20 + by, 3, 1, INK); S.r(13, 21 + by, 3, 2, ey[0]); S.px(13, 22 + by, ey[1]); S.px(14, 22 + by, ey[1]); S.px(13, 23 + by, ey[2]); S.px(14, 23 + by, ey[2])
    S.px(13, 21 + by, (255, 255, 255)); S.px(15, 22 + by, ey[2])
    S.px(15, 24 + by, rgb('#f79aa6')); S.px(16, 24 + by, rgb('#f79aa6'))
    S.px(12, 25 + by, rgb('#c85a6e'))
    if sp['hood']:
        cd, cm, cl = sp['cape']; S.ell(21, 13 + by, 10, 6, cm); S.r(21, 13 + by, 10, 13, cm); S.r(29, 13 + by, 2, 13, cd)
    elif sp['leaf']:
        S.line(20, 8 + by, 20, 4 + by, (92, 168, 88)); S.poly([(20, 5 + by), (25, 2 + by), (24, 7 + by)], (130, 212, 110))
    elif sp['star']:
        S.ell(19, 7 + by, 2, 2, rgb('#ffe27a'))
    else:
        _flower(S, 27, 10 + by, sp)
    return S


def finish(S, sp, shadow_w=22, shadow_y=None, lift=0):
    """Outline the sprite and put a soft contact shadow underneath."""
    img = outline(S.img)                       # padded by 1px
    img = img.crop((1, 1, 1 + FW, 1 + FH))
    out = Spr(FW, FH)
    sh = soft_shadow(shadow_w, 7, 85)
    out.paste(sh, 20 - shadow_w // 2, (shadow_y if shadow_y else FEET - 1) - 3)
    if lift:
        img = img.transform(img.size, Image.AFFINE, (1, 0, 0, 0, 1, lift))
    out.img.alpha_composite(img)
    return out


def build_sheet(sp, dirs=('down', 'left', 'right', 'up'), poses=(0, 1, 2, 3)):
    sheet = Spr(FW * len(poses), FH * len(dirs))
    for r, d in enumerate(dirs):
        for c, p in enumerate(poses):
            sway = {0: 0, 1: 1, 2: 0, 3: -1}[p]
            if d == 'down':
                fr = draw_down(sp, p, sway)
            elif d == 'up':
                fr = draw_up(sp, p, sway)
            elif d == 'left':
                fr = draw_left(sp, p, sway)
            else:
                fr = draw_left(sp, p, sway).flip()
            fr = finish(fr, sp)
            sheet.paste(fr, c * FW, r * FH)
    return sheet


NPCS = {
    'mimi': dict(DAO, hair=(rgb('#7a3b52'), rgb('#b5546f'), rgb('#d9778e'), rgb('#ffb0c0')), hair_style='buns', buns=True,
                 dress=(rgb('#6f5aa8'), rgb('#9a84d8'), rgb('#bba8f0'), rgb('#dccfff')), apron=True, bag_on=False,
                 ribbon=(rgb('#d85a86'), rgb('#ffa0bf')), flower=(rgb('#fff2a8'), rgb('#ffffff'), rgb('#f2a23a')),
                 skin=(rgb('#ffe6d2'), rgb('#f7c4a4'), rgb('#dc9283'))),
    'luna': dict(DAO, hair=(rgb('#5d5aa8'), rgb('#8f8de0'), rgb('#bdbcf5'), rgb('#eceaff')), hair_style='long', star=True, wings=True,
                 dress=(rgb('#3a3a86'), rgb('#5c5cc4'), rgb('#8585e6'), rgb('#b9b9ff')), bag_on=False,
                 ribbon=(rgb('#e0b84a'), rgb('#fff0a0')), eye=(rgb('#2b3a8a'), rgb('#4f8ee8'), rgb('#9fd4ff')),
                 blouse=(rgb('#eef0ff'), rgb('#c9ccf0')), trim=rgb('#ffe27a'), shoe=(rgb('#3a3a86'), rgb('#7070d0')),
                 skin=(rgb('#fff0e6'), rgb('#f6cdb8'), rgb('#d79c98')), float=1),
    'mua': dict(DAO, hair=(rgb('#2b5b6e'), rgb('#3f8a9c'), rgb('#68b8c2'), rgb('#a9e8e4')), hair_style='bob', hood=True, book=True,
                cape=(rgb('#2f7c80'), rgb('#4aa6a3'), rgb('#7fd0c4')), dress=(rgb('#2f5f78'), rgb('#4f8fb0'), rgb('#7dbbd8'), rgb('#bfe6f5')),
                bag_on=False, ribbon=(rgb('#e8b84a'), rgb('#fff0a0')), eye=(rgb('#1f5a5a'), rgb('#3fb0a8'), rgb('#9ff0e0'))),
    'mam': dict(DAO, hair=(rgb('#4d7a3c'), rgb('#6fa851'), rgb('#98cf6e'), rgb('#cdf09a')), hair_style='short', leaf=True,
                dress=(rgb('#7a5238'), rgb('#a8764c'), rgb('#cf9d6a'), rgb('#efc99a')), bag_on=True,
                ribbon=(rgb('#d85a4a'), rgb('#ff9a80')), blouse=(rgb('#f4f0d0'), rgb('#d8d0a0')), flower=(rgb('#ff7a6a'), rgb('#ffc0b0'), rgb('#fff0a0')),
                bag=(rgb('#5c4630'), rgb('#8a6a46'), rgb('#bf9a68')), eye=(rgb('#3a2a1a'), rgb('#7a5a3a'), rgb('#c0a070'))),
}


def build_npc_sheet(sp):
    sheet = Spr(FW * 2, FH)
    for i, p in enumerate((0, 2)):
        fr = draw_down(sp, p, 0)
        lift = -3 - (1 if p == 2 else 0) if sp.get('float') else 0
        fr = finish(fr, sp, shadow_w=(16 if sp.get('float') else 22))
        if sp.get('float'):
            # redraw: float the body, keep shadow on the ground
            base = Spr(FW, FH)
            base.paste(soft_shadow(14 - (2 if p == 2 else 0), 6, 70), 20 - 7, FEET - 3)
            body = outline(draw_down(sp, p, 0).img).crop((1, 1, 1 + FW, 1 + FH))
            body = body.transform(body.size, Image.AFFINE, (1, 0, 0, 0, 1, 5 + (1 if p == 2 else 0)))
            base.img.alpha_composite(body)
            fr = base
        sheet.paste(fr, i * FW, 0)
    return sheet


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'public/assets'
    save(build_sheet(DAO), f'{out}/characters/dao.png')
    for k, sp in NPCS.items():
        save(build_npc_sheet(sp), f'{out}/npcs/{k}.png')
    print('characters done')
