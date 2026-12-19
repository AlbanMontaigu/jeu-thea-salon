#!/usr/bin/env python3
"""Prépare les images peintes (Gemini, art-src/ → art/).

Usage : python3 tools/peint.py [fonds] [outils] [clients] [ouvre]   (sans argument : tout)
- fonds   : art-src/bg-l.png, bg-p.png → art/bg-l.webp, bg-p.webp
- outils  : art-src/outils.png (planche 4×4 sur blanc) → art/<outil>.webp (tools/cutout.py)
- clients : art-src/<client>.png (planche : 3 fois le même client, 3 expressions) → art/<client>-<expr>.webp,
            les trois recadrées sur la même boîte et recalées entre elles (elles se superposent au pixel près),
            et écrit les proportions dans art-src/clients.json (recopiées à la main dans content.js CLIENTS.<id>.ar).
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'art-src'), os.path.join(ROOT, 'art')
EXPR = ['grimace', 'content', 'ravi']
CLIENTS = ['fille', 'papa', 'mamie', 'ours']
OUTILS = ['brosse', 'brosse-pate', 'tube', 'verre', 'spray', 'peigne', 'gant', 'ciseaux',
          'levres-rose', 'levres-rouge', 'levres-violet', 'blush', 'noeud-rose', 'noeud-rouge', 'noeud-violet', 'miroir']


def fonds():
    for n, w in (('bg-l', 1920), ('bg-p', 1280)):
        im = Image.open(os.path.join(SRC, n + '.png')).convert('RGB')
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, n + '.webp'), quality=82, method=6); print(n, im.size)


def outils():
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'cutout.py'), os.path.join(SRC, 'outils.png'), '4', '4', OUT, *OUTILS, '--max', '360'], check=True)


def fond_mask(a):
    """premier plan = tout ce qui n'est pas le blanc relié aux bords"""
    white = (a.min(2) >= 232) & (a.max(2) - a.min(2) <= 16)
    m = Image.fromarray(np.pad(white, 2, constant_values=True).astype(np.uint8) * 255).copy()
    ImageDraw.floodfill(m, (0, 0), 128)
    return ~(np.asarray(m)[2:-2, 2:-2] == 128)


def clients():
    info = {}
    for c in CLIENTS:
        im = Image.open(os.path.join(SRC, c + '.png')).convert('RGB')
        a = np.asarray(im).copy()
        H, W = a.shape[:2]
        # traits de séparation (fins, sur toute la hauteur) : passés en blanc
        dark = a.max(2) < 200
        for x in range(W):
            if dark[:, x].mean() > .8: a[:, x] = 255
        cw = W // 3
        cols = [a[:, i * cw:(i + 1) * cw] for i in range(3)]
        masks = [fond_mask(x) for x in cols]
        # recalage des colonnes 2 et 3 sur la 1re (décalage entier qui superpose au mieux les silhouettes)
        s = 4; ref = masks[0][::s, ::s]
        shifts = [(0, 0)]
        for m in masks[1:]:
            sm = m[::s, ::s]; best = None
            for dy in range(-32, 33):
                for dx in range(-32, 33):
                    d = np.logical_xor(ref, np.roll(np.roll(sm, dy, 0), dx, 1)).sum()
                    if best is None or d < best[0]: best = (d, dy * s, dx * s)
            shifts.append((best[1], best[2]))
        cols = [np.roll(np.roll(x, dy, 0), dx, 1) for x, (dy, dx) in zip(cols, shifts)]
        masks = [np.roll(np.roll(m, dy, 0), dx, 1) for m, (dy, dx) in zip(masks, shifts)]
        # morceaux principaux seulement (la plus grande tache de chaque colonne) et boîte commune
        u = masks[0] | masks[1] | masks[2]
        ys, xs = np.nonzero(u)
        x0, x1, y0, y1 = max(0, xs.min() - 4), min(cw, xs.max() + 5), max(0, ys.min() - 4), min(H, ys.max() + 5)
        h = 1100
        for e, x, m in zip(EXPR, cols, masks):
            alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
            rgba = Image.fromarray(x).convert('RGBA'); rgba.putalpha(alpha)
            spr = rgba.crop((x0, y0, x1, y1))
            spr = spr.resize((round(spr.width * h / spr.height), h), Image.LANCZOS) if spr.height > h else spr
            spr.save(os.path.join(OUT, f'{c}-{e}.webp'), quality=86, method=6)
        info[c] = {'w': spr.width, 'h': spr.height, 'ar': round(spr.width / spr.height, 4), 'recalage': shifts}
        print(c, spr.size, 'recalage', shifts)
    json.dump(info, open(os.path.join(SRC, 'clients.json'), 'w'), indent=1)


