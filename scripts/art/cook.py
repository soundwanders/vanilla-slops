"""The cook: the site's logo and every icon.

The ramen alley's line cook, a frog in vanilla rubber slops and an indigo
bandana, in two pixel drawings: a 32x32 for the logo and a 16x16 of its own
for browser tabs (the 32 shrunk to 16 turns to a blob). Every other size is
one of the two scaled UP by nearest neighbour, never down and never smoothed:
a 64px image shrunk to 32 CSS px on a 1.5x screen drops every fourth row of
pixels. The header's srcset hands each screen density its own file instead.
The committed files in src/client/public/brand/v1/ are what ship; this script
is how they were made, and it is never run by CI or the build.

Regenerate (Python 3, Pillow):

    python3 scripts/art/cook.py src/client/public

The output is deterministic, so an unchanged script rewrites identical bytes.
A changed drawing ships in a new folder (brand/v2/), never over v1: the images
are cached for a year as immutable. Root favicon.ico and apple-touch-icon.png
are copies, for clients that ask for them by convention.

  cook-32/40/48/64/96.png   the header: 1x, 1.25x, 1.5x, 2x, 3x
  cook-1024.png             the 32 at 32x, transparent, for print and social
  favicon.ico               the 16, the 32, and the 16 at 3x
  favicon-16/32.png         the 16 and the 32
  apple-touch-icon.png      180, the 32 at 4x on cream (iOS fills transparency with black)
  icon-192/512.png          the manifest's icons, the 32 at 4x and 10x on cream
"""
import os
import shutil
import sys

from PIL import Image

PALETTE = {
    'o': '#1b1424',                                                   # outline
    'H': '#c6ef7c', 'L': '#7ccc4e', 'M': '#3f8f3a', 'S': '#24542a',   # greens
    'W': '#fffaf0', 'w': '#d6cdc2',                                   # eye white
    'P': '#3a1d7a', 'Z': '#c69cff',                                   # violet pupil, glint
    'x': '#34488a', 'X': '#1a2244', 'Y': '#5a74c4',                   # indigo bandana
    'K': '#fffaf0', 'k': '#b9aea4',                                   # its dots
    'c': '#f8ecd0', 'v': '#e3cfa6', 'V': '#bfa27a', 'U': '#8f7656',   # vanilla rubber
    'g': '#fffdf6',                                                   # the rubber's gloss
    'b': '#c8782f', 'B': '#f6c56c',                                   # brass buttons
    'r': '#b0633e',                                                   # broth
    'm': '#3a0c18',                                                   # mouth
    'p': '#ffe1a0', 'q': '#d68a4a',                                   # plaster and its pad
}

COOK_32 = [
    "..........ooooooooooo...........",
    "........ooYYYYYxxxxxxoo.........",
    "......ooYYYYYYKYxxxxxxxoo.......",
    ".....oYYYYYYYYYYYxxxxxxXXo......",
    "....oxYYYYYYYYYYxxxKxxxXXXo...oo",
    "...oxxooooYYYYYxxxxxxooooXXo.oxo",
    "...oxoLLLLoXKxxxxxxxXLLLLoXooxo.",
    "..oxoLWWWWLoXxxxxxxXLWWWWLXxXo..",
    "...oLWWWWWwLoYYYYYoLWWWWWwLooxo.",
    "..ooLWWWWZPLoXXXXXoLWWWWZPLooXxo",
    ".oLMLWWWWPPLMLLLLLMLWWWWPPLMMooo",
    "oLHLMLWWWPPMLLLLLLLMLWWWPPMLMMo.",
    "oLHLMMLwwwMMLLLLLLLMMLwwwMMLMMo.",
    "LLLLLpMMMMLLLSLLLLSLLMMMMLLLMMMo",
    "LLLLpqLLLLLLLLLLLLLLLLLLLmLLMMMo",
    "oLLppLLLLLLLLLLLLLLLLLLLmMMMMMo.",
    ".oLLLLLmmmmmmmmmmmmmmmmmMMMMMo..",
    "..oMMMMMMMMMMMMMMMMMMMMMMMMMo...",
    "...ooMMMMMMMMMMMMMMMMMMMMMoo....",
    "....oooooooooooooooooooooooo....",
    "...oLLLvvoSSSSSSSSSSSSovvMMMo...",
    "..oLLLLvvoMMLLLLLLLLMMovvMMMMo..",
    "..oLLLLcvoLLLLLLLLLLLLovvMMMMo..",
    "..oLLLLcvoLLLLLLLLLLLLovvMMMMo..",
    "..oLLLobBvVVVVVVVVVVVVvBboMMMo..",
    "..oLLLocggcccccggcccccvcUoMMMo..",
    "..oMLLocggcrccccccccccvcUoMMMo..",
    "..oMLLocggccrVVVVVVvccvcUoMMMo..",
    ".oMMLLocggcvcvvvvvVcvcvcUoMMMMo.",
    ".oMMMoocggcvcvvvvvVcrcvcUooMMMo.",
    ".oMMoBccggccvvvvvvVvccvcUvBoMMo.",
    "..ooocccgcccccccccccccvcUvvooo..",
]

