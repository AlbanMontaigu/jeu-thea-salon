"""Masques du coloriste seuls. Depuis la racine : python3 tools/masques-teinture.py [--only maman,garcon] (Pillow).
--only : seulement ces clients (les autres masques ne sont pas réécrits)."""
import colorsys, sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageChops, ImageDraw


# Visage, sourcils, cils (et oreilles du garçon) : jamais teints (ellipses cx, cy, rx, ry dans le repère ci-dessous).
HORS = {
    'maman': [(105, 102, 24, 32), (89, 71, 13, 6), (121, 71, 13, 6), (88, 82, 12, 4.5), (123, 82, 13, 4.5)],   # visage resserré : les boucles des tempes se teignent
    'garcon': [(103.6, 101.2, 35, 30), (80.6, 76.4, 15, 8.3), (125, 76.4, 15, 8.3), (55, 110.4, 8, 13), (151, 110.4, 8, 13)],
    'papi': [(104, 86.5, 32, 27.6), (85, 66, 17, 8.5), (121, 65, 16, 7.5), (102, 114, 50, 29.5)],   # visage, sourcils blancs, barbe blanche (jamais teints)
    'lion': [(100, 104.9, 46, 38.7), (50, 64.4, 15, 14), (150, 64.4, 15, 14), (100, 145.5, 22, 10)],   # visage, oreilles, cou : seule la crinière
    'mamie2': [(101, 109, 42, 57), (52, 95, 5, 5), (149, 95, 5, 5)],   # la mamie aux lunettes bordeaux : visage (grand front), branches des lunettes (oreilles : exclues par leur couleur, les boucles des joues se teignent)
    'maman2': [(98, 117, 41, 48), (97, 170, 21, 12)],   # la maman aux cheveux miel : visage (sourcils compris ; la petite pointe des racines, abaissées le 25/12/2026, se teint), cou
}
ONLY = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None


