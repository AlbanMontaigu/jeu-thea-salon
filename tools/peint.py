#!/usr/bin/env python3
"""Prépare les images peintes (Gemini, art-src/ → art/).

Usage : python3 tools/peint.py [fonds] [outils] [clients] [ouvre] [coupes] [visages] [beaute] [homme] [emmele] [rayons] [coiffer] [--only maman,garcon]
        (sans étape : tout ; --only : seulement ces clients pour clients, ouvre, coupes, visages, emmele : les autres images ne sont pas réécrites)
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
if not os.path.isdir(SRC): SRC = os.path.expanduser('~/thea-jeux/jeu-thea-salon/art-src')   # art-src/ n'est pas versionné (worktree)
EXPR = ['grimace', 'content', 'ravi']
CLIENTS = ['fille', 'papa', 'mamie', 'ours', 'maman', 'garcon', 'papi', 'lion', 'mamie2', 'maman2']
ONLY = None   # --only a,b : seulement ces clients
mien = lambda c: ONLY is None or c in ONLY


def _json(nom, info):
    """fusionne dans art-src/<nom> (avec --only, les autres clients gardent leurs valeurs)"""
    f = os.path.join(SRC, nom); old = json.load(open(f)) if os.path.exists(f) else {}
    old.update(info); json.dump(old, open(f, 'w'), indent=1)
OUTILS = ['brosse', 'brosse-pate', 'tube', 'verre', 'spray', 'peigne', 'gant', 'ciseaux',
          'levres-rose', 'levres-rouge', 'levres-violet', '-', 'noeud-rose', '-', '-', '-']   # miroir : plus utilisé (24/12/2026)


def fonds():
    for n, w in (('bg-l', 1920), ('bg-p', 1280)):
        im = Image.open(os.path.join(SRC, n + '.png')).convert('RGB')
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, n + '.webp'), quality=82, method=6); print(n, im.size)


def outils():
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'cutout.py'), os.path.join(SRC, 'outils.png'), '4', '4', OUT, *OUTILS, '--max', '360'], check=True)


# fond de la planche : blanc par défaut ; vert uni (chroma) pour un client aux cheveux blancs (papi : blanc sur blanc = trous)
FOND = {'papi': 'vert'}
# bord décontaminé (25/12/2026, liseré blanc autour des cheveux noirs de la maman) : sur BORD px depuis le fond, la couleur
# est remplacée par celle de l'intérieur voisin (plus de mélange avec le blanc ou le vert de la planche) ; 0 = comme avant
BORD = {'maman': 4, 'papi': 4, 'lion': 3, 'mamie2': 6, 'maman2': 4}
ENCLAVES = {'maman'}
JOURS = {'maman2'}   # cheveux clairs et mèches fines : le fond blanc pris entre les mèches devient transparent (le décor se voit au travers)
BOITE = {'maman2': (22, 28, 701, 724)}   # cadre imposé dans une colonne de la planche (portrait validé par Alban, 25/12/2026 : 679 × 696, les repères de content.js ne bougent pas)
fond_rgb = lambda c: (0, 177, 64) if FOND.get(c) == 'vert' else 'white'


def fond_mask(a, c=None):
    """premier plan = tout ce qui n'est pas le fond (blanc, ou vert pour FOND[c]) relié aux bords"""
    a = a[..., :3].astype(np.int16)
    if FOND.get(c) == 'vert': white = (a[..., 1] > 100) & (a[..., 1] - np.maximum(a[..., 0], a[..., 2]) > 40)
    else: white = (a.min(2) >= 232) & (a.max(2) - a.min(2) <= 16)
    m = Image.fromarray(np.pad(white, 2, constant_values=True).astype(np.uint8) * 255).copy()
    ImageDraw.floodfill(m, (0, 0), 128)
    return ~(np.asarray(m)[2:-2, 2:-2] == 128)


