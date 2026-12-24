"""Bake the evening versions of the buildings and the New Year skylines.

    python tools/bake-scenes.py [--only 0,3]

Reads dist/campus*.webp and writes dist/night and dist/newyear. The lighting is
baked once here, so the page pays nothing for it at runtime. Needs Pillow,
NumPy and OpenCV. The website itself does not need Python.
"""
import argparse
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

DIST = Path(__file__).resolve().parent.parent / 'dist'
W, H = 1536, 1024

def box(x, y, x2, y2):
    return [(x, y), (x2, y), (x2, y2), (x, y2)]

# Glass, in 1536 x 1024 artwork coordinates. The number is how brightly the
# room is lit. "wash" is light falling on a surface: soffits, signs, porches.
# "crowns" are trees standing in front of glass. "lamps" are visible fittings.
SCENES = [
 dict(
  glass=[(.80, [(272,258),(432,285),(432,380),(272,358)]), (.62, [(476,292),(617,310),(617,402),(476,385)]),
   (.74, [(660,218),(700,207),(880,197),(1040,225),(1086,262),(1086,628),(880,620),(660,626)]),
   (.72, [(1155,395),(1258,408),(1258,485),(1155,473)]), (.5, [(1292,415),(1387,425),(1387,499),(1292,490)]),
   (1, [(282,665),(445,672),(445,808),(282,800)]), (1, [(484,674),(641,680),(641,810),(484,806)]),
   (1, [(672,672),(758,674),(758,835),(672,835)]), (1, [(784,676),(1036,682),(1036,836),(784,836)]),
   (1, box(1062,684,1085,832)), (1, [(1158,705),(1264,708),(1264,812),(1158,812)]),
   (1, [(1290,710),(1388,715),(1388,800),(1290,800)]), (.6, [(135,310),(172,310),(172,390),(135,392)]),
   (.7, [(85,733),(140,740),(140,808),(85,808)])],
  rounds=[(366,544,52),(555,559,47),(1206,607,36),(1340,617,33)],
  wash=[(.55, [(640,655),(1120,665),(1085,690),(670,680)]), (.22, box(318,418,602,466))],
  sign=[(box(312,400,610,472), 'light')], crowns=[(165,560,175,200),(1425,620,125,155)],
  lamps=[(714,663),(812,660),(907,660),(1006,665)]),
 dict(
  glass=[(1, [(472,420),(810,370),(810,770),(472,770)]), (1, [(871,360),(896,352),(896,585),(876,600),(876,765),(871,765)]),
   (.8, [(344,525),(400,520),(400,608),(344,612)]), (.9, [(346,660),(398,657),(398,712),(346,715)]),
   (.75, [(1236,375),(1283,400),(1283,548),(1236,535)]), (.55, [(1327,450),(1376,475),(1376,590),(1327,585)]),
   (.8, [(1396,505),(1440,525),(1440,625),(1396,615)]), (.9, [(1248,592),(1283,600),(1283,730),(1248,728)]),
   (.8, [(1335,625),(1373,632),(1373,740),(1335,738)]), (.7, [(1402,650),(1430,655),(1430,738),(1402,738)]),
   (.7, box(98,592,118,645)), (.9, box(150,585,170,642)), (.7, box(221,572,245,632)), (.9, box(98,678,118,738)),
   (.8, box(150,675,170,738)), (.9, box(220,668,246,735)), (.6, box(112,497,130,543)), (.6, box(222,468,240,517))],
  wash=[(1.0, [(230,348),(820,222),(985,328),(870,352),(812,312),(812,365),(465,415),(462,380),(400,380)]),
   (.62, box(905,390,1190,480))],
  lamps=[(375,362),(456,346),(550,380),(689,301),(752,346),(1030,808),(1384,803)]),
 dict(
  glass=[(.78, [(48,455),(305,140),(340,105),(438,103),(745,160),(1075,212),(1285,243),(1420,268),(1420,343),(1285,322),(1075,293),(745,243),(438,203),(340,205),(305,215),(48,503)]),
   (.92, [(48,560),(305,305),(340,283),(438,285),(745,325),(1075,365),(1285,390),(1420,405),(1420,483),(1285,468),(1075,443),(745,408),(438,380),(340,385),(300,400),(48,605)]),
   (.8, [(48,658),(130,598),(130,658),(48,712)]), (1, [(390,525),(432,530),(432,850),(390,850)]),
   (1, [(488,532),(595,540),(595,905),(488,870)]), (1, [(648,542),(1138,575),(1138,912),(910,912),(910,728),(766,726),(766,915),(648,915)]),
   (1, box(778,768,898,914)), (1, [(1188,580),(1270,590),(1270,870),(1188,880)]), (.8, [(80,770),(290,745),(430,745),(430,845),(80,850)])],
  wash=[(.75, [(330,465),(745,488),(1140,535),(1420,540),(1270,560),(1140,560),(648,535),(400,515)]), (.6, box(768,728,908,765))],
  sign=[(box(912,662,996,700), 'light'), (box(822,734,860,758), 'light')], crowns=[(318,690,250,245),(1375,690,160,190)],
  lamps=[]),
 dict(
  glass=[(.6, [(153,340),(277,322),(277,384),(153,388)]), (.85, [(65,440),(277,420),(277,490),(65,502)]),
   (.7, [(65,540),(277,525),(277,592),(65,602)]), (.9, [(65,642),(277,635),(277,703),(65,708)]), (.8, [(60,760),(277,755),(277,832),(60,840)]),
   (.5, [(402,215),(470,252),(470,264),(402,268)]), (.66, [(412,318),(1005,247),(1005,330),(412,392)]),
   (.86, [(412,405),(1005,365),(1005,445),(412,487)]), (.74, [(412,512),(1005,487),(1005,552),(412,583)]),
   (.84, [(1085,250),(1345,218),(1345,298),(1085,327)]), (.7, [(1085,360),(1345,333),(1345,427),(1085,440)]),
   (.9, [(1085,473),(1345,455),(1345,547),(1085,558)]), (.6, [(1352,218),(1418,310),(1418,388),(1352,298)]),
   (.8, [(1352,335),(1418,420),(1418,470),(1352,430)]), (.6, [(1352,455),(1418,510),(1418,575),(1352,545)]),
   (.6, [(1448,315),(1510,420),(1510,490),(1448,405)]), (.8, [(1448,445),(1510,520),(1510,570),(1448,520)]),
   (.6, [(1448,560),(1510,610),(1510,665),(1448,640)]), (.8, [(1448,680),(1510,710),(1510,765),(1448,755)]),
   (.7, [(1448,790),(1510,800),(1510,855),(1448,860)]), (1, [(430,625),(1005,605),(1005,885),(430,885)]),
   (.9, [(1055,640),(1300,625),(1300,715),(1055,715)]), (.9, box(1055,745,1205,850)), (.8, [(1310,635),(1385,660),(1385,850),(1310,850)])],
  wash=[(1.0, [(400,612),(1005,585),(1005,885),(430,885),(430,630)]), (.34, [(283,185),(387,168),(387,840),(283,838)])],
  sign=[(box(1095,118,1312,204), 'light')], crowns=[(98,800,98,95),(370,800,92,100),(1068,800,96,100),(1306,800,108,100)],
  lamps=[(472,870),(587,868),(800,870)]),
 dict(
  glass=[(.82, [(272,205),(470,238),(470,342),(272,312)]), (.7, [(270,370),(470,395),(470,500),(270,483)]),
   (.9, [(270,540),(470,552),(470,668),(270,655)]), (.95, [(270,712),(470,718),(470,830),(270,828)]),
   (.7, [(588,230),(942,288),(942,336),(760,305),(612,285),(588,295)]), (.7, [(142,340),(220,232),(220,330),(142,410)]),
   (.8, [(85,420),(122,375),(122,460),(85,482)]), (.6, [(45,490),(70,455),(70,505),(45,510)]), (.7, [(165,440),(218,395),(218,475),(165,470)]),
   (.9, [(140,725),(217,712),(217,828),(140,826)]), (.8, [(40,758),(122,738),(122,825),(40,822)]),
   (1, [(598,428),(1000,476),(1000,868),(598,868)]), (.66, [(1110,303),(1224,325),(1224,385),(1110,372)]),
   (.86, [(1110,455),(1224,462),(1224,553),(1110,545)]), (.7, [(1110,590),(1224,597),(1224,690),(1110,688)]),
   (.95, [(1110,733),(1224,737),(1224,824),(1110,824)]), (.8, [(1254,337),(1442,370),(1442,450),(1254,425)]),
   (.7, [(1254,468),(1442,490),(1442,560),(1254,558)]), (.8, [(1254,640),(1442,645),(1442,697),(1254,694)]), (.9, [(1254,738),(1446,742),(1446,827),(1254,825)])],
  wash=[(1.05, [(515,402),(612,335),(1235,425),(1100,468),(1000,470),(598,425),(600,405)]), (.7, box(1030,185,1245,290))],
  crowns=[(215,575,215,130),(1375,620,165,140),(560,830,215,70),(1270,850,200,50)], lamps=[(681,385),(815,402),(998,429),(1084,440)]),
 dict(
  glass=[(.95, box(518,374,648,447)), (1, box(859,345,1010,457)), (1, box(392,541,542,665)), (1, box(645,541,734,695)),
   (1, box(859,541,1010,667)), (.7, box(1138,570,1384,596)), (.6, box(1099,403,1122,438))],
  wash=[(.55, [(330,520),(840,520),(840,700),(330,700)]), (.4, [(1100,560),(1430,560),(1430,690),(1100,690)])],
  lamps=[(620,583),(754,583),(1111,600),(1413,600),(432,615),(937,620)]),
]

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def region(poly, soft=0):
    m = np.zeros((H, W), np.float32)
    cv2.fillPoly(m, [np.array(poly, np.int32)], 1, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), soft) if soft else m

