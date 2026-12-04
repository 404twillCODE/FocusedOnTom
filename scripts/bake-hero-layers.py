"""Regenerates the hero depth layers from the AI-generated sources in
scripts/hero-source/. Needs Pillow and numpy: python3 scripts/bake-hero-layers.py"""
from PIL import Image, ImageFilter
import numpy as np
import os

repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
src = repo + 'scripts/hero-source/'
out = repo + 'new-site/assets/hero/'
W, H = 1536, 1024


def load(name, mode='RGB'):
    return Image.open(src + name + '.webp').convert(mode)


a = np.asarray(load('main')).astype(float)

# 1. Paint out the pine that is part of the main scene, mirroring the land just
#    to its right so the shoreline and ridges carry straight on.
JOIN = 292
plate = a.copy()
mirrored = a[:, JOIN:2 * JOIN][:, ::-1]
shade = np.linspace(.62, 1, JOIN)[None, :, None]  # keeps the corner vignette
plate[:, :JOIN] = mirrored * shade


# 2. Ridge lines, traced by hand from the main scene (x,y in its pixels).
def traced(points):
    xs, ys = zip(*(map(float, p.split(',')) for p in points.split()))
    return np.interp(np.arange(W), xs, ys)


far = traced('292,521.0 307,520.0 333,523.3 357,526.7 367,524.3 390,523.3 410,526.0 433,532.0 443,532.0 457,534.7 483,533.3 512,532.0 537,526.0 549,527.3 562,531.3 587,524.3 615,528.7 639,523.7 655,527.3 678,532.3 692,529.7 705,530.7 732,524.3 762,524.7 779,522.3 809,519.0 819,518.3 845,510.0 862,507.0 875,508.7 895,517.3 905,523.3 932,531.3 952,533.3 979,530.7 1002,531.3 1024,531.3 1044,535.3 1064,536.7 1094,535.0 1117,537.3 1144,539.3 1164,538.7 1184,536.0 1214,533.7 1231,534.3 1257,540.7 1271,542.3 1301,544.0 1334,545.7 1357,545.3 1371,543.3 1391,539.3 1407,540.7 1431,544.3 1457,541.7 1481,540.0 1504,541.3 1536,537.7')
# left of the join the plate is a mirror image, so the skyline is too
far[:JOIN] = far[JOIN:2 * JOIN][::-1]
near = np.maximum(traced('0,578 50,572 125,564 165,565 210,560 250,550 290,542 325,548 360,558 400,564 450,562 500,565 550,575 600,574 650,578 700,575 768,571 818,565 878,559 928,561 978,555 1028,565 1068,572 1118,578 1168,575 1218,569 1268,564 1318,558 1358,549 1393,540 1428,546 1468,554 1503,556 1536,558'), far + 4)