# bouche ouverte (« aaah » chez le dentiste) : art-src/ouvre/<client>-1.png = la grimace retouchée par Gemini
# (même image, seule la bouche change). On la recale sur la grimace (échelle + décalage qui superposent le haut du visage)
# et on ne colle que la bouche (ellipse floutée) → art/<client>-ouvre.webp se superpose au pixel près aux 3 autres.
DENTS = {'fille': [54.5, 33, 15, 4.5], 'papa': [49.5, 39, 17, 5], 'mamie': [50.5, 37, 19, 4.5], 'ours': [50.5, 45.7, 19, 4]}


def _gray(im, w, h):
    return np.asarray(im.convert('L').resize((w, h), Image.LANCZOS), dtype=np.float32)


def _ssd_best(G, T):
    """position (y, x) où T colle le mieux dans G (somme des carrés, par FFT), et le score normalisé"""
    gh, gw = G.shape; th, tw = T.shape
    if gh < th or gw < tw: return None
    F = np.fft.rfft2(G); K = np.fft.rfft2(T[::-1, ::-1], s=G.shape)
    corr = np.fft.irfft2(F * K, s=G.shape)[th - 1:, tw - 1:]
    c2 = np.cumsum(np.cumsum(np.pad(G * G, ((1, 0), (1, 0))), 0), 1)
    win = c2[th:, tw:] - c2[:-th, tw:] - c2[th:, :-tw] + c2[:-th, :-tw]
    ssd = win - 2 * corr + (T * T).sum()
    y, x = np.unravel_index(np.argmin(ssd), ssd.shape)
    return y, x, ssd[y, x] / T.size


def ouvre():
    for c, (cx, cy, dw, dh) in DENTS.items():
        ref = Image.open(os.path.join(OUT, f'{c}-grimace.webp')).convert('RGBA'); W, H = ref.size
        bg = Image.new('RGBA', ref.size, 'white'); bg.alpha_composite(ref); refrgb = bg.convert('RGB')
        gen = Image.open(os.path.join(SRC, 'ouvre', f'{c}-1.png')).convert('RGB')
        # modèle : le haut du visage (yeux, nez), au-dessus de la bouche
        y0, y1, x0, x1 = (cy - 24) / 100 * H, (cy - 4) / 100 * H, .22 * W, .78 * W
        d, best = 4, None
        R = _gray(refrgb, W // d, H // d); T = R[int(y0 / d):int(y1 / d), int(x0 / d):int(x1 / d)]
        for s in np.arange(.25, .8, .005):
            G = _gray(gen, round(gen.width * s / d), round(gen.height * s / d)); r = _ssd_best(G, T)
            if r and (best is None or r[2] < best[0]): best = (r[2], s, r[0] * d - y0, r[1] * d - x0)
        _, s, oy, ox = best
        # affinage à pleine taille
        T = _gray(refrgb, W, H)[int(y0):int(y1), int(x0):int(x1)]; fin = None
        for s2 in np.arange(s - .006, s + .006, .0005):
            G = _gray(gen, round(gen.width * s2), round(gen.height * s2)); r = _ssd_best(G, T)
            if r and (fin is None or r[2] < fin[0]): fin = (r[2], s2, r[0] - y0, r[1] - x0)
        _, s, oy, ox = fin
        g = gen.resize((round(gen.width * s), round(gen.height * s)), Image.LANCZOS)
        al = Image.new('RGB', ref.size, 'white'); al.paste(g, (-int(round(ox)), -int(round(oy))))
        # la bouche seule (plus haute que les dents serrées : elle s'ouvre vers le bas)
        m = Image.new('L', ref.size, 0); mcx, mcy = cx / 100 * W, (cy + dh * .9) / 100 * H
        rx, ry = dw * .75 / 100 * W, dh * 2.6 / 100 * H
        ImageDraw.Draw(m).ellipse((mcx - rx, mcy - ry, mcx + rx, mcy + ry), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(rx * .12))
        out = ref.copy(); rgb = Image.composite(al, ref.convert('RGB'), m).convert('RGBA'); rgb.putalpha(ref.getchannel('A'))
        rgb.save(os.path.join(OUT, f'{c}-ouvre.webp'), quality=86, method=6)
        print(c, 'échelle %.4f décalage %d,%d écart %.1f' % (s, ox, oy, fin[0]))


os.makedirs(OUT, exist_ok=True)
todo = sys.argv[1:] or ['fonds', 'outils', 'clients', 'ouvre']
for t in todo: globals()[t]()
