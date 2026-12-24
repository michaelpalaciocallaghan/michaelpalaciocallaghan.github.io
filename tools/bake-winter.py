"""Bake everything the winter looks need from the Christmas artwork.

    python tools/bake-winter.py [--only 0,3,light]

Reads dist/winter and dist/campus, which show each building from one viewpoint.
New Year is the same snow without Christmas: garlands, wreaths, bows and Santa
are replaced by the matching piece of the undecorated picture, aligned and
colour-matched locally. Writes

    dist/newyear/day, dist/newyear/night   New Year buildings
    dist/winter/night                      Christmas buildings after dark
    dist/newyear/light.webp, dark.webp     the snowfield behind them

Needs Pillow, NumPy and OpenCV. The website itself does not need Python.
"""
import argparse
import importlib.util
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

# Windows, soffits and signs are already described for the evening scenes.
spec = importlib.util.spec_from_file_location('bake_scenes', Path(__file__).with_name('bake-scenes.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
scenes = module.SCENES

DIST = Path(__file__).resolve().parent.parent / 'dist'
W = 1536

def box(x, y, x2, y2):
    return [(x, y), (x2, y), (x2, y2), (x, y2)]

# "clear": pieces to take from the undecorated picture.
# "fill": boxes to continue from the pixels above and below ("y") or beside ("x").
# "trees": baubles and ribbons here turn from red to champagne and silver.
# "frost": summer plants that came along with a cleared piece.
SCENES = [
 dict(clear=[[(612,596),(760,582),(900,580),(1040,584),(1145,606),(1142,652),(1030,640),(900,652),(740,644),(614,644)],
   box(742,640,802,770), box(1020,632,1080,770), box(868,680,944,760)],
  trees=[[(1271,572),(1296,640),(1330,720),(1364,800),(1350,826),(1262,826),(1262,770),(1212,752),(1240,650)]]),
 dict(clear=[[(436,560),(640,552),(815,545),(815,775),(690,775),(690,640),(630,640),(630,775),(436,775)], box(630,636,694,708),
   box(504,684,584,872), [(1112,470),(1184,470),(1184,556),(1246,566),(1262,740),(1262,812),(1030,812),(1030,700)]]),
 dict(clear=[box(686,684,1014,733)],
  fill=[('x',690,730,729,924,30), ('x',977,730,1012,924,30), ('y',782,782,846,846,18)]),
 dict(clear=[box(530,660,560,900), box(824,660,850,900)],
  fill=[('y',652,660,738,738,34,'after'), ('y',532,612,852,674,46,'after')],
  sign=[[(1098,147),(1250,119),(1314,116),(1314,206),(1098,206)]],
  trees=[[(1246,580),(1300,680),(1366,860),(1330,900),(1172,900),(1172,800)]]),
 dict(fill=[('y',738,482,850,602,34), ('y',610,632,734,711,24), ('y',734,632,870,716,30,'before'), ('y',870,632,988,711,24)],
  trees=[[(1216,535),(1290,680),(1350,890),(1100,890),(1130,800)], box(515,685,625,835), box(1010,705,1105,835)]),
 dict(clear=[box(300,504,540,554), box(566,502,794,560), [(602,540),(764,540),(764,650),(778,650),(778,732),(604,732),(604,690)]],
  fill=[('x',604,728,762,764,24), ('x',604,764,766,808,9), ('x',652,804,744,926,56)], lanterns=[(620,583),(754,583)], frost=[box(740,630,800,730)],
  trees=[box(10,25,380,790), box(975,450,1170,750), box(400,820,585,925), box(815,820,1000,925), box(570,640,632,692), box(745,640,800,690), box(596,684,784,736)],
  glass=[box(484,360,628,440), box(858,336,1024,456), box(360,550,518,684), box(858,544,1024,686), box(638,548,730,704),
   box(1165,578,1428,606), box(1115,402,1134,438)]),
]

def load(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    return a[..., :3].copy(), a[..., 3].copy()

def blur(x, s):
    return cv2.GaussianBlur(x, (0, 0), s)

def grey8(rgb, alpha):
    flat = rgb * alpha[..., None] + .6 * (1 - alpha[..., None])
    return (cv2.cvtColor(flat.astype(np.float32), cv2.COLOR_RGB2GRAY) * 255).astype(np.uint8)

def edges(g):
    g = blur(g.astype(np.float32), 1.2)
    return np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)) ** .5

def match(a, b):
    """Similarity-like transform from picture a to picture b."""
    sift = cv2.SIFT_create(9000, contrastThreshold=.015)
    ka, da = sift.detectAndCompute(a, None)
    kb, db = sift.detectAndCompute(b, None)
    pairs = []
    for p, q in cv2.BFMatcher().knnMatch(da, db, k=2):
        u, v = np.array(ka[p.queryIdx].pt), np.array(kb[p.trainIdx].pt)
        if p.distance < .82 * q.distance and np.hypot(*(u - v)) < 60:
            pairs.append((u, v))
    src, dst = (np.float32([p[k] for p in pairs]) for k in (0, 1))
    m, ok = cv2.estimateAffine2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=4)
    return m, int(ok.sum())

