"""The ramen-alley scene shown on every dead-end page.

Draws a 160x112 pixel-art back alley at night, a ramen shop run by animals,
in a fixed palette: every pixel is a palette index, and light is stepped along
hand-picked ramps with ordered dithering, never blended. It writes the layers
that src/client/styles/alley.css stacks and animates. The committed PNGs in
src/client/public/alley/v3/ are what ship; this script is how they were made,
and it is never run by CI or the build.

Regenerate (Python 3, Pillow, NumPy):

    python3 scripts/art/ramen-alley.py src/client/public/alley/v3

The output is deterministic, so an unchanged script rewrites identical bytes.
A changed scene ships in a new folder (v4/), never over v3: the images are
cached for a year as immutable.

Open scene (missing game, missing engine, unknown page):
  base.png             the still scene
  lantern-dim.png      only the pixels that change when the lantern dips;
  neon-off.png         likewise for the neon sign, the vending machine's
  vend-dim.png         header, the cat's blink and the coin-return
  cat-blink.png        creature's blink. Everything else is transparent.
  critter-blink.png
  steam.png            16 frames side by side
  ripples.png          8 frames side by side
  rain-far.png, rain-near.png   seamless 160x224 tiles
Closed scene (the 503), the door shut and its light gone:
  closed-base.png, closed-lantern-dim.png, closed-vend-dim.png,
  closed-cat-blink.png, closed-critter-blink.png
Homepage touches (world.css), small sprites from the same characters:
  cat-ledge.png        the cat on the catalogue's edge: three 12x20 frames,
  cat-ledge-moon.png   eyes open, shut and glancing up; moonlit for dark
  tanuki-counter.png   the tanuki peeking over its counter, for "nothing matched"
  closed-sign.png      the 503 door's CLOSED sign, for the failure panels
"""
import math
import os
import random
import sys
import numpy as np
from PIL import Image

W, H = 160, 112
if len(sys.argv) != 2:
    sys.exit('usage: ramen-alley.py OUTPUT_DIR')
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

PALETTE = {
    # night, cool
    'ink': '#07060c', 'n1': '#100f1e', 'n2': '#181730', 'n3': '#22203d',
    'n4': '#2e2b4f', 'n5': '#3d3a63', 'n6': '#565884', 'rain': '#7a86c0',
    # warm light, from lamplit brick up to the hottest interior
    'w1': '#3a2a44', 'w2': '#5a3644', 'w3': '#84483e', 'w4': '#b0633e',
    'w5': '#d68a4a', 'w6': '#f2b866', 'w7': '#ffe1a0', 'w8': '#fff6dc',
    # lantern and noren reds
    'r1': '#3a0c18', 'r2': '#7a1a2a', 'r3': '#b8283a', 'r4': '#e8453e', 'r5': '#ff7a52',
    # neon
    'p1': '#4a1a44', 'p2': '#a8307a', 'p3': '#ff5ab0', 'p4': '#ffd1ea',
    'cy': '#4ad6ee', 'cy2': '#c8fbff',
    # plum crates, wood door, green bin, bottles, cat
    'k1': '#3a1c2a', 'k2': '#5a2a3c', 'k3': '#7a3a4c',
    'd1': '#1d1216', 'd2': '#2b1a1f', 'd3': '#3d2629',
    'g1': '#1d2e36', 'g2': '#2e4450', 'bt': '#2f5a3a', 'bt2': '#8fd19e', 'eye': '#b8f060',
    # bunny and steam
    'bun': '#fbf6ee', 'bun2': '#e0d2c4', 'pink': '#f2a0b0', 'st1': '#6e6a92', 'st2': '#d8cde0',
    # tanuki and frog
    'cy0': '#2a7f9e',
    'vi': '#b07cff',
    'ind1': '#1a2244', 'ind2': '#263466', 'ind3': '#34488a',
    'tn1': '#3a2a26', 'tn2': '#7a5a44', 'fg1': '#2f6a3a', 'fg2': '#7cc45a',
    # the tanuki's leaf on the delivery box: a painted green, between fg1 and fg2
    'lf': '#5f9a48',
}
NAMES = list(PALETTE)
IDX = {n: i for i, n in enumerate(NAMES)}
RGB = np.array([[int(PALETTE[n][k:k + 2], 16) for k in (1, 3, 5)] for n in NAMES], dtype=np.uint8)
T = -1  # transparent, for layers

def I(name):
    return IDX[name]

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def band(level, x, y, n):
    v = level * (n - 1) + (BAYER[y % 4, x % 4] - 0.5) * 0.9
    return int(min(n - 1, max(0, round(v))))

def table(pairs):
    t = np.arange(len(NAMES))
    for a, b in pairs.items():
        t[I(a)] = I(b)
    return t

RED_LIFT = table({'n1': 'n2', 'n2': 'w1', 'n3': 'w1', 'n4': 'w2', 'n5': 'w2', 'w1': 'w2',
                  'w2': 'w3', 'w3': 'w4', 'w4': 'w5', 'w5': 'w6', 'k2': 'k3', 'k1': 'k2'})
PINK_LIFT = table({'n1': 'n2', 'n2': 'p1', 'n3': 'p1', 'n4': 'p1', 'w1': 'p1', 'w2': 'p2', 'p1': 'p2'})
COOL_LIFT = table({'n1': 'n2', 'n2': 'n3', 'n3': 'n4', 'n4': 'n5', 'n5': 'n6', 'w1': 'n4', 'k1': 'n4'})
WARM_LIFT = table({'n1': 'n2', 'n2': 'n3', 'n3': 'w1', 'n4': 'w1', 'w1': 'w2'})
REFLECT = table({'w8': 'w6', 'w7': 'w5', 'w6': 'w4', 'w5': 'w3', 'w4': 'w2', 'w3': 'w1', 'w2': 'n3',
                 'w1': 'n2', 'r5': 'r3', 'r4': 'r3', 'r3': 'r2', 'r2': 'r1', 'r1': 'n1',
                 'p4': 'p2', 'p3': 'p2', 'p2': 'p1', 'p1': 'n1', 'cy2': 'cy', 'cy': 'n5',
                 'bun': 'w4', 'bun2': 'w3', 'pink': 'w3', 'n6': 'n4', 'n5': 'n3', 'n4': 'n2',
                 'n3': 'n2', 'n2': 'n1', 'k3': 'k1', 'k2': 'k1', 'g2': 'g1', 'd3': 'd1', 'd2': 'd1'})
# anything not listed reflects as plain dark water: the tanuki's fur once came
# back unchanged and drew a smudge across the light
_listed = {I(n) for n in ('w8', 'w7', 'w6', 'w5', 'w4', 'w3', 'w2', 'w1', 'r5', 'r4', 'r3', 'r2', 'r1',
                          'p4', 'p3', 'p2', 'p1', 'cy2', 'cy', 'bun', 'bun2', 'pink', 'n6', 'n5', 'n4',
                          'n3', 'n2', 'k3', 'k2', 'g2', 'd3', 'd2')}
for _i in range(len(NAMES)):
    if _i not in _listed:
        REFLECT[_i] = I('n2')
SHADE = table({'n3': 'n2', 'n2': 'n1', 'n4': 'n3', 'w1': 'n2', 'w2': 'w1', 'w3': 'w2'})
LUMA = RGB.astype(float) @ np.array([0.3, 0.59, 0.11])

