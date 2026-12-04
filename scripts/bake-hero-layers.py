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


far = traced('0,539 20,532 45,526 70,529 100,534 135,536 165,539 190,544 210,541 240,532 270,532 290,536 315,531 345,533 370,540 400,545 425,543 460,535 500,531 540,525 565,530 590,539 615,541 645,532 670,531 700,530 735,524 768,526 798,520 833,510 860,507 888,513 918,526 948,534 978,540 1008,546 1043,550 1078,552 1118,552 1153,552 1183,552 1213,551 1248,552 1288,551 1318,548 1358,546 1393,539 1428,544 1468,541 1503,539 1536,537')
near = np.maximum(traced('0,578 50,572 125,564 165,565 210,560 250,550 290,542 325,548 360,558 400,564 450,562 500,565 550,575 600,574 650,578 700,575 768,571 818,565 878,559 928,561 978,555 1028,565 1068,572 1118,578 1168,575 1218,569 1268,564 1318,558 1358,549 1393,540 1428,546 1468,554 1503,556 1536,558'), traced('0,539 20,532 45,526 70,529 100,534 135,536 165,539 190,544 210,541 240,532 270,532 290,536 315,531 345,533 370,540 400,545 425,543 460,535 500,531 540,525 565,530 590,539 615,541 645,532 670,531 700,530 735,524 768,526 798,520 833,510 860,507 888,513 918,526 948,534 978,540 1008,546 1043,550 1078,552 1118,552 1153,552 1183,552 1213,551 1248,552 1288,551 1318,548 1358,546 1393,539 1428,544 1468,541 1503,539 1536,537') + 4)

# 3. The sky plate replaces everything above the mountains.
sky = load('sky').crop((0, 224, W, H)).resize((W, 590), Image.LANCZOS)
sky_full = plate.copy()
sky_full[:590] = np.asarray(sky)
yy = np.arange(H)[:, None]
below = np.clip((yy - far[None, :] + 2) / 4, 0, 1)[..., None]
plate = sky_full * (1 - below) + plate * below


def finish(image):
    image = image.resize((1920, 1280), Image.LANCZOS)
    return image.filter(ImageFilter.UnsharpMask(radius=1.4, percent=45, threshold=2))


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
    points = ' '.join(f'{x * 1.25:.0f} {line[x] * 1.25:.0f}' for x in range(0, W, 4))
    return f'M{points} 1920 {line[-1] * 1.25:.0f} V1280 H0 Z'


open(repo + 'frontend/src/lib/heroRidge.ts', 'w').write(
    '/** Ridge lines of the hero landscape, in its 1920 x 1280 coordinates.\n'
    ' * Written by scripts/bake-hero-layers.py. */\n'
    f'export const farRidge =\n  "{outline(far)}";\n'
    f'export const nearRidge =\n  "{outline(near)}";\n')

# a preview of the traced lines, for checking by eye
if os.environ.get('HERO_PREVIEW'):
    from PIL import ImageDraw
    check = Image.fromarray(np.clip(plate, 0, 255).astype('uint8'))
    draw = ImageDraw.Draw(check)
    draw.line([(x, far[x]) for x in range(W)], fill=(255, 0, 0))
    draw.line([(x, near[x]) for x in range(W)], fill=(255, 255, 0))
    check.save(os.environ['HERO_PREVIEW'])