def blur(x, sigma):
    return cv2.GaussianBlur(x, (0, 0), sigma)

def night(index):
    scene = SCENES[index]
    art = np.asarray(Image.open(DIST / f'campus{index}.webp').convert('RGBA')).astype(np.float32) / 255
    rgb, alpha = art[..., :3], art[..., 3]
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)  # hue 0-360
    hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    linear = rgb ** 2.2
    grey = linear @ np.array([.2126, .7152, .0722], np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    glass = np.zeros((H, W), np.float32)
    for power, poly in scene['glass']:
        glass = np.maximum(glass, region(poly) * power)
    for x, y, r in scene.get('rounds', []):
        m = np.zeros((H, W), np.float32)
        cv2.circle(m, (x, y), r, 1, -1, cv2.LINE_AA)
        glass = np.maximum(glass, m)
    # Leaves in front of a window stay dark. Reflected leaves are part of it.
    front = np.zeros((H, W), np.float32)
    leaf = ((hue > 42) & (hue < 115) & (val > .20) & (sat > .22)) | ((hue < 42) & (sat > .74) & (val > .5))
    if index in (2, 3, 4):  # trunks and shaded leaves of the green trees
        leaf |= blur(leaf.astype(np.float32), 5) > .42
    for cx, cy, rx, ry in scene.get('crowns', []):
        front = np.maximum(front, (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1) * leaf)
    timber = (hue > 12) & (hue < 38) & (sat > .52) & (val > .38) if index == 3 else np.zeros_like(front)
    glass = glass * (1 - blur(front.astype(np.float32), 1.2)) * (1 - blur(timber.astype(np.float32), 1) * .82)

    # Mullions are dark and neutral, so they survive as crisp silhouettes.
    local = val / (blur(val, 9) + .03)
    pane = smooth(.10, .27, val + .28 * sat) * (.16 + .84 * smooth(.48, .92, local))
    detail = blur(grey, 1.0) ** .5
    rooms = .86 + .14 * np.sin(xx / 47 + index) * np.sin(yy / 61 + 2)
    fall = np.stack([np.full_like(grey, 1.0), .50 + .11 * detail, .10 + .14 * detail], -1)
    lit = (glass * pane * rooms * (.10 + .92 * detail))[..., None] * fall
    # Interior lighting that is already in the photograph keeps its own shape.
    warm = ((hue > 20) & (hue < 60)) * smooth(.45, .8, val) * (glass > .1)
    lit += (linear * np.array([1, .8, .5]) * warm[..., None]) * .55

    dusk = (linear * .80 + grey[..., None] * .20) * np.array([.150, .185, .285], np.float32)
    # A last trace of sky on upward-facing and high surfaces.
    dusk *= (1.18 - .30 * yy / H)[..., None]

    wash = np.zeros((H, W), np.float32)
    for power, poly in scene.get('wash', []):
        wash = np.maximum(wash, region(poly, 7) * power)
    # Landscape lights graze the lower walls and planting.
    grazing = smooth(430, 900, yy) * (.55 + .45 * np.sin(xx / 78 + index * 1.7) ** 2) * .17
    washed = linear * ((wash * .55 + grazing) * (1 - glass))[..., None] * np.array([1.0, .72, .42], np.float32)

    signs = np.zeros_like(linear)
    for poly, _ in scene.get('sign', []):
        letters = region(poly) * smooth(.50, .72, val) * ((sat < .16) | ((hue > 185) & (hue < 215) & (sat > .5)))
        signs += linear * letters[..., None] * .82
    lamps = np.zeros((H, W), np.float32)
    for x, y in scene.get('lamps', []):
        lamps += np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * 7 ** 2)) * .8
        lamps += np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * 26 ** 2)) * .14
    lamp = lamps[..., None] * np.array([1.0, .74, .38], np.float32)

    glow = lit + signs * .5 + lamp * .4
    bloom = blur(glow.astype(np.float32), 5) * .07 + blur(glow.astype(np.float32), 26) * .07
    out = dusk + washed + lit + signs + lamp + bloom
    out = 1 - np.exp(-out * 1.45)  # filmic shoulder
    out = np.clip(out, 0, 1) ** (1 / 2.2)
    # Drop dust left in the transparent margin by the original cut-out.
    a = np.where(alpha < .035, 0, alpha)
    return Image.fromarray((np.dstack([out, a]) * 255 + .5).astype(np.uint8), 'RGBA')