GROUND = 86
DOOR_X0, DOOR_X1, DOOR_Y0 = 90, 118, 46
OPEN_X0, OPEN_X1 = 90, 113                 # the open doorway; the door, swung back, fills the rest
BACK = (97, 110, 52, 75)                   # the room's back wall: x0, x1, y0, y1
LIGHT = (95, 64)
LANTERN = (74, 52)
SIGN = (104, 33)
VEND = (6, 46, 28)   # x0, y0, x1
BANNER_PW, BANNER_GAP, BANNER_ROD_Y = 11, 1, 7   # clear of the neon box below
BANNER_X0 = SIGN[0] - (3 * BANNER_PW + 2 * BANNER_GAP) // 2
BANNER_LENGTHS = (14, 15, 14)

def banner_mask():
    m = np.zeros((H, W), bool)
    for k, length in enumerate(BANNER_LENGTHS):
        x0 = BANNER_X0 + k * (BANNER_PW + BANNER_GAP)
        m[BANNER_ROD_Y + 1:BANNER_ROD_Y + 1 + length, x0:x0 + BANNER_PW] = True
    return m

def light_at(x, y, radius=58.0):
    dx, dy = (x - LIGHT[0]) * 0.9, (y - LIGHT[1]) * 1.1
    return max(0.0, 1.0 - math.hypot(dx, dy) / radius) ** 1.35

def put(c, x0, y0, art, key):
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch in key:
                c[y0 + j, x0 + i] = I(key[ch])

def glow(c, cx, cy, r, lift, strength):
    for y in range(max(0, cy - r), min(H, cy + r)):
        for x in range(max(0, cx - r), min(W, cx + r)):
            d = math.hypot(x - cx, y - cy) / r
            if d < 1:
                for _ in range(band((1 - d) ** 2 * strength, x, y, 3)):
                    c[y, x] = lift[c[y, x]]

# The tanuki's head as the homepage's counter shows it (tanuki_counter).
COUNTER_TANUKI = [
    '.kk.....kk.',
    '.kpk...kpk.',
    '.ttttttttt.',
    'hhhhhhhhhhh',
    'ttttttttttt',
    'tkkkkckkkkt',
    'kkekkckkekk',
    'tkkcccccckt',
    '.tcccncccc.',
    '..ccccccc..',
    '...ttttt...',
]

def headband_tails(c, x0, y0):
    c[y0 + 3, x0 - 1] = I('r4'); c[y0 + 4, x0 - 2] = I('r4'); c[y0 + 5, x0 - 2] = I('r3')

def draw_sign(c, nx, ny, sign):
    """The shop's sign, hung from a nail at nx, ny by two cords: CLOSED in
    3x5 letters ('en'), or クローズ."""
    bw, bh = (25 if sign == 'en' else 27), 9
    bx_, by_ = nx - bw // 2, ny + 4
    for ex in (bx_ + 3, bx_ + bw - 4):                       # two cords, nail to board
        steps = max(abs(ex - nx), by_ - ny)
        for k in range(1, steps):
            c[ny + round(k * (by_ - ny) / steps), nx + round(k * (ex - nx) / steps)] = I('w3')
    c[ny, nx] = I('n6')                                    # nail
    c[by_:by_ + bh, bx_:bx_ + bw] = I('w2')                  # board
    c[by_, bx_:bx_ + bw] = I('w3')                           # top edge
    c[by_ + bh - 1, bx_:bx_ + bw] = I('k1')                  # bottom edge
    c[by_:by_ + bh, bx_] = I('w3'); c[by_:by_ + bh, bx_ + bw - 1] = I('k1')
    c[by_ + 7, bx_ + 3:bx_ + 6] = I('k1'); c[by_ + 7, bx_ + bw - 8:bx_ + bw - 6] = I('k1')   # grain, below the letters
    if sign == 'en':
        font = {
            'C': ['###', '#..', '#..', '#..', '###'],
            'L': ['#..', '#..', '#..', '#..', '###'],
            'O': ['###', '#.#', '#.#', '#.#', '###'],
            'S': ['###', '#..', '###', '..#', '###'],
            'E': ['###', '#..', '##.', '#..', '###'],
            'D': ['##.', '#.#', '#.#', '#.#', '##.'],
        }
        glyphs, gw = [font[ch] for ch in 'CLOSED'], 3
    else:
        glyphs, gw = [
            ['.#...', '.####', '#...#', '...#.', '.##..'],       # ク
            ['#####', '#...#', '#...#', '#...#', '#####'],       # ロ
            ['.....', '.....', '#####', '.....', '.....'],       # ー
            ['####.', '...#.', '..#..', '.#.#.', '#...#'],       # ス, dakuten added below
        ], 5
    total = len(glyphs) * gw + (len(glyphs) - 1)
    gx = bx_ + (bw - total) // 2 + ((bw - total) % 2) - (0 if sign == 'en' else 1)   # room for ズ's dots
    for g in glyphs:
        put(c, gx, by_ + 2, g, {'#': 'bun2'})
        gx += gw + 1
    if sign != 'en':
        lx_ = gx - gw - 1                                    # the last glyph's left edge
        c[by_ + 1, lx_ + 4] = I('bun2'); c[by_ + 1, lx_ + 6] = I('bun2')   # ズ's dakuten
    return c

# The cat on the bin, its tail curled up its side.
SCENE_CAT = [
    '..#....#...',
    '..##..##...',
    '.########..',
    '.##e##e##..',
    '.########..',
    '..######...',
    '...####..#.',
    '..#####...#',
    '.#######..#',
    '.########.#',
    '.##.######.#',
    '.##.#######.',
    '.##.######..',
    '##########..',
]

# ---- the shop's doorway and the people in it ---------------------------------

def outline(c, x0, y0, art, col='d1', floor=H):
    """A dark outline around every filled cell of art, down to the floor."""
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch == '.':
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                jj, ii = j + dy, i + dx
                if 0 <= jj < len(art) and 0 <= ii < len(row) and art[jj][ii] != '.':
                    continue
                if y0 + jj < floor:
                    c[y0 + jj, x0 + ii] = I(col)