def clean(rgb, plain, a2b, polygon, report):
    h, w = rgb.shape[:2]
    hole = np.zeros((h, w), np.uint8)
    cv2.fillPoly(hole, [np.array(polygon, np.int32)], 255)
    x, y, bw, bh = cv2.boundingRect(np.array(polygon, np.int32))
    pad = 70
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(w, x + bw + pad), min(h, y + bh + pad)
    warped = cv2.warpAffine(plain, a2b, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # Refine on the surroundings of the hole only.
    ta = edges((cv2.cvtColor(np.clip(rgb, 0, 1), cv2.COLOR_RGB2GRAY) * 255))[y0:y1, x0:x1]
    tb = edges((cv2.cvtColor(np.clip(warped, 0, 1), cv2.COLOR_RGB2GRAY) * 255))[y0:y1, x0:x1]
    around = (255 - cv2.dilate(hole, np.ones((5, 5))))[y0:y1, x0:x1]
    fix = np.eye(2, 3, dtype=np.float32)
    try:
        cc, fix = cv2.findTransformECC(ta, tb, fix, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-5), around, 5)
        drift = np.abs(cv2.transform(np.float32([[[0, 0], [x1 - x0, 0], [0, y1 - y0], [x1 - x0, y1 - y0]]]), fix)[0] - np.float32([[0, 0], [x1 - x0, 0], [0, y1 - y0], [x1 - x0, y1 - y0]])).max()
        if drift > 24: fix, cc = np.eye(2, 3, dtype=np.float32), -1
    except cv2.error:
        cc = -2
    report.append(round(float(cc), 2))
    part = cv2.warpAffine(warped[y0:y1, x0:x1], fix, (x1 - x0, y1 - y0), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    base, inner = rgb[y0:y1, x0:x1], hole[y0:y1, x0:x1].astype(np.float32) / 255
    # Carry the light of the surroundings into the hole, like a soft membrane.
    known = 1 - cv2.dilate(inner, np.ones((7, 7)))
    eps = .02
    ratio = np.log((blur(base, 3) + eps) / (blur(part, 3) + eps)) * known[..., None]
    total, weight = np.zeros_like(ratio), np.zeros_like(known)
    for s in (7, 16, 36, 70):
        n = blur(known, s)
        k = 1 / s
        total += blur(ratio, s) * k; weight += n * k
    tint = np.exp(np.clip(total / (weight[..., None] + 1e-4), -.75, .75))
    lit = np.clip((part + eps) * tint - eps, 0, 1)
    mask = blur(inner, 2.2)[..., None]
    rgb[y0:y1, x0:x1] = base * (1 - mask) + lit * mask

def fill(rgb, axis, x0, y0, x1, y1, reach, side='both'):
    """Continue the pattern on both sides of a box and meet in the middle."""
    view = rgb if axis == 'y' else rgb.transpose(1, 0, 2)
    a, b, c, d = (y0, y1, x0, x1) if axis == 'y' else (x0, x1, y0, y1)
    n = b - a
    k = np.arange(n)
    bounce = lambda v: np.where(v % (2 * reach) < reach, v % (2 * reach), 2 * reach - 1 - v % (2 * reach))
    last = len(view) - 1  # a box may touch the edge of the picture on its unused side
    before = view[np.clip(a - 1 - bounce(k), 0, last), c:d]
    after = view[np.clip(b + bounce(n - 1 - k), 0, last), c:d]
    t = np.clip((k - n / 2) / (n * .36) + .5, 0, 1)
    t = (t * t * (3 - 2 * t))[:, None, None]
    patch = before if side == 'before' else after if side == 'after' else before * (1 - t) + after * t
    m = np.zeros(view.shape[:2], np.float32)
    m[a:b, c:d] = 1
    m = blur(m, 1.6)[..., None]
    whole = view.copy()
    whole[a:b, c:d] = patch
    view[:] = view * (1 - m) + whole * m

def frost(rgb, areas):
    """Snow settles on green and flowering plants."""
    hsv = cv2.cvtColor(np.clip(rgb, 0, 1), cv2.COLOR_RGB2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    plant = (((h > 48) & (h < 175)) | ((h > 215) & (h < 330) & (s > .12))).astype(np.float32) * (s > .1)
    zone = np.zeros(h.shape, np.float32)
    for poly in areas:
        cv2.fillPoly(zone, [np.array(poly, np.int32)], 1)
    m = (blur(plant * zone, 1.2))[..., None]
    snow = np.clip(v * 1.5 + .08, 0, .97)[..., None] * np.array([.93, .95, 1], np.float32)
    rgb[:] = rgb * (1 - m) + snow * m

def champagne(rgb, areas):
    hsv = cv2.cvtColor(np.clip(rgb, 0, 1), cv2.COLOR_RGB2HSV)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    red = (((h < 16) | (h > 335)) & (s > .42) & (v > .16)).astype(np.float32)
    zone = np.zeros(h.shape, np.float32)
    for poly in areas:
        cv2.fillPoly(zone, [np.array(poly, np.int32)], 1)
    m = blur(cv2.dilate(red, np.ones((3, 3))) * zone, .9)[..., None]
    light = np.clip(v * 1.12 + .04, 0, 1)[..., None] ** .9
    rgb[:] = rgb * (1 - m) + light * np.array([.95, .86, .70], np.float32) * m

def day(i):
    scene = SCENES[i]
    rgb, alpha = load(DIST / f'winter/{i}.webp')
    plain, pa = load(DIST / f'campus{i}.webp')
    m, n = match(grey8(plain, pa), grey8(rgb, alpha))
    report = []
    # Colour under transparent pixels is noise; neutralise it before warping.
    plain = plain * pa[..., None] + .8 * (1 - pa[..., None])
    for x, y in scene.get('lanterns', []):
        plain[y - 26:y + 36, x - 16:x + 17] = plain[y - 26:y + 36, x - 49:x - 16] if x < 700 else plain[y - 26:y + 36, x + 17:x + 50]
    for poly in scene.get('clear', []):
        clean(rgb, plain, m, poly, report)
    for hole in scene.get('fill', []):
        fill(rgb, *hole)
    frost(rgb, scene.get('frost', []))
    champagne(rgb, scene.get('trees', []))
    print(i, 'matches', n, 'fit', report)
    return rgb, alpha, m

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def night(i, rgb, m):
    """Moonlit snow, with every lamp and window that is already lit left on."""
    h, w = rgb.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    linear = rgb ** 2.2
    grey = linear @ np.array([.2126, .7152, .0722], np.float32)

    def area(polys, soft):
        zone = np.zeros((h, w), np.float32)
        for power, poly in polys:
            one = np.zeros((h, w), np.float32)
            cv2.fillPoly(one, [np.array(poly, np.int32)], 1, cv2.LINE_AA)
            zone = np.maximum(zone, one * power)
        return blur(zone, soft)
    move = lambda poly: cv2.transform(np.float32([poly]), m)[0]
    plan = scenes[i]
    own = SCENES[i].get('glass')
    panes = [(1, p) for p in own] if own else [(1, move(p)) for _, p in plan['glass']]
    panes += [(1, move([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 6.28, 32)])) for x, y, r in plan.get('rounds', [])]
    glass = area(panes, 1.2)
    ceiling = area([(p, move(q)) for p, q in plan.get('wash', [])], 5) if not own else 0
    snow = smooth(.22, .08, sat) * smooth(.45, .7, val)
    warm = smooth(12, 22, hue) * smooth(66, 52, hue) * smooth(.24, .5, sat)
    # Panes glow where the room behind them is lit; the rest reflects the night.
    room = glass * (.25 + .75 * warm) * (1 - snow * .8)
    # Fairy lights and lanterns: small, warm and brighter than what is around.
    spark = smooth(.06, .2, val - blur(val, 7)) * smooth(.72, .9, val) * smooth(.2, .42, sat) * smooth(14, 24, hue) * smooth(64, 54, hue)

    dusk = (linear * .72 + grey[..., None] * .28) * np.array([.125, .165, .275], np.float32)
    dusk *= (1.12 - .2 * yy / h)[..., None]
    lit = linear * room[..., None] * np.array([1.05, .80, .50], np.float32) * .95
    lit += linear * (np.minimum(1, ceiling) * (1 - glass) * (1 - snow))[..., None] * np.array([1, .72, .42], np.float32) * .55
    lamp = linear * (spark * (1 - glass * .7))[..., None] * np.array([1.5, 1.08, .55], np.float32)
    glow = lit + lamp * 2.2
    light = blur(glow, 16) * .30 + blur(glow, 60) * .42
    # Light from the building falls on snow, stone and people close to it.
    fall = linear * light * 1.5
    out = dusk + lit + lamp + fall + blur(glow, 5) * .06
    letters = np.zeros((h, w), np.float32)
    for poly in SCENES[i].get('sign') or [move(q) for q, _ in plan.get('sign', [])]:
        one = area([(1, poly)], .8)
        letters = np.maximum(letters, one * smooth(.5, .72, val) * ((sat < .2) | ((hue > 185) & (hue < 215) & (sat > .5))))
    out += linear * letters[..., None] * .62
    out = 1 - np.exp(-out * 1.5)
    return np.clip(out, 0, 1) ** (1 / 2.2)

def save(rgb, alpha, folder, i):
    a = np.where(alpha < .035, 0, alpha)
    image = Image.fromarray((np.dstack([np.clip(rgb, 0, 1), a]) * 255 + .5).astype(np.uint8), 'RGBA')
    image.save(DIST / f'{folder}/{i}.webp', quality=85, alpha_quality=92, method=6)
    size = Image.open(DIST / f'winter/thumbs/{i}.webp').size
    image.resize(size, Image.LANCZOS).save(DIST / f'{folder}/thumbs/{i}.webp', quality=84, method=6)

def meadow(name):
    """The Christmas snowfield without its pine branches, on New Year's Eve."""
    rng = np.random.default_rng(2027)
    img = np.asarray(Image.open(DIST / f'winter/{name}.webp').convert('RGB')).astype(np.float32) / 255
    img = img.copy()
    h, w = img.shape[:2]
    for x0, x1, y0, y1, side in ((0, 285, 560, 685, 'after'), (1365, w, 545, 648, 'before')):
        clear = img.copy()
        fill(clear, 'x', x0, y0, x1, h, x1 - x0, side)
        rows = smooth(y0 + 6, y1, np.arange(h, dtype=np.float32))[:, None, None]
        img = img * (1 - rows) + clear * rows
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    line = 536
    if name == 'dark':
        # A town beyond the woods: warm sky glow and small steady lights.
        img = img ** 1.12 * np.array([.98, .80, .88], np.float32)
        town = np.exp(-((yy - 505) / 95) ** 2) * (yy < line) + np.exp(-((yy - line) / 60) ** 2) * (yy >= line) * .45
        across = .45 + .55 * np.exp(-((np.abs(xx / w - .5) - .32) / .17) ** 2)
        img += (town * across)[..., None] * np.array([.30, .155, .07], np.float32)
        lamps = np.zeros((h, w), np.float32)
        for _ in range(260):
            x = int(np.clip(rng.choice([.17, .83]) + rng.normal(0, .13), .004, .996) * w)
            y = line - 3 - int(abs(rng.normal(0, 7)))
            lamps[y:y + 2, x:x + 2] = rng.uniform(.4, 1)
        lamps = blur(lamps, 1.0) * 1.5 + blur(lamps, 5) * 3
        img += lamps[..., None] * np.array([1, .74, .40], np.float32)
    else:
        # Late afternoon: rose and gold low in the sky, lavender above.
        low = np.exp(-((yy - 480) / 190) ** 2) * (yy < line) + np.exp(-((yy - line) / 170) ** 2) * (yy >= line) * .55
        img = img * np.array([1.0, .955, 1.0], np.float32) + low[..., None] * np.array([.10, .035, -.05], np.float32)
        # A deeper blue overhead, so that bright sparks show against it.
        high = smooth(430, 60, yy)[..., None]
        img = img * (1 - high * np.array([.20, .19, .07], np.float32))
    img += rng.normal(0, .0035, (h, w, 1))  # dither, so gradients never band
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(DIST / f'newyear/{name}.webp', quality=84, method=6)

def bake(i):
    cv2.setNumThreads(4)
    if i in ('light', 'dark'):
        return meadow(i)
    i = int(i)
    rgb, alpha, m = day(i)
    save(rgb, alpha, 'newyear/day', i)
    save(night(i, np.clip(rgb, 0, 1).astype(np.float32), m), alpha, 'newyear/night', i)
    rgb, alpha = load(DIST / f'winter/{i}.webp')
    save(night(i, rgb, m), alpha, 'winter/night', i)

def main():
    args = argparse.ArgumentParser()
    args.add_argument('--only', default='0,1,2,3,4,5,light,dark')
    for folder in ('newyear/day', 'newyear/night', 'winter/night'):
        (DIST / folder / 'thumbs').mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(3) as pool:
        list(pool.map(bake, args.parse_args().only.split(',')))

if __name__ == '__main__':
    main()
