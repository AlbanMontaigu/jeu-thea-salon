"""Masques du coloriste seuls. Depuis la racine : python3 tools/masques-teinture.py (Pillow)."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageChops, ImageDraw


def pigment(c, k, x, y, rgb):
    # Repère du client avec réserve haute, sans les marges latérales des coupes.
    r, g, b = rgb
    d = abs(x - 100)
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
    base = k == 'base'
    src = Image.open(path.with_name(c + ('-content' if base else '-coupe-' + k) + '.webp')).convert('RGBA')
    im = Image.new('RGBA', (600, 630))
    im.alpha_composite(src.resize((600, 553) if base else (720, 630)), (0, 77) if base else (-60, 0))
    mask = Image.new('L', im.size)
    mask.putdata([pigment(c, k, (i % 600) / 3, (i // 600) / 3, px[:3]) if px[3] else 0
                  for i, px in enumerate(im.getdata())])
    mask = mask.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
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
