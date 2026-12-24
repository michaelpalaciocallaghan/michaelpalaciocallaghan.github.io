"""Bake the small files that tie each building to its surroundings.

    python tools/bake-details.py

Writes
    dist/ground/{snow,lawn}-{0..5}.webp  masks that thin out the ground around a
                                         building, so it has no cut-out edge
    dist/ground/{light,dark}.webp        the countryside behind the Normal look
    dist/lights.js                       where the painted fairy lights are

Run it after replacing artwork. Needs Pillow, NumPy and OpenCV.
"""
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

DIST = Path(__file__).resolve().parent.parent / 'dist'
# Ground lines, as in dist/environment.js.
SNOW, LAWN = (952, 926, 1012, 996, 980, 973), (962, 916, 972, 942, 944, 915)

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def blur(x, s):
    return cv2.GaussianBlur(x, (0, 0), s)

def load(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    return a[..., :3], a[..., 3]

def mask(path, foot, target, width, start, rough=.2):
    """Opaque everywhere except the last stretch of ground, with a ragged edge."""
    _, alpha = load(path)
    h, w = alpha.shape
    rng = np.random.default_rng(7)
    inside = cv2.distanceTransform((np.pad(alpha, 1) > .5).astype(np.uint8), cv2.DIST_L2, 5)[1:-1, 1:-1]
    noise = blur(rng.normal(0, 1, (h, w)).astype(np.float32), 7)
    noise = noise / noise.std() * width * rough + (lambda n: n / n.std() * width * rough * .5)(blur(rng.normal(0, 1, (h, w)).astype(np.float32), 2))
    edge = smooth(width * .08, width, inside + noise * smooth(0, width * .6, inside))
    rows = smooth(foot - start, foot - start * .45, np.arange(h, dtype=np.float32))[:, None]
    keep = 1 - rows * (1 - edge)
    out = np.zeros((h // 2, w // 2, 4), np.uint8)
    out[..., 3] = (cv2.resize(keep, (w // 2, h // 2), interpolation=cv2.INTER_AREA) * 255 + .5).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(target, quality=40, alpha_quality=70, method=6)

def countryside(dark):
    """The winter panorama in a milder season: grass, green woods, clear air."""
    rng = np.random.default_rng(11)
    img, _ = load(DIST / 'newyear/light.webp')
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    line = 538
    grey = img @ np.array([.3, .59, .11], np.float32)
    # Shape of the land from the light on the snow.
    low = blur(grey, 60)
    relief = np.clip((blur(grey, 1.2) - low) * 3.2, -.5, .5)
    blades = blur(rng.normal(0, 1, (h, w)).astype(np.float32), .8)
    tufts = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), sigmaX=5, sigmaY=1.6)
    depth = np.clip((yy - line) / (h - line), 0, 1)
    near, far = np.array([.46, .58, .23], np.float32), np.array([.62, .71, .40], np.float32)
    grass = far + (near - far) * (depth ** .7)[..., None]
    grass = grass * (1 + relief * .55 + (blades / blades.std() * .035 + tufts / tufts.std() * .05) * depth ** .5)[..., None]
    grass += np.maximum(relief, 0)[..., None] * np.array([.16, .13, .02], np.float32)
    # Woods and hills keep their mist; only their colour turns.
    woods = smooth(.0, .07, low - blur(grey, 1.4) + .02) * smooth(462, 500, yy)
    green = grey[..., None] * np.array([.84, .96, .78], np.float32)
    sky = np.stack([np.interp(yy[:, 0], [0, 260, 460, 540], c) for c in ([.55, .72, .88, .93], [.75, .85, .94, .95], [.96, .98, .98, .95])], -1)[:, None].astype(np.float32)
    detail = (grey - blur(grey, 25))[..., None]
    back = sky + detail * .9
    hills = smooth(430, 475, yy)[..., None]
    back = back * (1 - hills) + (back * .45 + green * .55) * hills
    back = back * (1 - woods[..., None] * .8) + green * woods[..., None] * .8
    land = smooth(line - 1, line + 1.5, yy)[..., None]
    img = back * (1 - land) + grass * land
    haze = np.exp(-((yy - line) / 26) ** 2)[..., None] * .22
    img = img * (1 - haze) + np.array([.93, .95, .93], np.float32) * haze
    if dark:
        lum = img @ np.array([.3, .59, .11], np.float32)
        img = (img * .55 + lum[..., None] * .45) ** 1.9 * np.array([.17, .27, .46], np.float32)
        above = smooth(line, 0, yy)[..., None] * (1 - land)
        img = img * (1 - above * .72) + np.array([.02, .04, .10], np.float32) * above
        town = (np.exp(-((yy - 512) / 60) ** 2) * (yy < line))[..., None]
        img += town * np.array([.10, .085, .07], np.float32)
        points = np.zeros((h, w), np.float32)
        for _ in range(150):
            x, y = int(rng.random() * (w - 4)) + 1, line - 3 - int(abs(rng.normal(0, 6)))
            points[y:y + 2, x:x + 2] = rng.uniform(.3, .9)
        for _ in range(170):
            img[int(rng.random() ** 1.4 * 400) + 3, int(rng.random() * (w - 8)) + 4] += rng.uniform(.15, .8)
        img = cv2.GaussianBlur(img, (0, 0), .55)
        img += (blur(points, .9) * 1.2 + blur(points, 4) * 1.6)[..., None] * np.array([1, .78, .46], np.float32)
    img += rng.normal(0, .003, (h, w, 1))
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(DIST / f"ground/{'dark' if dark else 'light'}.webp", quality=84, method=6)

# Where fairy lights hang, in artwork pixels: lines [x, y, x2, y2, sag], and
# decorated trees [centre, top, height, half width].
STRINGS = [
    [[46,55,227,85,0],[226,67,358,68,-22],[376,109,502,130,0],[208,206,294,202,5],[304,202,377,209,4]],
    [[69,111,273,61,0],[275,60,329,96,0],[152,193,208,190,7],[213,189,269,193,6]],
    [[16,129,95,14,0],[97,11,477,66,-2],[99,156,474,181,0],[235,235,331,239,2]],
    [[43,95,88,90,0],[137,94,333,66,0],[338,48,451,31,0],[133,201,328,193,0],[181,207,226,207,8],[234,207,283,203,8]],
    [[4,148,74,38,0],[75,37,155,54,0],[196,39,312,67,0],[410,85,494,106,0],[195,220,263,218,5],[270,220,335,220,5]],
    [[78,169,284,169,0],[139,116,185,76,0],[187,75,229,114,0],[243,126,314,57,0],[315,57,383,124,0],[375,183,499,183,0]],
]
TREES = [[[423,189,83,24]], [[381,166,99,31]], [[454,178,121,35]], [[415,198,97,29]], [[405,183,106,32],[188,233,39,12],[353,244,30,9]], [[70,16,229,54],[357,164,78,21]]]

def bulbs(path, i, limit=170):
    """Centres of small, warm points that are brighter than what is around them."""
    rgb, alpha = load(path)
    h, w = alpha.shape
    near = np.zeros((h, w), np.uint8)
    for x, y, x2, y2, sag in STRINGS[i]:
        u = np.linspace(0, 1, 40)
        line = np.stack([x + (x2 - x) * u, y + (y2 - y) * u + 4 * sag * u * (1 - u)], -1) * 3
        cv2.polylines(near, [line.astype(np.int32)], False, 1, 46)
    # Just below any roof edge, wherever the wall meets the sky.
    top = np.where((alpha > .5).any(0), (alpha > .5).argmax(0), h)
    yy, xx = np.mgrid[0:h, 0:w]
    near |= ((yy - top[None] < 44) & (yy > top[None] + 3) & (yy < 520)).astype(np.uint8)
    for x, y, tall, half in TREES[i]:
        cv2.fillPoly(near, [np.array([[x, y - 4], [x + half * 1.1, y + tall], [x - half * 1.1, y + tall]], np.float32).__mul__(3).astype(np.int32)], 1)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    peak = blur(val, 1.3) - blur(val, 6)
    score = peak * (val > .8) * (hue > 18) * (hue < 62) * (blur(sat, 3) > .2) * (alpha > .9) * near
    best = (score == cv2.dilate(score, np.ones((11, 11)))) & (score > .035)
    ys, xs = np.nonzero(best)
    picked = []
    for k in np.argsort(-score[ys, xs]):
        x, y = int(xs[k]), int(ys[k])
        if all((x - a) ** 2 + (y - b) ** 2 > 14 ** 2 for a, b in picked):
            picked.append((x, y))
        if len(picked) >= limit:
            break
    return [v for p in sorted(picked) for v in p]

def main():
    (DIST / 'ground').mkdir(exist_ok=True)
    for i in range(6):
        mask(DIST / f'winter/{i}.webp', SNOW[i], DIST / f'ground/snow-{i}.webp', 58, 110)
        mask(DIST / f'campus{i}.webp', LAWN[i], DIST / f'ground/lawn-{i}.webp', (36, 40, 34, 24, 30, 74)[i], 100, .13)
    for dark in (False, True):
        countryside(dark)
    found = {name: [bulbs(DIST / f'{folder}/{i}.webp', i) for i in range(6)] for name, folder in (('christmas', 'winter'), ('newyear', 'newyear/day'))}
    text = ',\n  '.join(name + ':[\n    ' + ',\n    '.join(json.dumps(b, separators=(',', ':')) for b in lists) + ']' for name, lists in found.items())
    (DIST / 'lights.js').write_text('// The painted fairy lights of each building as x, y pairs in artwork pixels.\n'
        '// Generated by tools/bake-details.py. Do not edit by hand.\nconst Bulbs={\n  ' + text + '\n}\n', encoding='utf8', newline='\n')
    print({k: [len(b) // 2 for b in v] for k, v in found.items()})

if __name__ == '__main__':
    main()