def propre(c, rgba):
    """bord décontaminé (BORD[c]) et, sur fond vert, plus de reflet vert (rien de vert chez ce client) : RGBA uint8 → RGBA uint8"""
    n = BORD.get(c, 0); a = np.array(rgba, dtype=np.float32)
    if FOND.get(c) == 'vert': a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 6)
    if c in ENCLAVES:   # petits restes de fond blanc pris entre les boucles noires, près du bord : couleur des cheveux voisins
        fg = Image.fromarray(((a[..., 3] > 8) * 255).astype(np.uint8))
        bord = np.asarray(fg.filter(ImageFilter.MinFilter(41))) == 0; bord[int(a.shape[0] * .6):] = False
        mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
        blanc = Image.fromarray((((a[..., 3] > 8) & bord & (mn > 110) & (mx - mn < 34)) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
        blanc = (np.asarray(blanc) > 0) & bord & (mx - mn < 60)
        noir = (a[..., 3] > 200) & (mx < 90)
        for y, x in zip(*np.nonzero(blanc)):
            y0, x0 = max(0, y - 14), max(0, x - 14); v = noir[y0:y + 15, x0:x + 15]
            if v.sum() > 20: a[y, x, :3] = a[y0:y + 15, x0:x + 15, :3][v].mean(0)
    if c in JOURS:
        fg = Image.fromarray(((a[..., 3] > 8) * 255).astype(np.uint8))
        bord = np.asarray(fg.filter(ImageFilter.MinFilter(61))) == 0; bord[int(a.shape[0] * .6):] = False   # jamais le col blanc ni les dents
        mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
        blanc = Image.fromarray(((bord & (mn > 205) & (mx - mn < 40)) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
        pres = (np.asarray(blanc) > 0) & bord & (mx - mn < 75)
        a[..., 3] = np.where(pres, a[..., 3] * np.clip((205 - mn) / 70, 0, 1), a[..., 3])
    if n:
        fg = Image.fromarray(((a[..., 3] > 8) * 255).astype(np.uint8))
        coeur = np.asarray(fg.filter(ImageFilter.MinFilter(2 * n + 1))).astype(np.float32) / 255
        bande = (a[..., 3] > 8) & (coeur < .5)
        def flou(x):   # flou en boîte ×3 (≈ gaussien), en flottants (Pillow ne floute pas le mode F)
            r = max(1, round(n * 1.5))
            for ax in (0, 1):
                for _ in range(3):
                    c2 = np.cumsum(np.pad(x, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'), ax)
                    x = (np.take(c2, range(2 * r + 1, c2.shape[ax]), ax) - np.take(c2, range(0, c2.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
            return x
        w = flou(coeur)
        for k in range(3):
            v = flou(a[..., k] * coeur) / np.maximum(w, 1e-4)
            a[..., k] = np.where(bande & (w > .02), v, a[..., k])
    return np.clip(a, 0, 255).astype(np.uint8)


def clients():
    info = {}
    for c in filter(mien, CLIENTS):
        im = Image.open(os.path.join(SRC, c + '.png')).convert('RGB')
        a = np.asarray(im).copy()
        H, W = a.shape[:2]
        # traits de séparation (fins, sur toute la hauteur) : passés en blanc
        dark = a.max(2) < 200
        for x in range(W if FOND.get(c) != 'vert' else 0):   # (pas sur fond vert : tout serait « sombre »)
            if dark[:, x].mean() > .8: a[:, x] = 255
        cw = W // 3
        cols = [a[:, i * cw:(i + 1) * cw] for i in range(3)]
        masks = [fond_mask(x, c) for x in cols]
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
        if c in BOITE: x0, y0, x1, y1 = BOITE[c]
        h = 1100
        for e, x, m in zip(EXPR, cols, masks):
            alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
            rgba = Image.fromarray(x).convert('RGBA'); rgba.putalpha(alpha); rgba = Image.fromarray(propre(c, rgba), 'RGBA')
            spr = rgba.crop((x0, y0, x1, y1))
            spr = spr.resize((round(spr.width * h / spr.height), h), Image.LANCZOS) if spr.height > h else spr
            spr.save(os.path.join(OUT, f'{c}-{e}.webp'), quality=86, method=6)
        info[c] = {'w': spr.width, 'h': spr.height, 'ar': round(spr.width / spr.height, 4), 'recalage': shifts}
        print(c, spr.size, 'recalage', shifts)
    _json('clients.json', info)


# bouche ouverte (« aaah » chez le dentiste) : art-src/ouvre/<client>-1.png = la grimace retouchée par Gemini
# (même image, seule la bouche change). On la recale sur la grimace (échelle + décalage qui superposent le haut du visage)
# et on ne colle que la bouche (ellipse floutée) → art/<client>-ouvre.webp se superpose au pixel près aux 3 autres.
DENTS = {'fille': [54.5, 33, 15, 4.5], 'papa': [49.5, 39, 17, 5], 'mamie': [50.5, 37, 19, 4.5], 'ours': [50.5, 45.7, 19, 4],
         'maman': [52.5, 45.3, 15, 4.5], 'garcon': [52, 50, 16, 5], 'papi': [51.5, 46, 22, 5], 'lion': [50, 52.5, 20, 5.5], 'mamie2': [50, 58.3, 20, 5], 'maman2': [47.5, 63.5, 20, 4.5]}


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
        if not mien(c): continue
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


# ====== Coiffures (art-src/coupes/<client>-<coupe>-1.png = l'image « content » repeinte par Gemini, seuls les cheveux changent) ======
# On la recale sur art/<client>-content.webp (échelle + décalage qui superposent le visage) et on l'écrit sur une toile
# plus haute (HAUT = 14 % de la hauteur au-dessus de la tête, pour un chignon, une banane) et plus large (COTE = 10 % de la largeur
# de chaque côté, pour des couettes) : art/<client>-coupe-<coupe>.webp. Le masque des cheveux ne garde que la largeur du client.
# Le visage de chaque expression (ellipse floutée) se pose ensuite dessus : art/<client>-<expr>-v.webp (VISAGE).
# Avec : le masque des cheveux (art/<client>-cheveux-<coupe>.webp, pour la teinture) et la vignette (art/<client>-v-<coupe>.webp).
HAUT = .14
COTE = .1
COUPES = {'fille': ['couettes', 'chignon', 'tresse'], 'mamie': ['longs', 'tresse', 'couettes'],
          'papa': ['banane', 'pics', 'boucles'], 'ours': ['houppette', 'couettes', 'frange'],
          'maman': ['chignon', 'tresse', 'courte'], 'garcon': ['pics', 'banane', 'boucles'],
          'papi': ['raie', 'longs', 'boucles'], 'lion': ['lisse', 'crete', 'nattes'], 'mamie2': ['chignon', 'boucles', 'tresse'],
          'maman2': ['chignon', 'boucles', 'tresse']}
VISAGE = {'fille': [54.5, 27, 16.5, 12.5], 'papa': [50, 32, 15.5, 12], 'mamie': [50.5, 31, 16.5, 10.5], 'ours': [50, 39.5, 19, 10.5],
          'maman': [52.5, 37.5, 17, 18], 'garcon': [51.8, 41, 19, 17.5], 'papi': [52, 35, 18, 17], 'lion': [50, 43, 22, 19], 'mamie2': [50.5, 48, 21, 20], 'maman2': [48, 50, 21, 21]}


SOURCILS = {'maman': [[44, 25.5, 7, 6.5], [61, 25.5, 7, 6.5]],   # sourcils et cils ; + les oreilles du garçon (ombres orangées)
            'garcon': [[40.3, 27.5, 7.5, 4.5], [62.5, 27.5, 7.5, 4.5], [27.5, 46, 4, 7], [75.5, 46, 4, 7]],
            'papi': [[42, 21, 8, 4.5], [61, 21, 8, 4.5]], 'lion': [[38, 28.5, 7, 3], [62, 28.5, 7, 3]],
            'mamie2': [[41, 33, 8, 3], [60.5, 33, 8, 3]],
            'maman2': [[36, 37.5, 7, 2.5], [59.5, 37.5, 7, 2.5], [72, 51, 2.5, 5.5], [48, 76, 10, 3], [48, 66, 17, 12]]}   # la maman aux cheveux miel : sourcils bruns, oreille droite, ombre sous le menton   # la mamie aux lunettes bordeaux : sourcils fins châtains   # papi : sourcils blancs


BOUCHE_TROUS = {'lion': 9}
BARBE = {'papi': [51, 34, 25]}   # la barbe : sous y = 34 % et à moins de 25 % du milieu x = 51 %, les poils blancs ne sont pas des cheveux


def _hsv(a):
    rgb = a[..., :3].astype(np.float32) / 255
    mx, mn = rgb.max(-1), rgb.min(-1); v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, s, v


def cheveux_mask(c, a):
    """les cheveux (ou la fourrure) d'une image RGBA : par couleur, nettoyé"""
    h, s, v = _hsv(a); al = a[..., 3] > 128
    if c == 'fille': m = (h < 40) & (s > .3) & (v < .74) & (v > .12)
    elif c == 'papa': m = (h < 40) & (s > .25) & (v < .42)
    elif c == 'mamie': m = (s < .085) & (v > .55)
    elif c == 'maman': m = ((v < .3) | ((v < .6) & (s < .4))) & ~((h > 300) & (s > .15) & (v > .45)) & ~((h > 190) & (h < 250) & (s > .2))   # cheveux noirs et leurs reflets gris (pas l'ombre rose du fauteuil, ni le bleu de la cape)
    elif c == 'garcon': m = (h > 6) & (h < 34) & (s > .55) & (v > .3)   # roux
    elif c == 'papi': m = (s < .14) & (v > .55)   # cheveux blancs (la barbe blanche est retirée plus bas)
    elif c == 'lion': m = (h > 8) & (h < 31) & (s > .55) & (v > .35)   # crinière orange et ses reflets (le visage, les oreilles sont plus jaunes)
    elif c == 'mamie2': m = (((v < .72) & (s < .46) & (h > 5) & (h < 50)) | ((s < .2) & (v < .85) & (v > .2))) & (v > .1)   # châtain grisonnant et la mèche claire (pas la peau, plus claire ; ni les lunettes bordeaux)
    elif c == 'maman2': m = (((v < .55) & (s > .25) & (h < 40)) | ((h > 8) & (h < 45) & (s > .5) & (v > .3) & (v < .92))) & (v > .06)   # racines châtain foncé et pointes miel, plus saturées que la peau (ni le fauteuil rose, ni la cape)
    else: m = ((h > 18) & (h < 45) & (s > .42) & (v > .35))
    m &= al
    # pas les yeux ni les joues : le cœur du visage (VISAGE) n'est jamais « cheveux »
    H, W = m.shape; top = H - round(H / (1 + HAUT)); cx, cy, rx, ry = VISAGE[c]; Hc = H - top
    yy, xx = np.mgrid[0:H, 0:W]
    m &= ((xx - cx / 100 * W) / (rx * .85 / 100 * W)) ** 2 + ((yy - top - cy / 100 * Hc) / (ry * .75 / 100 * Hc)) ** 2 > 1
    if c in BARBE:   # la barbe blanche n'est pas des cheveux (les cheveux longs, sur les côtés, restent)
        bx, by, bw = BARBE[c]; m &= ~(((yy - top) / Hc * 100 > by) & (np.abs(xx / W * 100 - bx) < bw))
    for sx, sy, srx, sry in SOURCILS.get(c, []):   # sourcils de la même couleur que les cheveux
        m &= ((xx - sx / 100 * W) / (srx / 100 * W)) ** 2 + ((yy - top - sy / 100 * Hc) / (sry / 100 * Hc)) ** 2 > 1
    im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    if c in BOUCHE_TROUS: im = im.filter(ImageFilter.MaxFilter(BOUCHE_TROUS[c])).filter(ImageFilter.MinFilter(BOUCHE_TROUS[c]))   # reflets clairs des touffes : pas de trous
    return im.filter(ImageFilter.GaussianBlur(1.5))


def _aligne(c, gen, W, H):
    """échelle et décalage de gen (Gemini) qui superposent son visage à celui de art/<c>-content.webp"""
    ref = Image.open(os.path.join(OUT, f'{c}-content.webp')).convert('RGBA')
    bg = Image.new('RGBA', ref.size, 'white'); bg.alpha_composite(ref); refrgb = bg.convert('RGB')
    cx, cy, rx, ry = VISAGE[c]
    y0, y1, x0, x1 = (cy - ry * .8) / 100 * H, (cy + ry * .9) / 100 * H, (cx - rx * .9) / 100 * W, (cx + rx * .9) / 100 * W
    d, best = 4, None
    T = _gray(refrgb, W // d, H // d)[int(y0 / d):int(y1 / d), int(x0 / d):int(x1 / d)]
    s0 = W * (1 + 2 * .1) / gen.width
    for s in np.arange(s0 * .7, s0 * 1.5, s0 * .01):
        G = _gray(gen, round(gen.width * s / d), round(gen.height * s / d)); r = _ssd_best(G, T)
        if r and (best is None or r[2] < best[0]): best = (r[2], s)
    s = best[1]; T = _gray(refrgb, W, H)[int(y0):int(y1), int(x0):int(x1)]; fin = None
    for s2 in np.arange(s - s0 * .012, s + s0 * .012, s0 * .001):
        G = _gray(gen, round(gen.width * s2), round(gen.height * s2)); r = _ssd_best(G, T)
        if r and (fin is None or r[2] < fin[0]): fin = (r[2], s2, r[0] - y0, r[1] - x0)
    return fin


def coupes():
    info = {}
    for c, lst in COUPES.items():
        if not mien(c): continue
        ref = Image.open(os.path.join(OUT, f'{c}-content.webp')).convert('RGBA'); W, H = ref.size; top = round(H * HAUT); S = round(W * COTE)
        info[c] = {}
        for k in ['base'] + lst:
            if k == 'base':
                out = Image.new('RGBA', (W + 2 * S, H + top), (0, 0, 0, 0)); out.alpha_composite(ref, (S, top))
            else:
                gen = Image.open(os.path.join(SRC, 'coupes', f'{c}-{k}-1.png')).convert('RGB')
                e, s, oy, ox = _aligne(c, gen, W, H)
                g = gen.resize((round(gen.width * s), round(gen.height * s)), Image.LANCZOS)
                can = Image.new('RGB', (W + 2 * S, H + top), fond_rgb(c)); can.paste(g, (S - int(round(ox)), top - int(round(oy))))
                a = np.asarray(can)
                al = Image.fromarray((fond_mask(a, c) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
                out = can.convert('RGBA'); out.putalpha(al); out = Image.fromarray(propre(c, out), 'RGBA')
                out.save(os.path.join(OUT, f'{c}-coupe-{k}.webp'), quality=80, method=6)
                info[c][k] = {'echelle': round(s, 4), 'ecart': round(float(e), 1)}
                print(c, k, 'écart %.1f' % e)
            a = np.asarray(out)[:, S:S + W]
            m = cheveux_mask(c, a)
            mm = m.resize((W // 3, (H + top) // 3), Image.LANCZOS)
            ma = Image.new('LA', mm.size, (0, 0)); ma.putalpha(mm)
            ma.convert('RGBA').save(os.path.join(OUT, f'{c}-cheveux-{k}.webp'), quality=70, method=6)
            # vignette : la tête (carré au-dessus du menton)
            vx, vy, vrx, vry = VISAGE[c]
            side = W * vrx / 100 * 3.3; cxp = S + W * vx / 100; cyp = top + H * (vy - vry * .6) / 100
            box = (int(cxp - side / 2), int(cyp - side * .55), int(cxp + side / 2), int(cyp + side * .45))
            v = Image.new('RGBA', (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0)); v.alpha_composite(out.crop(box) if box[1] >= 0 else out.crop(box))
            v.thumbnail((180, 180), Image.LANCZOS); v.save(os.path.join(OUT, f'{c}-v-{k}.webp'), quality=82, method=6)
    _json('coupes.json', info)


def visages():
    for c, (cx, cy, rx, ry) in VISAGE.items():
        if not mien(c): continue
        for e in EXPR + ['ouvre']:
            im = Image.open(os.path.join(OUT, f'{c}-{e}.webp')).convert('RGBA'); W, H = im.size
            x0, x1, y0, y1 = [round(v) for v in ((cx - rx) / 100 * W, (cx + rx) / 100 * W, (cy - ry) / 100 * H, (cy + ry) / 100 * H)]
            m = Image.new('L', (x1 - x0, y1 - y0), 0); f = (x1 - x0) * .1
            ImageDraw.Draw(m).ellipse((f, f, x1 - x0 - f, y1 - y0 - f), fill=255)
            m = m.filter(ImageFilter.GaussianBlur(f * .55))
            p = im.crop((x0, y0, x1, y1)); a = np.minimum(np.asarray(p.getchannel('A')), np.asarray(m)); p.putalpha(Image.fromarray(a))
            p.save(os.path.join(OUT, f'{c}-{e}-v.webp'), quality=84, method=6)
        print(c, 'visages', x1 - x0, y1 - y0)


# outils de beauté : art-src/beaute-a.png (4×4) et beaute-b.png (4×2), planches Gemini sur blanc
BEAUTE_A = ['secheur', 'fer', '-', '-', '-', '-', 'barrette', 'fleur',
            'couronne', 'palette', 'pinceau', 'gros-pinceau', 'mascara', 'coton', 'boucles', 'collier']
# le barbier et les accessoires d'homme : art-src/homme.png (4×3, gpt-img.py, 19/12/2026) ; le peigne à barbe (dernière case) n'est pas utilisé
HOMME = ['blaireau', 'bol', 'rasoir', 'serviette', 'cire', 'apres', 'gel', 'chapeau', 'casquette', 'cravate', 'lunettes-noires', '-']
BEAUTE_B = ['lunettes', 'papillon', 'tampon-etoile', 'tampon-coeur', 'tampon-papillon', 'paillettes', 'boucle', 'serre-tete']


# cheveux emmêlés (19/12/2026 → 24/12/2026) : art-src/emmele/<client>-1.png = l'image « content » repeinte par gpt-img.py,
# seuls les cheveux sont ébouriffés et noués. Recalée sur le visage comme une coiffure, détourée, ne garde que les cheveux
# (cheveux_mask, jamais le visage, le fauteuil ni le décor) et prend la teinte des cheveux d'origine : art/<client>-emmele.webp,
# posée comme la toile haute (+14 % en haut). Le moteur en montre une fenêtre ronde à bords doux par nœud (game.js, NOEUDS).
EMMELE = ['fille', 'mamie', 'ours', 'maman', 'garcon', 'lion', 'mamie2', 'maman2']
EMMELE_ECHELLE = {'maman': .85, 'maman2': .87}   # touffes très bouffantes (25/12/2026) ramenées sur le bord de la chevelure

EMMELE_TEINTE = {'maman2'}   # touffes déjà peintes de la bonne couleur (portrait du 25/12/2026) : pas de recalage de teinte, il les rend rousses


def emmele():
    src = os.path.join(SRC, 'emmele') if os.path.isdir(os.path.join(SRC, 'emmele')) else os.path.expanduser('~/thea-jeux/jeu-thea-salon/art-src/emmele')
    for c in filter(mien, EMMELE):
        ref = Image.open(os.path.join(OUT, f'{c}-content.webp')).convert('RGBA'); W, H = ref.size; top = round(H * HAUT)
        gen = Image.open(os.path.join(src, f'{c}-1.png')).convert('RGB')
        e, s, oy, ox = _aligne(c, gen, W, H)
        k = EMMELE_ECHELLE.get(c, 1); fx, fy = VISAGE[c][0] / 100 * W, top + VISAGE[c][1] / 100 * H
        # chevelure emmêlée plus grosse que l'originale : resserrée (k) autour du visage, les touffes au bord des cheveux
        g = gen.resize((round(gen.width * s * k), round(gen.height * s * k)), Image.LANCZOS)
        can = Image.new('RGB', (W, H + top), fond_rgb(c)); can.paste(g, (int(round(-ox * k + fx * (1 - k))), int(round((top - oy) * k + fy * (1 - k)))))
        a = np.asarray(can)
        fond = np.asarray(Image.fromarray((fond_mask(a, c) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8)))
        rgba = np.dstack([a, fond])
        m = np.asarray(cheveux_mask(c, rgba)).astype(np.float32)
        # teinte : moyenne et écart des cheveux d'origine (par canal)
        r0 = np.zeros((H + top, W, 4), np.uint8); r0[top:] = np.asarray(ref)
        m0 = np.asarray(cheveux_mask(c, r0)) > 128; m1 = m > 128
        f = a.astype(np.float32)
        for k in range(3 if c not in EMMELE_TEINTE else 0):
            mu0, sd0, mu1, sd1 = r0[..., k][m0].mean(), r0[..., k][m0].std(), f[..., k][m1].mean(), f[..., k][m1].std()
            f[..., k] = (f[..., k] - mu1) * min(1.15, max(.85, sd0 / max(sd1, 1))) + mu0   # le relief des touffes reste
        al = np.minimum(fond, m).astype(np.uint8)
        out = Image.fromarray(np.dstack([np.clip(f, 0, 255).astype(np.uint8), al]), 'RGBA')
        out = Image.fromarray(propre(c, out), 'RGBA')
        out.save(os.path.join(OUT, f'{c}-emmele.webp'), quality=82, method=6)
        print(c, 'emmêlé : écart %.1f' % e, out.size, os.path.getsize(os.path.join(OUT, f'{c}-emmele.webp')) // 1024, 'Ko')


def beaute():
    cut = os.path.join(ROOT, 'tools', 'cutout.py')
    subprocess.run([sys.executable, cut, os.path.join(SRC, 'beaute-a.png'), '4', '4', OUT, *BEAUTE_A, '--max', '300'], check=True)
    subprocess.run([sys.executable, cut, os.path.join(SRC, 'beaute-b.png'), '4', '2', OUT, *BEAUTE_B, '--max', '300'], check=True)


def homme():
    cut = os.path.join(ROOT, 'tools', 'cutout.py')
    subprocess.run([sys.executable, cut, os.path.join(SRC, 'homme.png'), '4', '3', OUT, *HOMME, '--max', '300'], check=True)


def guide():
    """le chaton coiffeur (art-src/guide/chaton.png, chaton-dort.png, chaton-joie.png : même image, seul le visage change)
    → art/guide.webp, guide-dort.webp, guide-joie.webp : le visage des variantes est recollé sur l'image de base (le corps reste
    identique au pixel), puis un seul détourage (le blanc relié aux bords) pour les trois, recadré et réduit à la taille d'affichage."""
    g = os.path.join(SRC, 'guide')
    base = np.asarray(Image.open(os.path.join(g, 'chaton.png')).convert('RGB')).astype(float)
    H, W = base.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    # le visage : une ellipse douce autour des yeux et de la bouche (mesurée sur la planche 1254 px)
    k = W / 1254
    e = ((xx - 655 * k) / (370 * k)) ** 2 + ((yy - 545 * k) / (200 * k)) ** 2
    m = np.clip((1.25 - e) / .5, 0, 1)[..., None]
    fg = fond_mask(base.astype(np.uint8))
    # les trous blancs fermés (entre le bras, le peigne et la tête) sont aussi du fond : chaque tache blanche assez grande
    # (repérées au quart de la taille, les points blancs isolés effacés par un MinFilter : quelques remplissages seulement)
    trou = Image.fromarray((((base.min(2) >= 238) & (base.max(2) - base.min(2) <= 14) & fg) * 255).astype(np.uint8))
    q = trou.resize((W // 4, H // 4), Image.BOX).point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MinFilter(3))
    while True:
        t = np.asarray(q); ys, xs = np.where(t == 255)
        if not len(ys): break
        ImageDraw.floodfill(q, (int(xs[0]), int(ys[0])), 128)
        z = np.asarray(q) == 128
        if z.sum() > 30 * k * k:
            zz = np.asarray(Image.fromarray(z.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5)).resize((W, H), Image.NEAREST)) > 0
            fg[zz & (np.asarray(trou) > 0)] = False
        q = Image.fromarray(np.where(z, 0, np.asarray(q)).astype(np.uint8)).copy()   # copie : une image tirée de numpy est en lecture seule
    alpha = fg.astype(np.uint8) * 255
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(1.2)))
    ys, xs = np.where(alpha > 20)
    box = (max(0, xs.min() - 6), max(0, ys.min() - 6), min(W, xs.max() + 7), min(H, ys.max() + 1))
    for n, src in (('guide', None), ('guide-dort', 'chaton-dort.png'), ('guide-joie', 'chaton-joie.png')):
        a = base if src is None else base * (1 - m) + np.asarray(Image.open(os.path.join(g, src)).convert('RGB').resize((W, H))).astype(float) * m
        im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha])).crop(box)
        im = im.resize((round(im.width * 320 / im.height), 320), Image.LANCZOS)
        im.save(os.path.join(OUT, n + '.webp'), quality=86, method=6); print(n, im.size)



# les icônes des rayons (24/12/2026) : art-src/rayons/planche-2.png (3×3, gpt-img.py ; consigne planche-2.txt) → art/rayon-*.webp
# (le nœud papillon, 8e case, n'est pas utilisé). Les sources vivent dans le dépôt principal (art-src est gitignoré).
# Le rayon coiffer (25/12/2026) : ciseaux et peigne croisés, une image seule (art-src/rayons/coiffer-1.png, consigne coiffer.txt) ;
# sa case de la planche (le sèche-cheveux) est sautée. rayons coiffer : seulement cette icône.
RAYONS = ['rayon-laver', '-', 'rayon-teinture', 'rayon-maquillage', 'rayon-barbier', '-', 'rayon-tampons', '-', 'rayon-parures-h']


def parures():
    # La sixième case de la planche est une couronne : reprendre les vrais accessoires.
    from PIL import ImageEnhance
    fond = Image.new('RGBA', (320, 320))
    noeud = Image.open(os.path.join(OUT, 'noeud-rose.webp')).convert('RGBA')
    noeud = ImageEnhance.Color(noeud).enhance(2.15).resize((278, 219), Image.Resampling.LANCZOS)
    noeud = noeud.rotate(12, expand=True, resample=Image.Resampling.BICUBIC)
    fond.alpha_composite(noeud.crop(noeud.getbbox()), (2, 3))
    fleur = Image.open(os.path.join(OUT, 'fleur.webp')).convert('RGBA')
    fond.alpha_composite(fleur.resize((177, 179), Image.Resampling.LANCZOS), (141, 139))
    fond.resize((160, 160), Image.Resampling.LANCZOS).save(os.path.join(OUT, 'rayon-parures.webp'), lossless=True)


def rayons(seul=None):
    src = os.path.join(SRC, 'rayons') if os.path.isdir(os.path.join(SRC, 'rayons')) else os.path.expanduser('~/thea-jeux/jeu-thea-salon/art-src/rayons')
    cut = [sys.executable, os.path.join(ROOT, 'tools', 'cutout.py')]
    if seul != 'coiffer':
        parures()
        subprocess.run([*cut, os.path.join(src, 'planche-2.png'), '3', '3', OUT, *RAYONS, '--max', '160'], check=True)
    # les trous des anneaux des ciseaux et entre les dents du peigne sont du fond
    subprocess.run([*cut, os.path.join(src, 'coiffer-1.png'), '1', '1', OUT, 'rayon-coiffer', '--max', '160', '--holes', 'rayon-coiffer'], check=True)

os.makedirs(OUT, exist_ok=True)
args = sys.argv[1:]
if '--only' in args:
    i = args.index('--only'); ONLY = set(args[i + 1].split(',')); del args[i:i + 2]
seulCoiffer = 'coiffer' in args   # peint.py coiffer : seulement l'icône du rayon coiffer, aucune autre image réécrite
if seulCoiffer: args.remove('coiffer'); rayons('coiffer')
todo = args or ([] if seulCoiffer else ['fonds', 'outils', 'clients', 'ouvre', 'coupes', 'visages', 'beaute', 'homme', 'emmele', 'rayons'])
for t in todo: globals()[t]()