def pigment(c, k, x, y, rgb):
    # Repère du client avec réserve haute, sans les marges latérales des coupes.
    r, g, b = rgb
    d = abs(x - 100)
    if c in HORS:
        # Repère : x = 2 × % de la largeur, y = 25,7 + 1,843 × % de la hauteur (toile haute).
        if any(((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 < 1 for ex, ey, rx, ry in HORS[c]):
            return 0
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        h *= 360
        if c == 'maman':   # cheveux noirs (reflets gris), jamais l'ombre rose du fauteuil
            return 255 if (v < .3 or (v < .6 and s < .4)) and not (h > 300 and s > .15 and v > .45) else 0
        if c == 'papi':   # cheveux blancs
            return 255 if s < .14 and v > .55 else 0
        if c == 'lion':   # crinière orange et ses reflets dorés (le visage et les oreilles, plus jaunes, sont hors zone)
            return 255 if 8 < h < 33 and s > .5 and v > .3 else 0
        if c == 'mamie2':   # châtain grisonnant et la mèche claire ; jamais la peau (plus claire), les lunettes bordeaux, la cape bleue
            return 255 if ((v < .72 and s < .46 and 5 < h < 50) or (s < .2 and .2 < v < .85)) and v > .05 and (y < 150 or k == 'tresse') else 0
        if c == 'maman2':   # racines châtain foncé et pointes miel (plus saturées que la peau) ; jamais le fauteuil rose ni la cape
            clair = ((x - 98) / 44) ** 2 + ((y - 116) / 56) ** 2 > 1   # près du visage, seuls les tons foncés (la peau ombrée du bord, de l'oreille ressemble au miel)
            if ((x - 143) / 4.6) ** 2 + ((y - 117) / 9) ** 2 < 1: return 0   # cœur de l'oreille, bord compris
            if ((x - 143) / 5.5) ** 2 + ((y - 119) / 12) ** 2 < 1 and v > .22 and h < 20: return 0   # l'oreille droite, dans l'ombre (teinte plus rouge que le miel) (l'ombre des cheveux derrière, plus foncée, se teint)
            return 255 if ((v < .55 and s > .25 and h < 40) or (clair and 8 < h < 45 and s > .5 and v > .3) or (clair and 20 < h < 48 and s > .3 and v > .5)) and v > .06 else 0
        return 255 if 6 < h < 34 and s > .55 and v > .3 else 0   # garcon : roux
    if c == 'ours':
        # L'arrondi du front s'arrête au-dessus des sourcils. Les oreilles se
        # raccordent à la calotte, et non à la fourrure des joues.
        oreille = ((d - 47) / 20) ** 2 + ((y - 77) / 13) ** 2
        front = 87 - .006 * d ** 2 + (2 if k == 'frange' else 0)
        bord = max(front - y, (1 - oreille) * 11)
        if b > g - 6 or b >= r - 12:
            return 0
        return int(255 * min(1, max(0, (bord + 2) / 7)))
    if c == 'papa':
        if y > (106 if k == 'boucles' else 69) or (y > 54 + .013 * d ** 2 and d < 33):
            return 0
        if y > 72 and d < 36 + .05 * (y - 91):
            return 0
        if 76 < y < 92 and d < 46 and r - b > 45:
            return 0
        return 255 if r < 175 and g < 146 and b < 143 and (y < 49 or r < 142) else 0
    if c == 'fille':
        if y > (163 if k == 'tresse' else 135) or (y > 55 and y < 92 and abs(x - 109) < 33):
            return 0
        if ((x - 66) / 8) ** 2 + ((y - 75) / 7.8) ** 2 < 1:
            return 0
        if x < 42 or x > 176:
            if k != 'couettes' or y > 116:
                return 0
        if (y > 82 and k == 'chignon') or (y > 80 and k == 'tresse' and x < 118):
            return 0
        if y > 90 and k == 'couettes' and d < 54:
            return 0
        if y > 94 and abs(x - 109) < 11:
            return 0
        return 255 if r < 218 and g < 176 and b < 159 and (g > b + 1 or r < 97) and (y < 54 or g < 126) else 0
    # Cheveux argentés, y compris les ombres entre la cape et le cou.
    if y > 155 or (y > 86 and k in ('couettes', 'base')):
        return 0
    if (y > 64 and y < 103 and d < 29) or (y > 101 and d < 14):
        return 0
    if y > 89 and k == 'tresse' and x < 115:
        return 0
    return 255 if r - g < 22 and b - r < 36 and g - r < 21 and b - g < 22 and r - b < 20 else 0


for path in sorted(Path('art').glob('*-cheveux-*.webp')):
    c, k = path.stem.split('-cheveux-')
    if ONLY and c not in ONLY:
        continue
    base = k == 'base'
    src = Image.open(path.with_name(c + ('-content' if base else '-coupe-' + k) + '.webp')).convert('RGBA')
    im = Image.new('RGBA', (600, 630))
    im.alpha_composite(src.resize((600, 553) if base else (720, 630)), (0, 77) if base else (-60, 0))
    mask = Image.new('L', im.size)
    mask.putdata([pigment(c, k, (i % 600) / 3, (i // 600) / 3, px[:3]) if px[3] else 0
                  for i, px in enumerate(im.getdata())])
    mask = mask.filter(ImageFilter.MedianFilter(3 if c == 'maman2' else 5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    if c in HORS:
        # Bord extérieur (contre le fond) : le masque va jusqu'au bout des mèches, sans liseré non teint (pics du garçon).
        bord = im.getchannel('A').point(lambda v: 255 if v < 128 else 0).filter(ImageFilter.MaxFilter(9))
        mask = ImageChops.composite(ImageChops.lighter(mask, mask.filter(ImageFilter.MaxFilter(7))), mask, bord)
    if c == 'mamie' and k == 'longs':
        # Le liseré argenté de la cape a le même ton que les cheveux.
        ImageDraw.Draw(mask).polygon([(115, 465), (148, 406), (164, 380), (192, 355),
                                      (220, 342), (262, 328), (335, 322), (380, 337),
                                      (408, 352), (436, 380), (455, 409), (475, 465)], fill=0)
        ImageDraw.Draw(mask).rectangle((0, 435, 599, 629), fill=0)
    mask = ImageChops.darker(mask.filter(ImageFilter.GaussianBlur(1.7)), im.getchannel('A'))
    alpha = mask.resize((384, 403), Image.Resampling.LANCZOS).point(lambda v: 0 if v < 5 else v)
    out = Image.new('RGBA', alpha.size)
    out.putalpha(alpha)
    out.save(path.with_name(f'{c}-teinture-{k}.webp'), lossless=True)