COOK_16 = [
    ".....oooooo.....",
    "...ooYYxxxxoo...",
    "..oYYxxxxxxXo.o.",
    "..oooXXXXXXooxo.",
    ".oWWWoXXXXoWWWoo",
    "oLWZPoLLLLoWZPMo",
    "oHWPPLLLLLLWPPMo",
    "oLLooLLLLLLooLMo",
    "oLLLLLLLLLLLLmMo",
    "oLLmmmmmmmmmmLMo",
    "oMLLLLLLLLLLLLMo",
    ".oMMMMMMMMMMMMo.",
    ".oLvBccccccBVLo.",
    ".oLvcccccccvVLo.",
    ".oMvccvvvvcvVMo.",
    ".oovcccccccvVoo.",
]

for _grid, _n in ((COOK_32, 32), (COOK_16, 16)):
    assert len(_grid) == _n and all(len(row) == _n for row in _grid), f'the {_n} is not {_n}x{_n}'
    assert all(ch == '.' or ch in PALETTE for row in _grid for ch in row), f'the {_n} uses a colour not in PALETTE'

CREAM = (243, 239, 231, 255)   # --color-background, light


def render(grid):
    img = Image.new('RGBA', (len(grid[0]), len(grid)), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != '.':
                c = PALETTE[ch]
                px[x, y] = (int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), 255)
    return img


def up(img, size):
    return img.resize((size, size), Image.NEAREST)


def tile(art, size, scale):
    # The drawing is a bust cut flat at its bottom edge, so it stands on the
    # tile's bottom edge: centred, that cut floated mid-tile and read as a slip.
    t = Image.new('RGBA', (size, size), CREAM)
    side = art.width * scale
    t.alpha_composite(up(art, side), ((size - side) // 2, size - side))
    return t


def main(public):
    out = os.path.join(public, 'brand', 'v1')
    os.makedirs(out, exist_ok=True)
    r32, r16 = render(COOK_32), render(COOK_16)
    save = lambda img, name: img.save(os.path.join(out, name), optimize=True)
    for px in (32, 40, 48, 64, 96, 1024):
        save(up(r32, px), f'cook-{px}.png')
    save(r16, 'favicon-16.png')
    save(r32, 'favicon-32.png')
    save(tile(r32, 180, 4), 'apple-touch-icon.png')
    save(tile(r32, 192, 4), 'icon-192.png')
    save(tile(r32, 512, 10), 'icon-512.png')
    # Pillow takes each appended image at its own size, so the 16 drawing is
    # the 16 and the 32 is the 32; the base image is the 48.
    up(r16, 48).save(os.path.join(out, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)],
                     append_images=[r16, r32])
    for name in ('favicon.ico', 'apple-touch-icon.png'):
        shutil.copyfile(os.path.join(out, name), os.path.join(public, name))


if __name__ == '__main__':
    main(sys.argv[1])
