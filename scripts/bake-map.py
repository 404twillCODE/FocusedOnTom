"""Renders the New York relief map. Needs Pillow and numpy: python3 scripts/bake-map.py

Elevation: AWS Terrain Tiles (terrarium encoding), zoom 7. Outline: us-atlas
states-10m.json, built from US Census boundaries."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import json, math, os

repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
src = repo + 'scripts/map-source/'
Z, XS, YS = 7, range(35, 39), range(45, 49)
SCALE = 2  # render at twice the tile resolution

mosaic = np.zeros((len(YS) * 256, len(XS) * 256))
for i, x in enumerate(XS):
    for j, y in enumerate(YS):
        t = np.asarray(Image.open(f'{src}t_{x}_{y}.png').convert('RGB')).astype(float)
        mosaic[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768


def pixel(lon, lat):
    n = 256 * 2 ** Z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return (x - XS[0] * 256) * SCALE, (y - YS[0] * 256) * SCALE


# decode New York from TopoJSON
topo = json.load(open(src + 'states-10m.json'))
(sx, sy), (tx, ty) = topo['transform']['scale'], topo['transform']['translate']
arcs = []
for arc in topo['arcs']:
    x = y = 0
    points = []
    for dx, dy in arc:
        x, y = x + dx, y + dy
        points.append((x * sx + tx, y * sy + ty))
    arcs.append(points)
state = next(g for g in topo['objects']['states']['geometries'] if g['id'] == '36')
rings = []
for polygon in state['arcs']:
    ring = []
    for index in polygon[0]:
        part = arcs[index] if index >= 0 else arcs[~index][::-1]
        ring += part[1 if ring else 0:]
    rings.append([pixel(*p) for p in ring])

# crop to the state with a margin
pts = np.array([p for ring in rings for p in ring])
left, top = np.floor(pts.min(0) - 12).astype(int)
right, bottom = np.ceil(pts.max(0) + 12).astype(int)
big = Image.fromarray(mosaic.astype('float32'), 'F').resize((mosaic.shape[1] * SCALE, mosaic.shape[0] * SCALE), Image.BICUBIC)
height = np.maximum(np.asarray(big.crop((left, top, right, bottom))).astype(float), 0)
H, W = height.shape

# colour by elevation, then light from the north-west
stops = [0, 60, 150, 300, 500, 800, 1100, 1600]
palette = np.array([(22, 62, 66), (30, 78, 70), (48, 98, 74), (92, 118, 78), (140, 128, 86), (168, 138, 104), (196, 176, 152), (236, 232, 224)])
colour = np.stack([np.interp(height, stops, palette[:, c]) for c in range(3)], axis=-1)
metres = 40075016 * math.cos(math.radians(43)) / (256 * 2 ** Z * SCALE)
gy, gx = np.gradient(height * 9 / metres)  # exaggerated so hills read at this size
normal = np.dstack([-gx, -gy, np.ones_like(gx)])
normal /= np.linalg.norm(normal, axis=2, keepdims=True)
sun = np.array([-.6, -.6, .53])
light = np.clip(normal @ (sun / np.linalg.norm(sun)), 0, 1)
colour = colour * (.38 + .98 * light)[..., None]

# lakes: their surfaces are dead level in the elevation data
level = Image.fromarray(height.astype('float32'), 'F')
high = np.asarray(level.convert('I').filter(ImageFilter.MaxFilter(5)))
low = np.asarray(level.convert('I').filter(ImageFilter.MinFilter(5)))
flat = Image.fromarray((((high - low) == 0) * 255).astype('uint8'))
flat = flat.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8))
water = (np.asarray(flat) / 255)[..., None]
colour = colour * (1 - water) + np.array((62, 128, 156)) * water

mask = Image.new('L', (W * 2, H * 2), 0)
draw = ImageDraw.Draw(mask)
for ring in rings:
    draw.polygon([((x - left) * 2, (y - top) * 2) for x, y in ring], fill=255)
mask = mask.resize((W, H), Image.LANCZOS)
land = Image.fromarray(np.clip(colour, 0, 255).astype('uint8')).convert('RGBA')
land.putalpha(mask)

# tilt it back and give it thickness
TILT, DEPTH, PAD = .74, 30, 8
th = int(H * TILT)
land = land.resize((W, th), Image.LANCZOS)
alpha = land.getchannel('A')
out = Image.new('RGBA', (W, th + DEPTH + PAD), (0, 0, 0, 0))
for step in range(DEPTH, 0, -1):
    shade = 1 - step / DEPTH * .6
    side = Image.new('RGBA', (W, th), (int(36 * shade), int(52 * shade), int(58 * shade), 255))
    side.putalpha(alpha)
    out.alpha_composite(side, (0, step))
out.alpha_composite(land, (0, 0))
os.makedirs(repo + 'new-site/assets/map', exist_ok=True)
out.save(repo + 'new-site/assets/map/new-york.webp', quality=88, method=6)


def at(lon, lat):
    x, y = pixel(lon, lat)
    return round(x - left, 1), round((y - top) * TILT, 1)


outline = ''.join('M' + ' '.join(f'{x - left:.1f},{(y - top) * TILT:.1f}' for x, y in ring) + 'Z' for ring in rings)
places = [('BUFFALO', -78.878, 42.886), ('ROCHESTER', -77.611, 43.157), ('SYRACUSE', -76.147, 43.048),
          ('ROME', -75.456, 43.213), ('LAKE PLACID', -73.980, 44.280), ('BINGHAMTON', -75.912, 42.099),
          ('ALBANY', -73.756, 42.653), ('NEW YORK CITY', -74.006, 40.713)]
labels = [('LAKE ONTARIO', -77.7, 43.68), ('LAKE ERIE', -79.55, 42.72), ('ADIRONDACKS', -74.35, 43.82), ('CATSKILLS', -74.45, 41.95)]
data = {
    'width': W, 'height': out.height, 'outline': outline,
    'places': [[n, *at(a, b)] for n, a, b in places],
    'labels': [[n, *at(a, b)] for n, a, b in labels],
}
open(repo + 'frontend/src/lib/newYork.ts', 'w').write(
    '/** Written by scripts/bake-map.py. */\n'
    'type Point = [string, number, number];\n'
    'export const newYork: { width: number; height: number; outline: string; places: Point[]; labels: Point[] } =\n  '
    + json.dumps(data) + ';\n')
print(W, out.height)
