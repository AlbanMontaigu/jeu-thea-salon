#!/usr/bin/env python3
"""Prépare les images peintes (Gemini, art-src/ → art/).

Usage : python3 tools/peint.py [fonds] [outils] [clients]   (sans argument : tout)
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


os.makedirs(OUT, exist_ok=True)
todo = sys.argv[1:] or ['fonds', 'outils', 'clients']
for t in todo: globals()[t]()