def draw_room(c):
    """The shop seen through its open door: side walls, floor and ceiling all
    run back to a smaller far wall, which is what makes it a room."""
    bx0, bx1, by0, by1 = BACK
    c[DOOR_Y0:by0, OPEN_X0:OPEN_X1] = I('w2')                # ceiling
    for x in range(OPEN_X0, bx0):                            # left wall, lit
        k = (x - OPEN_X0 + 1) / (bx0 - OPEN_X0 + 1)
        top = round(DOOR_Y0 + k * (by0 - DOOR_Y0)); bot = round(GROUND - 1 - k * (GROUND - 1 - by1))
        c[top:bot + 1, x] = I('w4'); c[top, x] = I('w3')
    for x in range(bx1, OPEN_X1):                            # right wall, in shade
        k = (OPEN_X1 - x) / (OPEN_X1 - bx1 + 1)
        top = round(DOOR_Y0 + k * (by0 - DOOR_Y0)); bot = round(GROUND - 1 - k * (GROUND - 1 - by1))
        c[top:bot + 1, x] = I('w3')
    for y in range(by1, GROUND):                             # floor, lighter towards the street
        k = (y - by1) / (GROUND - by1)
        x0 = round(bx0 - k * (bx0 - OPEN_X0)); x1 = round(bx1 + k * (OPEN_X1 - bx1))
        for x in range(x0, x1):
            c[y, x] = I('w4' if BAYER[y % 4, x % 4] < 0.25 + 0.5 * k else 'w3')
        if y in (79, 83):                                    # boards
            c[y, x0:x1] = I('w2')

    def line(xa, ya, xb, yb, col):
        n = max(abs(xb - xa), abs(yb - ya))
        for k in range(n + 1):
            c[round(ya + (yb - ya) * k / n), round(xa + (xb - xa) * k / n)] = I(col)
    line(OPEN_X0, DOOR_Y0, bx0 - 1, by0 - 1, 'w1'); line(OPEN_X1 - 1, DOOR_Y0, bx1, by0 - 1, 'w1')
    line(OPEN_X0, GROUND - 1, bx0 - 1, by1, 'w2'); line(OPEN_X1 - 1, GROUND - 1, bx1, by1, 'w2')
    # the back wall: a rail of menu tags, and the counter
    c[by0:by1, bx0:bx1] = I('w5')
    c[by0:by1, bx0 - 1] = I('w3'); c[by0:by1, bx1] = I('w2')
    c[by0, bx0:bx1] = I('w4')
    c[by0 + 1, bx0:bx1] = I('d3')
    for x in range(bx0 + 1, bx1 - 1, 2):
        c[by0 + 2:by0 + 5, x] = I('w8') if x % 4 else I('w7')
    c[67, bx0:bx1] = I('w6'); c[68, bx0:bx1] = I('w8')       # counter top and its lit edge
    c[69:73, bx0:bx1] = I('w3'); c[73, bx0:bx1] = I('d3'); c[74:by1, bx0:bx1] = I('d2')
    # noren
    c[DOOR_Y0:DOOR_Y0 + 5, OPEN_X0:OPEN_X1] = I('r3'); c[DOOR_Y0 + 5, OPEN_X0:OPEN_X1] = I('r2')
    for x in (OPEN_X0 + 7, OPEN_X0 + 15):                    # the splits
        c[DOOR_Y0 + 1:DOOR_Y0 + 6, x] = I('w5')
    for x in (OPEN_X0 + 2, OPEN_X0 + 10, OPEN_X0 + 18):
        c[DOOR_Y0 + 2:DOOR_Y0 + 4, x:x + 3] = I('w8')
    # light on the sill and pooled on the step
    c[GROUND + 1:GROUND + 3, OPEN_X0 - 1:OPEN_X1 + 1] = I('w4')
    c[GROUND, OPEN_X0 - 3:OPEN_X1 + 2] = I('w6')

def draw_open_door(c):
    """The door, swung back against the frame and seen nearly edge on: three
    frosted panes glowing from the room, a kickboard, a brass pull."""
    c[DOOR_Y0:GROUND, OPEN_X1:DOOR_X1] = I('d2')
    c[DOOR_Y0:GROUND, OPEN_X1] = I('w5')                     # leading edge, lit
    c[DOOR_Y0:GROUND, OPEN_X1 + 1] = I('d3')                 # stile
    c[DOOR_Y0:GROUND, DOOR_X1 - 1] = I('d1')                 # far stile, in shadow
    for y in (DOOR_Y0 + 2, DOOR_Y0 + 10, DOOR_Y0 + 18):
        c[y:y + 7, OPEN_X1 + 2:DOOR_X1 - 1] = I('w4')
        c[y:y + 2, OPEN_X1 + 2] = I('w5')                    # brighter by the opening
        c[y + 5:y + 7, DOOR_X1 - 2] = I('w3')                # dimmer in the far corner
    c[DOOR_Y0 + 27:GROUND - 2, OPEN_X1 + 2:DOOR_X1 - 1] = I('d3')
    c[DOOR_Y0 + 28:GROUND - 2, OPEN_X1 + 3] = I('d2')
    c[DOOR_Y0 + 17:DOOR_Y0 + 20, OPEN_X1 + 1] = I('w6')

# The cook: the frog from the site's logo, in vanilla rubber slops and an
# indigo bandana tied at his right. Y b: bandana; w P v: eyes; H L M d: greens.
COOK_KEY = {'Y': 'rain', 'b': 'ind3', 'B': 'bun', 'H': 'eye', 'L': 'fg2', 'M': 'lf', 'd': 'fg1',
            'w': 'bun', 'v': 'vi', 'P': 'ind1', 'a': 'bun2', 's': 'w5', 'U': 'bun',
            '6': 'w6', 'r': 'r4', 'R': 'r3', 'q': 'r2'}
COOK_WORKING = [                                             # eyes wide: violet glint over the pupil
    '..YYbbb....',
    '.YBbbBbb...',
    'bbbbbbbbbY.',
    'LwvLLLwvMbY',
    'LwPLLLwPMY.',
    'LHLLLLLMM..',
    'LdLLLLLdM..',
    '.MdddddM...',
    '..MMMMM....',
    '.aaaaaas...',
    'aaaUUaaas..',
]
COOK_ON_BREAK = [                                            # sleepy: the pupil tucked under the band
    '....YYbbb....',
    '...YBbbBbb...',
    '..bbbbbbbbbY.',
    '..LwPLLLwPMbY',
    '..LwvLLLwvMY.',
    '..LHLLLLLMM..',
    '..LdLLLLLdM..',
    '...MdddddM...',
    '....MMMMM....',
    '..LaaLLLaaM..',
    '..LaaaaaaMM..',
    '..LLaaaaaMM..',
    '...aaaaaaM...',
    '.UUaaaaaaas..',                                         # legs turned to our left
    '.UaaaaaaasS..',
    '.aasaas......',
    '.UUaUUa......',
    'UUUaUUa......',
]
RAMEN_BOWL = ['.6666.', 'rrrrrr', '.RRRR.', '..qq..']

def draw_cook(c, x0=100, y0=56):
    outline(c, x0, y0, COOK_WORKING)
    put(c, x0, y0, COOK_WORKING, COOK_KEY)
    c[65, 109:111] = I('n6'); c[66, 110:113] = I('n5'); c[67, 110:113] = I('n4')   # his noodle strainer
    for x, y in ((112, 63), (111, 61), (112, 59)):           # steaming
        c[y, x] = I('st2')
    c[62, 112] = I('st1')

def draw_cook_on_break(c, x0=68, floor=GROUND):
    """Outside, on an upturned crate under the lantern, with a bowl of his own."""
    y0, cx0, cx1, cy = floor - len(COOK_ON_BREAK), x0 + 2, x0 + 15, floor - 4
    c[cy, cx0:cx1] = I('w4'); c[cy + 1, cx0:cx1] = I('w3')   # the crate's slats
    c[cy + 2, cx0:cx1] = I('d1'); c[cy + 3, cx0:cx1] = I('w3')
    c[cy + 1:floor, cx1 - 1] = I('w1')
    c[floor, x0:cx1] = I('ink')                              # shadow
    outline(c, x0, y0, COOK_ON_BREAK, col='ink', floor=floor)
    put(c, x0, y0, COOK_ON_BREAK, dict(COOK_KEY, S='w5'))
    # the bowl, held out to the side so it never sits over his lap
    outline(c, x0 - 1, y0 + 9, RAMEN_BOWL, col='ink')
    put(c, x0 - 1, y0 + 9, RAMEN_BOWL, COOK_KEY)
    c[y0 + 12, x0 + 3:x0 + 6] = I('fg2'); c[y0 + 11, x0 + 5] = I('fg2')   # the hand under it
    for x, y in ((0, 8), (-1, 7), (-2, 6)):                  # chopsticks
        c[y0 + y, x0 + x] = I('w6')
    for x, y in ((0, 6), (-1, 4), (0, 2)):                   # steam
        c[y0 + y, x0 + x] = I('st1')