# Snap the skyline onto the real edge. Pick the strongest unbroken line near the
# hand trace (it may climb or drop only a few pixels per column), so none of the
# main scene's own sky comes along with the mountains.
colour = np.asarray(Image.fromarray(np.clip(plate, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype(float)
REACH, CLIMB = 4, 2
rows = (far[:, None] + np.arange(-REACH, REACH + 1)[None, :]).astype(int)
columns = np.arange(W)[:, None]
# sky above is redder (brighter) than mountain below
strength = np.clip(colour[rows - 2, columns, 0] - colour[rows + 2, columns, 0], 0, 60)
strength -= np.abs(np.arange(-REACH, REACH + 1)) * .25
score, came = strength[0].copy(), np.zeros(rows.shape, int)
for x in range(1, W):
    shift = rows[x][:, None] - rows[x - 1][None, :]
    options = np.where(np.abs(shift) <= CLIMB, score[None, :] - np.abs(shift) * 2.5, -1e9)
    came[x] = options.argmax(axis=1)
    score = options.max(axis=1) + strength[x]
pick, snapped = int(score.argmax()), np.empty(W)
for x in range(W - 1, -1, -1):
    snapped[x] = rows[x, pick]
    pick = came[x, pick]
far = snapped + .5
near = np.maximum(near, far + 4)

# 3. The sky plate replaces everything above the mountains.
sky = load('sky').crop((0, 224, W, H)).resize((W, 590), Image.LANCZOS)
sky_full = plate.copy()
sky_full[:590] = np.asarray(sky)
yy = np.arange(H)[:, None]
# Match the new sky's horizon to the main scene's glow, so no dark band sits
# behind the mountains.
base = plate.copy()
glow = np.array([base[int(far[x]) - 14:int(far[x]) - 4, x].mean(axis=0) for x in range(W)])
here = np.array([np.asarray(sky)[int(far[x]) - 14:int(far[x]) - 4, x].mean(axis=0) for x in range(W)])
tone = Image.fromarray(np.clip(glow - here + 128, 0, 255).astype('uint8')[None]).filter(ImageFilter.GaussianBlur(60))
ramp = np.clip((np.arange(590) - 370) / 140, 0, 1)[:, None, None]
sky = Image.fromarray(np.clip(np.asarray(sky) + (np.asarray(tone).astype(float) - 128) * ramp, 0, 255).astype('uint8'))
sky_full[:590] = np.asarray(sky)
# The sky layer gets a plate with no mountains in it at all. It moves at its own
# speed, so any mountain left there would show as a second, ghostly outline.
sky_only = np.pad(np.asarray(sky), ((0, H - 590), (0, 0), (0, 0)), 'reflect')
finish_sky = Image.fromarray(sky_only)
below = np.clip((yy - far[None, :] + 1) / 2, 0, 1)[..., None]
plate = sky_full * (1 - below) + plate * below


def finish(image):
    image = image.resize((1920, 1280), Image.LANCZOS)
    return image.filter(ImageFilter.UnsharpMask(radius=1.4, percent=45, threshold=2))


finish(finish_sky).save(out + 'depth-sky.webp', quality=86, method=6)
finish(Image.fromarray(np.clip(plate, 0, 255).astype('uint8'))).save(out + 'depth-back.webp', quality=86, method=6)


def cutout(image):
    alpha = np.asarray(image)[..., 3].astype(float)
    image.putalpha(Image.fromarray(np.clip((alpha - 30) * 255 / 215, 0, 255).astype('uint8')))
    return image


# 4. Foreground layers, placed on the same 1920 x 1280 frame.
hill = Image.new('RGBA', (1920, 1280))
hill.paste(cutout(load('hill', 'RGBA')).resize((1920, 1280), Image.LANCZOS), (0, 150))
hill.save(out + 'depth-hill.webp', quality=86, method=6)
tree = Image.new('RGBA', (1920, 1280))
tree.paste(cutout(load('tree', 'RGBA')).resize((600, 900), Image.LANCZOS), (-195, 440))
tree.save(out + 'depth-tree.webp', quality=86, method=6)


def outline(line):
    # scaled from 1536 wide to the 1920 x 1280 frame
    points = ' '.join(f'{x * 1.25:.0f} {line[x] * 1.25:.0f}' for x in range(0, W, 2))
    return f'M{points} 1920 {line[-1] * 1.25:.0f} V1280 H0 Z'


open(repo + 'frontend/src/lib/heroRidge.ts', 'w').write(
    '/** Ridge lines of the hero landscape, in its 1920 x 1280 coordinates.\n'
    ' * Written by scripts/bake-hero-layers.py. */\n'
    f'export const farRidge =\n  "{outline(far)}";\n'
    f'export const nearRidge =\n  "{outline(near)}";\n')

if os.environ.get('HERO_CUT'):
    cut = np.where(yy[..., None] >= far[None, :, None], plate, np.array([255, 0, 255]))
    Image.fromarray(np.clip(cut[440:620], 0, 255).astype('uint8')).save(os.environ['HERO_CUT'])

# a preview of the traced lines, for checking by eye
if os.environ.get('HERO_PREVIEW'):
    from PIL import ImageDraw
    check = Image.fromarray(np.clip(plate, 0, 255).astype('uint8'))
    draw = ImageDraw.Draw(check)
    draw.line([(x, far[x]) for x in range(W)], fill=(255, 0, 0))
    draw.line([(x, near[x]) for x in range(W)], fill=(255, 255, 0))
    check.save(os.environ['HERO_PREVIEW'])
