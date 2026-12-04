"""Regenerates the hero depth layers. Needs Pillow and numpy: python3 scripts/bake-hero-layers.py"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, re
import os
repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
out = repo + 'new-site/assets/hero/'
im = Image.open(out + 'out-there.webp').convert('RGB').resize((1920, 1280), Image.LANCZOS)
a = np.asarray(im).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# the far ridge, traced by hand from the photograph
farpath = 'M0 665 L316 649 347 642 379 641 411 639 445 644 474 651 501 645 523 643 546 648 564 653 582 650 606 654 623 659 650 655 672 650 694 644 710 642 729 646 751 655 767 649 792 643 813 645 838 642 858 646 879 648 900 646 919 654 946 647 969 646 994 644 1012 641 1036 632 1062 626 1085 622 1106 624 1125 627 1137 626 1151 635 1172 646 1198 653 1217 663 1246 668 1273 675 1300 681 1332 681 1356 686 1376 680 1396 678 1418 684 1440 680 1463 676 1489 677 1514 678 1536 671 1562 663 1586 667 1605 674 1630 667 1659 663 1687 661 1713 660 1736 658 1761 662 1784 670 1803 666 1827 666 1851 668 1879 675 1920 662 V1280 H0 Z'
n = [float(v) for v in re.findall(r'[\d.]+', farpath.split(' V')[0])]
fx, fy = n[0::2], n[1::2]
far = np.interp(np.arange(1920), fx, fy)
def median(v, k):
    p = np.pad(v, k, 'edge')
    return np.array([np.median(p[i:i + 2 * k + 1]) for i in range(len(v))])
# near ridge: first clearly darker pixel below the pale far peaks
ridge = [(0,672),(260,658),(370,648),(420,660),(480,668),(520,674),(560,690),(600,700),(660,704),(720,714),(800,720),(880,714),(940,718),(1000,704),(1070,686),(1130,683),(1185,677),(1260,689),(1320,704),(1380,700),(1450,692),(1520,686),(1580,676),(1640,664),(1700,659),(1750,660),(1800,668),(1860,671),(1920,664)]
near = np.interp(np.arange(1920), [p[0] for p in ridge], [p[1] for p in ridge])
near = np.maximum(near, far + 3)
# warm pixels are tree and hillside; teal is sky, ridges and water
warm = np.clip((r - g * .74) / (g * .18 + 4), 0, 1)
def poly(points):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).polygon(points, fill=255)
    return np.asarray(m) / 255
K = 1920 / 2352
def traced(s):
    return poly([(float(x) * K, float(y) * K) for x, y in (p.split(',') for p in s.split())])
tree = warm * traced('0,420 150,420 290,520 420,640 460,740 420,800 560,900 520,1020 420,1150 0,1200')
# hillside: top edge follows the treetops, found column by column inside a loose band
guide = [(0,1170),(300,1140),(470,1150),(650,1130),(800,1140),(900,1140),(1130,1135),(1220,1185),(1300,1262),(1460,1295),(1700,1318),(2000,1385),(2200,1425),(2352,1500)]
gy = np.interp(np.arange(1920) / K, [p[0] for p in guide], [p[1] for p in guide]) * K
hill = np.zeros_like(g)
top = np.zeros(1920)
yy = np.arange(1280)
for x in range(1920):
    lo = max(0, int(gy[x]) - 28)
    hit = np.where(warm[lo:lo + 60, x] > .5)[0]
    top[x] = lo + (hit[0] if len(hit) else 28)
top = median(top, 2)
hill = np.clip(yy[:, None] - top[None, :] + .5, 0, 1)
def save_cutout(mask, name):
    alpha = Image.fromarray((np.clip(mask, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))
    cut = im.convert('RGBA'); cut.putalpha(alpha)
    cut.save(out + name, quality=86, method=6)
tree_only = tree
save_cutout(tree_only, 'depth-tree.webp')
save_cutout(hill, 'depth-hill.webp')
def box(x, rad):
    for axis in (0, 1) * 3:
        pad = [(rad + 1, rad) if i == axis else (0, 0) for i in range(x.ndim)]
        c = np.cumsum(np.pad(x, pad, 'edge'), axis=axis)
        n_ = x.shape[axis]
        x = (np.take(c, range(2 * rad + 1, 2 * rad + 1 + n_), axis) - np.take(c, range(n_), axis)) / (2 * rad + 1)
    return x
# back plate, step 1: water and shadow continue under the hillside
plate = a.copy()
sample = np.array([a[max(0, int(t) - 22):max(1, int(t) - 8), x].mean(axis=0) for x, t in enumerate(top)])
sample = box(sample[None], 70)[0]
depth = np.clip((yy[:, None] - top[None, :]) / 420, 0, 1)[..., None]
noise = np.random.default_rng(1).normal(0, 2.2, (1280, 1920, 1))
water = sample[None] * (1 - depth * .72) + noise
feather = np.clip((yy[:, None] - top[None, :] + 10) / 10, 0, 1)[..., None]
plate = plate * (1 - feather) + water * feather
# step 2: paint the tree out by cloning from the right and matching the light
hole = Image.fromarray(((tree > .08) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(15))
# take the whole left stretch of ridge with it, so no step is left behind
ImageDraw.Draw(hole).rectangle((0, 590, 372, 790), fill=255)
h = np.asarray(hole) / 255
# the vignette is symmetrical, so a mirrored copy matches the light exactly.
# Its columns are nudged up or down so the ridge line meets the original.
JOIN = 372
dy = (far[JOIN] - far[1919 - JOIN]) * np.clip(np.arange(1920) / JOIN, 0, 1)
band = np.exp(-(((yy - 690) / 190.0) ** 2))
flipped = plate[:, ::-1]
fill = np.empty_like(plate)
for x in range(1920):
    for c in range(3):
        fill[:, x, c] = np.interp(yy - dy[x] * band, yy, flipped[:, x, c])
def joined(line, shift):
    result = line.copy()
    result[:JOIN] = line[::-1][:JOIN] + shift[:JOIN]
    return result
far_joined = joined(far, dy)
near_joined = joined(near, dy)
soft = np.maximum(np.asarray(hole.filter(ImageFilter.GaussianBlur(8))) / 255, h)[..., None]
plate = plate * (1 - soft) + fill * soft
Image.fromarray(np.clip(plate, 0, 255).astype('uint8')).save(out + 'depth-back.webp', quality=84, method=6)
def outline(line):
    return 'M' + ' '.join(f'{x} {line[x]:.0f}' for x in range(0, 1920, 6)) + f' 1920 {line[-1]:.0f} V1280 H0 Z'
open(repo + 'frontend/src/lib/heroRidge.ts', 'w').write(
    '/** Ridge lines of the hero photograph, in its 1920 x 1280 coordinates.\n'
    ' * Written by scripts/bake-hero-layers.py. */\n'
    f'export const farRidge =\n  "{outline(far_joined)}";\n'
    f'export const nearRidge =\n  "{outline(np.maximum(near_joined, far_joined + 3))}";\n')