# The tanuki who rides the scooter, in a happi coat, with an order to deliver.
TANUKI = [
    '.kk.....kk.',
    '.kpk...kpk.',
    '.ttttttttt.',
    'hhhhhhhhhhh',
    'ttttttttttt',
    'tkkkkckkkkt',
    'kkekkckkekk',
    'tkkcnnnckkt',
    '.tcccnccct.',
    '..ccccccc..',
    '.AALtttLAD.',                                           # gold lapels, apart from the pale chin
    'AAAALtLAADD',
    'AAAAALAAADD',
    'ttAAALAAAtt',
    'ttSSSSSSStt',
    '.ALALALALD.',
    '..kkk.kkk..',
    '..ttt.ttt..',
    '..tkt.tkt..',
]
TANUKI_KEY = {'k': 'tn1', 'p': 'w4', 't': 'tn2', 'h': 'bun', 'c': 'bun2', 'e': 'w8', 'n': 'ink',
              'A': 'ind3', 'D': 'ind2', 'S': 'r3', 'L': 'w6'}

def draw_tanuki(c, x0=91, y0=GROUND - len(TANUKI)):
    outline(c, x0, y0, TANUKI, floor=GROUND)
    put(c, x0, y0, TANUKI, TANUKI_KEY)
    headband_tails(c, x0, y0)
    bx, by = x0 + 12, GROUND - 6                             # the order, in a paper bag
    c[by, bx] = I('r4'); c[by, bx + 2] = I('r4')
    c[by + 1:by + 5, bx:bx + 4] = I('bun2'); c[by + 1, bx:bx + 4] = I('bun')
    c[by + 1:by + 5, bx + 3] = I('w5'); c[by + 3, bx + 1] = I('r3')