def ramp(stops, n):
    pos = [s[0] for s in stops]
    rgb = np.array([[int(s[1][i:i + 2], 16) for i in (1, 3, 5)] for s in stops], np.float32)
    x = np.linspace(0, 1, n)
    return np.stack([np.interp(x, pos, rgb[:, k]) for k in range(3)], -1).astype(np.float32)

def skyline(dark):
    """A hazy waterfront city, far enough away to stay behind the buildings."""
    rng = np.random.default_rng(2027)
    w, h, line = 1672, 941, 545
    img = np.zeros((h, w, 3), np.float32)
    if dark:
        sky = [(0, '#050916'), (.45, '#0c1530'), (.76, '#1f2344'), (.92, '#463548'), (1, '#6d4c46')]
        layers = [('#35304a', 150, 5, .30), ('#1f2340', 112, 3, .62), ('#12182e', 74, 2, 1)]
    else:
        sky = [(0, '#a9bfe0'), (.42, '#cbd5ea'), (.72, '#efe2da'), (.9, '#fbdfb8'), (1, '#fbd5a0')]
        layers = [('#e9cfb4', 150, 5, 0), ('#d3bfb4', 112, 3, .25), ('#b5abb2', 74, 2, .5)]
    img[:line] = ramp(sky, line)[:, None]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    if dark:
        for _ in range(230):
            x, y = rng.integers(4, w - 4), int(rng.random() ** 1.5 * 360) + 3
            img[y, x] += rng.uniform(30, 150)
        img[:line] = cv2.GaussianBlur(img, (0, 0), .6)[:line]
    for hexa, tall, soft, lights in layers:
        colour = np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
        mask, lamps = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
        x = -20
        while x < w:
            bw = int(rng.integers(13, 40))
            # Lower in the middle, where the selected building stands.
            shape = .42 + .58 * abs((x + bw / 2) / w - .5) * 2
            bh = int(tall * shape * (.34 + .8 * rng.random() ** 1.7))
            mask[line - bh:line, max(0, x):max(0, x + bw)] = 1
            if rng.random() < .22:
                mask[line - bh - int(rng.integers(8, 26)):line - bh, max(0, x + bw // 2 - 1):max(0, x + bw // 2 + 1)] = 1
            if rng.random() < .35 and bw > 28:
                mask[line - bh - 9:line - bh, max(0, x + 7):max(0, x + bw - 7)] = 1
            for wy in range(line - bh + 6, line - 4, 7):
                for wx in range(max(1, x + 4), min(w - 2, x + bw - 4), 6):
                    if rng.random() < .30:
                        lamps[wy:wy + 2, wx:wx + 2] = rng.uniform(.35, 1)
            x += bw + int(rng.integers(-6, 9))
        mask = cv2.GaussianBlur(mask, (0, 0), 1.1 + soft * .55)
        lamps = cv2.GaussianBlur(lamps, (0, 0), 1.25 + soft * .2) * mask * 1.9
        haze = np.clip((line - yy) / tall, 0, 1)[..., None] * .35 + .65
        img = img * (1 - mask[..., None] * haze) + colour * mask[..., None] * haze
        img += lamps[..., None] * np.array([255, 196, 118], np.float32) * lights * (1 if dark else .5)
    # Still water: the city again, stretched and softened, fading to the footer.
    depth = h - line
    src = line - 1 - (np.arange(depth) * .82).astype(int)
    mirror = cv2.GaussianBlur(img[np.clip(src, 0, line - 1)], (0, 0), sigmaX=5, sigmaY=13)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (depth, w)).astype(np.float32), (0, 0), sigmaX=34, sigmaY=1.1)
    ripple = 1 + grain * .34 * np.linspace(1, .12, depth)[:, None]
    base = ramp([(0, '#33304a'), (.35, '#141a30'), (1, '#0a0f20')] if dark else
                [(0, '#f3dcc0'), (.35, '#f3ebe2'), (1, '#f8f5f0')], depth)[:, None]
    mix = np.linspace(.72, 0, depth)[:, None, None] ** 1.35
    img[line:] = (mirror * mix + base * (1 - mix)) * ripple[..., None]
    glow = np.exp(-((yy - line) / 60) ** 2)[..., None]
    img += glow * (np.array([64, 38, 14]) if dark else np.array([20, 12, 0]))
    img += rng.normal(0, .9, (h, w, 1))  # dither, so gradients never band
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB')

def main():
    args = argparse.ArgumentParser()
    args.add_argument('--only', default='0,1,2,3,4,5,sky')
    for item in args.parse_args().only.split(','):
        if item == 'sky':
            for name in ('light', 'dark'):
                skyline(name == 'dark').save(DIST / f'newyear/{name}.webp', quality=84, method=6)
            continue
        image = night(int(item))
        image.save(DIST / f'night/{item}.webp', quality=84, alpha_quality=92, method=6)
        size = Image.open(DIST / f'thumbs/{item}.webp').size
        image.resize(size, Image.LANCZOS).save(DIST / f'night/thumbs/{item}.webp', quality=84, method=6)

if __name__ == '__main__':
    main()