def paint(lantern='bright', neon='on', eyes='open', vend='on', critter='open', door='open', sign='en'):
    shut = door == 'shut'
    if shut:
        neon = 'off'                       # the shop's closed: the bowl sign is dark
    def LA(x, y, radius=58.0):             # the door's light, gone when it's shut
        return 0.0 if shut else light_at(x, y, radius)
    rng = random.Random(7)
    c = np.full((H, W), I('n2'))

    # brick wall, lit from the door
    brick = ['n2', 'n3', 'w1', 'w2', 'w3', 'w4']
    mortar = ['n1', 'n2', 'n3', 'w1', 'w2', 'w3']
    tint = {}
    for y in range(GROUND):
        for x in range(W):
            row = y // 4
            off = 4 if row % 2 else 0
            key = (row, (x + off) // 8)
            if key not in tint:
                tint[key] = rng.choice([0, 0, 0, 0, 0, -1])
            is_mortar = y % 4 == 3 or (x + off) % 8 == 7
            lvl = LA(x, y) * min(1.0, 0.35 + y / 40)
            b = band(lvl, x, y, 6)
            if is_mortar:
                c[y, x] = I(mortar[b])
            else:
                if y % 4 == 0 and b >= 2:
                    b = min(5, b + 1)
                c[y, x] = I(brick[max(0, b + tint[key])])
    c[0:2, :] = I('n1')
    for x in range(W):
        if c[2, x] != I('n1') and (x % 2 == 0):
            c[2, x] = I('n1')

    # wet asphalt with the wedge of door light
    asph = ['n1', 'n2', 'n3', 'w1', 'w3', 'w5']
    for y in range(GROUND, H):
        t = (y - GROUND) / (H - GROUND)
        left, right = OPEN_X0 - 2 - t * 26, OPEN_X1 + 2 + t * 12
        for x in range(W):
            wedge = 0.0
            if not shut and left <= x <= right:
                wedge = min(1.0, min(x - left, right - x) / 4) * (1.0 - t * 0.35)
            lvl = max(wedge * 0.95, LA(x, y, 52) * 0.6)
            c[y, x] = I(asph[band(lvl, x, y, 6)])
    c[GROUND, :] = I('n1')

    # door frame and threshold
    c[DOOR_Y0 - 3:GROUND, DOOR_X0 - 2:DOOR_X1 + 2] = I('n4')
    c[DOOR_Y0 - 3, DOOR_X0 - 2:DOOR_X1 + 2] = I('n5')
    c[DOOR_Y0 - 1:GROUND, DOOR_X0 - 1] = I('n5' if shut else 'w4')
    c[GROUND:GROUND + 2, DOOR_X0 - 3:DOOR_X1 + 3] = I('n3' if shut else 'w1')
    if shut:
        c[GROUND, DOOR_X0 - 3:DOOR_X1 + 3] = I('n4')
    # the open doorway is drawn last, over every glow: see the end of paint()

    if shut:
        # the door, shut: one leaf across the whole opening, two panels
        c[DOOR_Y0 - 3:GROUND, DOOR_X0 - 2:DOOR_X1 + 2] = I('n4')
        c[DOOR_Y0 - 3, DOOR_X0 - 2:DOOR_X1 + 2] = I('n5')
        c[DOOR_Y0:GROUND, DOOR_X0:DOOR_X1] = I('d2')
        c[DOOR_Y0:GROUND, DOOR_X0:DOOR_X1:7] = I('d1')
        for py0, py1 in ((DOOR_Y0 + 4, DOOR_Y0 + 18), (DOOR_Y0 + 22, GROUND - 4)):
            c[py0:py1, DOOR_X0 + 3:DOOR_X1 - 3] = I('d1')
            c[py0:py1, DOOR_X0 + 3] = I('d3')
            c[py0, DOOR_X0 + 3:DOOR_X1 - 3] = I('d3')
        c[DOOR_Y0:GROUND, DOOR_X0] = I('d3')                      # the leaf's lit edge
        c[DOOR_Y0 + 4:DOOR_Y0 + 6, DOOR_X1 - 1] = I('n5')         # hinges
        c[GROUND - 7:GROUND - 5, DOOR_X1 - 1] = I('n5')
        c[DOOR_Y0 + 19:DOOR_Y0 + 21, DOOR_X0 + 2] = I('w5')       # brass knob
        c[DOOR_Y0 + 19, DOOR_X0 + 2] = I('w6')
        c[DOOR_Y0 - 1, DOOR_X0:DOOR_X1] = I('d1')                 # no light under the lintel
        # the sign, hung from a nail by two cords
        draw_sign(c, (DOOR_X0 + DOOR_X1) // 2, DOOR_Y0 + 3, sign)

    # lantern
    lx, ly = LANTERN
    rx, ry = 6, 8
    if lantern == 'bright':
        glow(c, lx, ly, 20, RED_LIFT, 0.85)
    else:
        glow(c, lx, ly, 15, RED_LIFT, 0.6)
    bx = lx - 7
    wall = c.copy()                                              # for the bracket's shadow, below
    c[35:42, bx:bx + 2] = I('n4'); c[35:42, bx] = I('n5')        # wall plate
    c[34, bx:bx + 2] = I('n5'); c[42, bx:bx + 2] = I('n4')       # flared ends, where it's fixed
    c[34, bx - 1] = I('n4'); c[42, bx - 1] = I('n3')
    c[36, bx + 1] = I('n6'); c[40, bx + 1] = I('n6')             # bolts
    c[37, bx + 2:lx + 2] = I('n5'); c[36, bx + 2:lx + 2] = I('n6')   # arm
    c[36, lx + 2] = I('n5')                                      # its tip
    for k in range(4):                                           # scroll brace
        c[41 - k, bx + 2 + k] = I('n5')
    c[38, bx + 6] = I('n5'); c[39, bx + 6] = I('n4')
    # its shadow on the brick, one step darker, one pixel down and to the left:
    # what ties the iron to the wall instead of floating in front of it
    iron = c[33:44, bx - 2:lx + 3] != wall[33:44, bx - 2:lx + 3]
    cast = np.zeros_like(iron); cast[1:, :-1] = iron[:-1, 1:]
    for j, i in zip(*np.where(cast & ~iron)):
        c[33 + j, bx - 2 + i] = SHADE[wall[33 + j, bx - 2 + i]]
    for y in range(38, ly - ry - 1):                             # a short chain
        c[y, lx] = I('n6') if y % 2 == 0 else I('n4')
    c[ly - ry - 1, lx - 1:lx + 2] = I('n5')                      # the ring it hangs from
    body = ['r3', 'r4', 'r5'] if lantern == 'bright' else ['r2', 'r3', 'r4']
    core = 'w6' if lantern == 'bright' else 'r5'
    for y in range(ly - ry, ly + ry + 1):
        for x in range(lx - rx - 1, lx + rx + 2):
            nx, ny = (x - lx) / (rx + 0.5), (y - ly) / (ry + 0.5)
            if nx * nx + ny * ny <= 1:
                s = nx * 0.5 + 0.5
                k = 0 if s < 0.25 else (1 if s < 0.7 else 2)
                if (y - ly) % 3 == 0:
                    k = max(0, k - 1)
                name = body[k]
                if abs(nx) < 0.3 and abs(ny) < 0.45:
                    name = core
                c[y, x] = I(name)
    c[ly - ry - 1, lx - 3:lx + 4] = I('ink')
    c[ly + ry + 1, lx - 3:lx + 4] = I('ink')
    c[ly + ry + 2, lx - 2:lx + 3] = I('ink')
    c[ly + ry + 3, lx] = I('r4')            # tassel
    c[ly + ry + 4, lx] = I('r3')
    c[ly - 2:ly + 3, lx] = I('r1')
    c[ly - 1, lx - 2:lx + 3] = I('r1')
    c[ly + 1, lx - 1:lx + 2] = I('r1')

    # sagging wires
    for x in range(W):
        c[int(8 + 5 * math.sin(math.pi * x / W)), x] = I('ink')
        c[int(14 + 4 * math.sin(math.pi * (x + 30) / (W + 60))), x] = I('ink')

    # neon bowl sign on a mounted box
    sx, sy = SIGN
    if neon == 'on':
        glow(c, sx, sy, 22, PINK_LIFT, 0.75)
    c[sy - 8:sy + 8, sx - 12:sx + 12] = I('n1')
    c[sy - 8, sx - 12:sx + 12] = I('n4')
    c[sy + 7, sx - 12:sx + 12] = I('n4')
    c[sy + 8:DOOR_Y0 - 3, sx - 9] = I('ink')
    c[sy + 8:DOOR_Y0 - 3, sx + 8] = I('ink')
    stroke, edge = ('p4', 'p3') if neon == 'on' else ('p1', 'p1')
    put(c, sx - 7, sy - 2, [
        '##############',
        '#............#',
        '.#..........#.',
        '..##......##..',
        '....######....',
        '......##......',
    ], {'#': stroke})
    for x, y in ((sx - 4, sy - 4), (sx - 3, sy - 6), (sx, sy - 4), (sx + 1, sy - 6), (sx + 4, sy - 4), (sx + 3, sy - 6)):
        c[y, x] = I(edge)
    for k in range(6):
        c[sy - 6 + k, sx + 6 + k // 2] = I('n5' if shut else 'cy2')
        c[sy - 6 + k, sx + 8 + k // 2] = I('n4' if shut else 'cy')

    # a noren-style banner: three indigo panels, one character each
    glyphs = [
        ['......#.#',
         '......#.#',
         '..#..#...',
         '..#..#...',
         '.#....#..',
         '.#....#..',
         '#......#.',
         '#......#.'],
        ['.......',
         '.#####.',
         '.......',
         '.......',
         '.......',
         '.......',
         '#######',
         '.......'],
        ['.#####.',
         '.......',
         '#######',
         '......#',
         '......#',
         '.....#.',
         '....#..',
         '..##...'],
    ]
    pw, gap, rod_y, bx0 = BANNER_PW, BANNER_GAP, BANNER_ROD_Y, BANNER_X0
    c[rod_y, bx0 - 2:bx0 + 3 * pw + 2 * gap + 2] = I('d3')     # rod
    c[rod_y - 1, bx0 - 2] = I('n5'); c[rod_y - 1, bx0 + 3 * pw + 2 * gap + 1] = I('n5')   # wall hooks
    for k, (g, length) in enumerate(zip(glyphs, BANNER_LENGTHS)):
        x0 = bx0 + k * (pw + gap)
        y0, y1 = rod_y + 1, rod_y + 1 + length
        c[y0:y1, x0:x0 + pw] = I('ind2')
        c[y0:y1, x0] = I('ind3')                                  # lit fold
        c[y0:y1, x0 + pw - 1] = I('ind1')                         # shaded fold
        c[y0, x0:x0 + pw] = I('ind1')                             # sleeve over the rod
        c[y1 - 1, x0 + 1:x0 + pw - 1] = I('p1')                   # neon on the hem
        gw = len(g[0])
        put(c, x0 + (pw - gw) // 2 + (1 if gw % 2 == 0 else 0), y0 + 3, g, {'#': 'bun2'})
    # the ties for the neon box now hang from the rod's wall hooks; the box is wall-mounted

    # drainpipe
    c[0:GROUND, 30:33] = I('n3')
    c[0:GROUND, 30] = I('n5')
    for y in range(10, GROUND, 14):
        c[y:y + 2, 29:34] = I('n1')
    for wy in (int(8 + 5 * math.sin(math.pi * 31 / W)), int(14 + 4 * math.sin(math.pi * 61 / (W + 60)))):
        c[wy - 1:wy + 2, 29:34] = I('n5')                     # a clamp round the pipe
        c[wy - 1, 29:34] = I('n6')
        c[wy, 31] = I('st2')                                  # its rivet, catching the light
        c[wy + 1, 29] = I('n4'); c[wy + 1, 33] = I('n4')

    # vending machine: the alley's other light, cold where the door is warm
    vx0, vy0, vx1 = VEND
    glow(c, (vx0 + vx1) // 2, 64, 24, COOL_LIFT, 0.5)
    c[vy0:GROUND, vx0:vx1] = I('n5')
    c[vy0:GROUND, vx0] = I('n6'); c[vy0:GROUND, vx1 - 1] = I('n3')
    c[vy0, vx0:vx1] = I('n6')
    hx0, hx1, hy0, hy1 = vx0 + 2, vx1 - 1, vy0 + 2, vy0 + 10   # header, 19 x 8
    c[hy0:hy1, hx0:hx1] = I('cy0') if vend == 'on' else I('n5')
    c[hy0, hx0:hx1] = I('cy') if vend == 'on' else I('cy0')
    mid = (hx0 + hx1) // 2
    put(c, mid - 3, hy0 + 2, [
        '..#.#..',
        '#.....#',
        '..###..',
        '.#####.',
        '.#####.',
    ], {'#': 'bun' if vend == 'on' else 'cy0'})

    c[vy0 + 11:vy0 + 27, vx0 + 2:vx1 - 2] = I('bun2')           # display window, dimmer
    cans = ['r4', 'cy', 'w6', 'fg2', 'p3', 'w5', 'r3', 'cy']
    for row in range(3):
        y = vy0 + 12 + row * 5
        for k in range(5):
            x = vx0 + 4 + k * 3
            col = cans[(row * 3 + k) % len(cans)]
            c[y:y + 3, x:x + 2] = I(col)
            c[y, x:x + 2] = I('bun') if col != 'w6' else I('w7')
            c[y + 3, x:x + 2] = I('n5')
            c[y + 4, x] = I('r4') if (row + k) % 3 == 0 else I('cy')   # buttons
    # an IC card reader, glowing faintly
    c[vy0 + 28:vy0 + 32, vx0 + 3:vx0 + 8] = I('n3')
    c[vy0 + 29:vy0 + 31, vx0 + 4:vx0 + 7] = I('cy0')
    c[vy0 + 29, vx0 + 5] = I('cy')
    # the coin return, where something lives: only its eyes show
    c[vy0 + 28:vy0 + 32, vx1 - 10:vx1 - 3] = I('n3')
    c[vy0 + 29:vy0 + 32, vx1 - 9:vx1 - 4] = I('ink')
    if critter == 'open':
        c[vy0 + 30, vx1 - 8] = I('w8'); c[vy0 + 30, vx1 - 6] = I('w8')
    c[vy0 + 33:vy0 + 37, vx0 + 3:vx1 - 3] = I('ink')           # pick-up flap
    c[vy0 + 33, vx0 + 3:vx1 - 3] = I('n3')

    # the "missing" poster: a black cat with green eyes
    px0, py0 = 38, 27
    c[py0:py0 + 15, px0:px0 + 11] = I('bun2')
    c[py0:py0 + 3, px0:px0 + 11] = I('r3')
    c[py0 + 1, px0 + 2:px0 + 9:2] = I('bun')
    put(c, px0 + 2, py0 + 4, [
        '#...#..',
        '##.##..',
        '#####..',
        '#e#e#..',
        '#####..',
        '.###...',
    ], {'#': 'ink', 'e': 'eye'})
    c[py0 + 11, px0 + 2:px0 + 9] = I('n5')
    c[py0 + 13, px0 + 2:px0 + 7] = I('n5')
    c[py0, px0 + 5] = I('n6')                                  # pin
    c[py0 + 14, px0 + 9:px0 + 11] = I('n3')                    # torn corner
    # an old tear-off flyer, faded, its corner gone and most tabs taken
    fx0, fy0 = 51, 29
    c[fy0:fy0 + 8, fx0:fx0 + 9] = I('st1')
    for i, n in enumerate((4, 3, 2, 1)):                    # torn-away top-right corner
        c[fy0 + i, fx0 + 9 - n:fx0 + 9] = I('n2') if (fy0 + i) % 4 != 3 else I('n1')
    c[fy0 + 2, fx0 + 1:fx0 + 5] = I('n5')                   # faded lines of text
    c[fy0 + 4, fx0 + 1:fx0 + 7] = I('n5')
    c[fy0 + 6, fx0 + 1:fx0 + 6] = I('n5')
    for k, kept in enumerate((1, 0, 0, 1, 0)):              # tabs, two left
        x = fx0 + k * 2
        if kept:
            c[fy0 + 8:fy0 + 13, x] = I('st1')
            c[fy0 + 9:fy0 + 12, x] = I('n5') if k == 0 else I('st1')
        else:
            c[fy0 + 8, x] = I('st1')                        # the stub where one was torn off
    c[fy0, fx0 + 1] = I('n6')                               # staple
    # delivery scooter, facing the shop, ramen box on the rack
    def wheel(cx, cy):
        for y in range(cy - 4, cy + 5):
            for x in range(cx - 4, cx + 5):
                d = math.hypot(x - cx, y - cy)
                if d <= 4.3:
                    c[y, x] = I('ink') if d > 2.4 else (I('n5') if d < 1.2 else I('n3'))
    wheel(41, 82)
    wheel(58, 82)
    c[77, 37:45] = I('r3'); c[76, 38:44] = I('r4')              # front fender
    c[76:78, 54:62] = I('r3'); c[75, 55:61] = I('r4')           # rear fender
    for y in range(66, 82):                                    # raked chrome fork
        fx_ = 43 - (y - 66) // 8
        c[y, fx_] = I('n6'); c[y, fx_ + 1] = I('n4')
    c[65:67, 43:45] = I('n6')                                  # stem joint
    for y in range(68, 79):                                    # leg shield, curving back
        x0 = 45 + (y - 68) // 4
        c[y, x0:x0 + 3] = I('r3'); c[y, x0] = I('r4')
    c[78:80, 46:54] = I('n4')                                  # floorboard
    c[76:80, 50:55] = I('n3')                                  # engine
    c[72:76, 50:60] = I('r3'); c[72, 50:60] = I('r4')          # body
    c[71, 51:59] = I('d1'); c[70, 52:58] = I('d1')             # seat
    c[65, 42:48] = I('n5'); c[65, 47] = I('ink'); c[64, 42] = I('ink')   # handlebar
    put(c, 39, 66, [                                           # headlamp: a round lamp seen
        '.yhr',                                                # from the side reads as a half-moon,
        'yHhr',                                                # curved to the front, flat at its rim
        'yHhr',
        '.yhr',
    ], {'y': 'w6', 'h': 'w7', 'H': 'w8', 'r': 'n4'})
    c[69, 53:63] = I('n6')                                     # rack and its stay, the fork's silver
    c[70:72, 59] = I('n6'); c[70:72, 60] = I('n4')
    c[61:69, 53:63] = I('w3')                                  # okamochi box
    c[61, 53:63] = I('w4'); c[68, 53:63] = I('w2')
    c[61:69, 53] = I('w4'); c[61:69, 62] = I('w2')
    c[63, 54:62] = I('w2')
    # the box's emblem: a tanuki's leaf, the one it puts on its head to change
    # shape. The rider in the headband peeking out of the door is no person.
    c[63, 54:62] = I('w3')
    put(c, 54, 62, [
        '.....hh',
        '..hhhrm',
        '.hhhrmm',
        '.hhrmmd',
        '.hrmmd.',
        's.ddd..',
    ], {'h': 'fg2', 'r': 'eye', 'm': 'lf', 'd': 'fg1', 's': 'fg1'})
    glow(c, 36, 69, 8, WARM_LIFT, 0.35)                        # headlamp spill

    # a ribbed metal bin, lid on, the cat on top
    bx0_, bx1_, by0_ = 126, 140, 70
    c[GROUND - 1:GROUND + 1, bx0_ - 1:bx1_ + 2] = I('n1')       # its shadow on the ground
    c[by0_:GROUND, bx0_:bx1_] = I('g1')
    c[by0_:GROUND, bx0_ + 1:bx0_ + 4] = I('g2')                # rounded: lit band on the door side
    c[by0_:GROUND, bx0_] = I('n5' if shut else 'w3')           # warm edge from the door
    c[by0_:GROUND, bx1_ - 1] = I('n1')                         # far edge in shadow
    c[by0_:GROUND, bx1_ - 2] = I('n2')
    for y in (by0_ + 4, by0_ + 9, by0_ + 13):                   # ribs: highlight over shadow
        c[y, bx0_ + 1:bx1_ - 1] = I('n6')
        c[y, bx0_] = I('n6' if shut else 'w4')
        c[y + 1, bx0_ + 1:bx1_ - 1] = I('n2')
    c[by0_ + 6:by0_ + 8, bx1_ - 5] = I('n2'); c[by0_ + 6, bx1_ - 6] = I('g2')   # a dent
    c[by0_ - 1, bx0_ - 1:bx1_ + 1] = I('n6')                   # lid rim
    c[by0_ - 1, bx0_ - 1] = I('n6' if shut else 'w4')
    c[by0_, bx0_ - 1:bx1_ + 1] = I('n4')
    c[by0_ - 2, bx0_ + 1:bx1_ - 1] = I('g2')                   # lid dome
    # an empty cup of instant noodles on its side, a few noodles spilt
    put(c, 143, 82, [
        '..bbbbb',
        'kbrrrrb',
        'kbbbbbb',
        '.bbbbb.',
    ], {'b': 'bun2', 'r': 'r3', 'k': 'd1'})
    c[82, 143] = I('w6'); c[81, 142] = I('w6')                 # the peeled lid
    put(c, 135, 82, [                                          # two strands, waving side by side
        '........',
        '.66..666',
        '6..66...',
        '..55.666',
        '55..66..',
    ], {'6': 'w6', '5': 'w5'})
    c[86, 141:145] = I('n1')                                   # its shadow

    put(c, 128, 55, SCENE_CAT, {'#': 'ink', 'e': 'eye' if eyes == 'open' else 'ink'})
    for j, row in enumerate(SCENE_CAT):              # rim light from the door
        first = next(i for i, ch in enumerate(row) if ch != '.')
        c[55 + j, 128 + first] = I('n5' if shut else 'w4')
    if shut:
        c[55, 130] = I('n6'); c[56, 130] = I('n5')
    else:
        c[55, 130] = I('w5'); c[56, 130] = I('w4')   # lit ear
        c[63, 129] = I('w3')                       # chest catching light

    # a high window of frosted glass, a lamp behind it and a rabbit's shadow
    wx = 133                                                   # left of the frame (was 123)
    glow(c, wx + 10, 25, 16, WARM_LIFT, 0.5)
    c[17:33, wx:wx + 20] = I('n2')                             # outer frame
    for y in range(18, 32):
        for x in range(wx + 1, wx + 19):
            if y in (18, 31) or x in (wx + 1, wx + 18) or x == wx + 10:
                c[y, x] = I('n3')
            else:
                d = math.hypot((x - wx - 8) / 8, (y - 23) / 8)
                c[y, x] = I(['w7', 'w6', 'w5', 'w4'][band(min(1, d * 0.8), x, y, 4)])
    rabbit = [
        '.#..#...',
        '.#..#...',
        '.#..#...',
        '.####...',
        '######..',
        '######..',
        '.####...',
        '..##....',
        '.####...',
        '######..',
        '#######.',
    ]
    for j, row in enumerate(rabbit):
        for i, ch in enumerate(row):
            x, y = wx + 2 + i, 20 + j
            if ch == '#' and y < 31 and x < wx + 9:   # a sliver of lit glass before the mullion
                c[y, x] = I('w3')
    c[16, wx - 1:wx + 21] = I('n5'); c[15, wx:wx + 20] = I('n4')   # stone lintel
    c[17:33, wx - 1] = I('n4'); c[17:33, wx + 20] = I('n4')         # jambs
    c[32, wx - 1:wx + 21] = I('n6'); c[33, wx - 1:wx + 21] = I('n4')   # sill
    c[34, wx:wx + 20] = I('n1')                                     # its shadow


    if not shut:
        draw_room(c)
        draw_open_door(c)
        draw_cook(c)
        draw_tanuki(c)

    # puddle: the scene above, reflected one step darker
    above = c.copy()
    if shut:
        # the cook reflects as a dim shape; his whites came back as orange specks
        draw_cook_on_break(c)
        above[:GROUND][(c != above)[:GROUND]] = I('n5')
    for y in range(GROUND + 4, H - 2):
        for x in range(58, 127):
            nx, ny = (x - 92) / 34, (y - 100) / 9
            r2 = nx * nx + ny * ny
            if r2 > 1:
                continue
            sy2 = GROUND - (y - GROUND) - 2
            shift = 1 if (y % 3 == 0 and (x // 3) % 2) else 0
            refl = REFLECT[above[sy2, min(W - 1, x + shift)]]
            if LUMA[refl] > 140:
                refl = REFLECT[refl]
            if LUMA[refl] > LUMA[c[y, x]]:
                c[y, x] = refl
            if r2 > 0.86 and ny < 0:
                c[y, x] = I('n4')
    # a goldfish out in the rain: its own bowl, two little legs, an umbrella
    bcx, bcy = 18, 102
    for y in range(bcy - 6, bcy + 6):
        for x in range(bcx - 7, bcx + 8):
            d = math.hypot((x - bcx) / 6.4, (y - bcy) / 5.5)
            if d > 1 or (y <= bcy - 4 and abs(x - bcx) <= 2):
                continue
            if d > 0.84:
                c[y, x] = I('n6')                               # the glass
            elif y >= bcy - 2:
                if y == bcy - 2:
                    c[y, x] = I('cy')                           # the water's surface
                else:
                    c[y, x] = I('ind1') if y >= bcy + 3 else I('ind2')   # water, deeper below
            else:
                c[y, x] = I('n2')                               # air inside the glass
    # the lip: a rolled glass rim seen a little from above, its far edge dim,
    # its near edge catching the light
    c[bcy - 5, bcx - 3] = I('st2'); c[bcy - 5, bcx + 3] = I('st2')
    c[bcy - 5, bcx - 2:bcx + 3] = I('n6')
    c[bcy - 4, bcx - 2:bcx + 3] = I('st2')
    c[bcy + 2, bcx + 5] = I('w4')                               # warm glint from the door, on the curve
    c[bcy - 1:bcy + 1, bcx - 5] = I('cy2'); c[bcy - 2, bcx - 4] = I('cy2')   # glint
    put(c, bcx - 4, bcy - 1, [                                 # the fish, facing left
        '.rrrr...',
        'rkVrrr.R',
        'rrrrrrRR',
        '.wwrr..R',
    ], {'r': 'r5', 'R': 'r4', 'k': 'ink', 'V': 'vi', 'w': 'w6'})
    c[bcy - 3:bcy - 1, bcx] = I('r5')                          # a fin, up through the surface
    c[bcy + 4, bcx - 3] = I('st1'); c[bcy + 4, bcx + 2] = I('w2')    # pebbles
    # bird legs, straight: feathered hips, toes forward and a spur behind
    legs = [
        '.ff...ff.',
        '..o....o.',
        '..o....o.',
        'ooos.ooos',
    ]
    put(c, bcx - 4, bcy + 6, legs, {'f': 'bun2', 'o': 'w5', 's': 'w4'})
    # a paper umbrella, upright: ferrule, ribs radiating from the tip,
    # panels shaded left to right, a hem that scallops up between the ribs
    ucx, utop = bcx, 89
    half, rows = 8, 5
    ends = [-8.0, -4.0, 0.0, 4.0, 8.0]
    shades = ['r5', 'r4', 'r3', 'r2']
    for j in range(1, rows + 1):
        for dx in range(-half, half + 1):
            if (dx / (half + 0.5)) ** 2 + ((rows - j) / rows) ** 2 > 1.0:
                continue
            ribx = [e * j / rows for e in ends]
            panel = sum(1 for rx in ribx[1:-1] if dx > rx)
            lo, hi = ribx[panel], ribx[panel + 1]
            t = (dx - lo) / (hi - lo) if hi > lo else 0
            if j == rows and 0.2 < t < 0.8:
                continue                        # the scallop
            n = shades[panel]
            if any(abs(dx - rx) < 0.5 for rx in ribx[1:-1]):
                n = 'r1' if panel >= 2 else 'r2'
            if j == rows or (j == rows - 1 and 0.3 < t < 0.7):
                n = 'r2' if panel < 2 else 'r1'  # the hem, in shadow
            c[utop + j, ucx + dx] = I(n)
    c[utop, ucx] = I('ink'); c[utop - 1, ucx] = I('ink')        # ferrule
    c[utop + rows + 1:bcy - 2, ucx] = I('d3')                    # shaft, down to the fin
    return c

def puddle_mask():
    m = np.zeros((H, W), bool)
    for y in range(GROUND + 4, H - 2):
        for x in range(58, 127):
            if ((x - 92) / 34) ** 2 + ((y - 100) / 9) ** 2 <= 0.8:
                m[y, x] = True
    return m

# steam drifting across the banner: a haze that lifts the cloth one step,
# so the characters stay whole instead of breaking into grey dots
HAZE = table({'ind1': 'ind2', 'ind2': 'ind3', 'bun2': 'bun'})   # the neon hem stays as it is

def steam_frames(base, n=16):
    frames = []
    over_banner = banner_mask()
    sources = [  # (x, y, rise, sway, puffs, lit_until)
        (OPEN_X0 + 3, DOOR_Y0 - 1, 36, 3.5, 7, 0.4),
    ]
    for f in range(n):
        c = np.full((H, W), T)
        for si, (x0, y0, rise, sway, puffs, lit) in enumerate(sources):
            for i in range(puffs):
                p = (i / puffs + f / n) % 1.0
                y = y0 - p * rise
                x = x0 + sway * math.sin(p * 6.3 + i * 1.7 + si) - p * rise * 0.15
                r = 1.3 + p * (3.2 if si == 0 else 0.8)
                density = (1.0 - p) ** 0.7 * 0.95
                for yy in range(int(y - r - 1), int(y + r + 2)):
                    for xx in range(int(x - r - 1), int(x + r + 2)):
                        dist = math.hypot(xx - x, (yy - y) * 1.2)
                        if 0 <= yy < H and 0 <= xx < W and dist <= r:
                            if BAYER[yy % 4, xx % 4] < density * (1.35 - dist / r):
                                if over_banner[yy, xx]:
                                    c[yy, xx] = HAZE[base[yy, xx]]
                                else:
                                    c[yy, xx] = I('st2' if p < lit else 'st1')
        frames.append(c)
    return frames

def ripple_frames(n=8):
    mask = puddle_mask()
    spots = [(78, 99, 0), (104, 103, 3), (92, 96, 6), (115, 101, 1), (70, 104, 5)]
    frames = []
    for f in range(n):
        c = np.full((H, W), T)
        for (x0, y0, start) in spots:
            age = (f - start) % n
            if age > 3:
                continue
            rad = age + 0.5
            for k in range(24):
                a = 2 * math.pi * k / 24
                x, y = int(round(x0 + rad * 2 * math.cos(a))), int(round(y0 + rad * 0.7 * math.sin(a)))
                if mask[y, x]:
                    c[y, x] = I('n6' if age < 2 else 'n5')
        frames.append(c)
    return frames

def rain_tile(count, length, color, seed, th=2 * H):
    rng = random.Random(seed)
    c = np.full((th, W), T)
    for _ in range(count):
        x0, y0 = rng.randrange(W), rng.randrange(th)
        for k in range(length):
            c[(y0 + k) % th, (x0 - k // 3) % W] = I(color)
    return c

# The homepage's cat sits on the catalogue's top edge with its tail hanging
# over it: the scene cat's body, its own tail lifted out, and a new one that
# leaves the haunch two pixels thick, then thins and curls in at the tip.
SCENE_CAT_TAIL = ((6, 9), (7, 10), (8, 10), (9, 10), (10, 11), (11, 10))   # (row, col)
LEDGE_TAIL = ((12, 10), (13, 10), (13, 11), (14, 10), (14, 11),
              (15, 11), (16, 11), (17, 11), (18, 11), (19, 10))
LEDGE_ROW = 13   # the row its paws sit on; the rest of the tail hangs below

def ledge_cat_sheet(moon):
    """Three 12x20 frames side by side: eyes open, shut, and glancing up-left.

    The dark theme's sheet catches moonlight (n5) on every edge that faces up,
    which sets the cat off from a dark page without outlining it."""
    body = np.full((20, 12), T)
    for j, row in enumerate(SCENE_CAT):
        for i, ch in enumerate(row):
            if ch != '.' and (j, i) not in SCENE_CAT_TAIL:
                body[j, i] = I('ink')
    for j, i in LEDGE_TAIL:
        body[j, i] = I('ink')
    if moon:
        top = [(j, i) for j in range(LEDGE_ROW + 1) for i in range(12)
               if body[j, i] == I('ink') and (j == 0 or body[j - 1, i] == T)]
        for j, i in top:
            body[j, i] = I('n5')
    frames = []
    for eyes in ((3, 6), (), (2, 5)):
        f = body.copy()
        for i in eyes:
            f[3, i] = I('eye')
        frames.append(f)
    return np.hstack(frames)

def tanuki_counter():
    """The tanuki leaning on a short lamplit counter, 21x15, for the homepage's
    "nothing matched" states. The counter starts just under its nose, so the
    ears, headband, eyes and nose show and the rest is hidden; two dark paws
    hang over the counter's top edge on either side of the muzzle."""
    c = np.full((15, 21), T)
    x0, y0 = 5, 1
    outline(c, x0, y0, COUNTER_TANUKI)
    put(c, x0, y0, COUNTER_TANUKI, TANUKI_KEY)
    headband_tails(c, x0, y0)
    top = 10
    c[top:] = T
    c[top] = I('d1'); c[top + 1] = I('w5'); c[top + 2] = I('w4'); c[top + 3] = I('w3'); c[top + 4] = I('d1')
    c[top:top + 4, 0] = I('d1'); c[top:top + 4, 20] = I('d1')
    for x in (5, 13):
        c[top:top + 3, x:x + 3] = I('d1')
        c[top:top + 2, x + 1] = I('tn1')
    return c

def save(c, name):
    rgba = np.zeros((c.shape[0], c.shape[1], 4), np.uint8)
    solid = c >= 0
    rgba[solid, :3] = RGB[c[solid]]
    rgba[solid, 3] = 255
    Image.fromarray(rgba, 'RGBA').save(f'{OUT}/{name}', optimize=True)

def diff(a, b):
    return np.where(a != b, b, T)

base = paint()
save(base, 'base.png')
save(diff(base, paint(lantern='dim')), 'lantern-dim.png')
save(diff(base, paint(neon='off')), 'neon-off.png')
save(diff(base, paint(eyes='closed')), 'cat-blink.png')
save(diff(base, paint(vend='dim')), 'vend-dim.png')
save(np.hstack(steam_frames(base)), 'steam.png')
save(diff(base, paint(critter='closed')), 'critter-blink.png')
save(np.hstack(ripple_frames()), 'ripples.png')
save(rain_tile(52, 2, 'n4', 1), 'rain-far.png')
save(rain_tile(18, 3, 'n6', 2), 'rain-near.png')
closed = paint(door='shut')
save(closed, 'closed-base.png')
save(diff(closed, paint(door='shut', lantern='dim')), 'closed-lantern-dim.png')
save(diff(closed, paint(door='shut', eyes='closed')), 'closed-cat-blink.png')
save(diff(closed, paint(door='shut', vend='dim')), 'closed-vend-dim.png')
save(diff(closed, paint(door='shut', critter='closed')), 'closed-critter-blink.png')
save(ledge_cat_sheet(moon=False), 'cat-ledge.png')
save(ledge_cat_sheet(moon=True), 'cat-ledge-moon.png')
save(tanuki_counter(), 'tanuki-counter.png')
save(draw_sign(np.full((13, 25), T), 12, 0, 'en'), 'closed-sign.png')
