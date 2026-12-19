#!/usr/bin/env python3
"""Fabrique les bruitages du salon (sounds/) (synthèse simple, aucun fichier externe, aucune voix).
Usage : python3 tools/make-sounds.py   (réécrit sounds/*.wav)"""
import math, random, struct, wave
from pathlib import Path

RATE = 22050
OUT = Path(__file__).resolve().parent.parent / "sounds"
random.seed(7)


def env(i, n, a=0.01, r=0.5):
    t = i / RATE; d = n / RATE
    return min(1, t / a) * max(0.0, 1 - max(0, t - (d - r * d)) / (r * d))


def write(name, samples):
    OUT.mkdir(exist_ok=True)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 30000)) for s in samples))


def sweep(f0, f1, dur, vol=.5, harm=(1,), shape=None, a=.01, r=.4, vib=0.0):
    """son dont la hauteur va de f0 à f1 (shape(t) en 0..1 pour une courbe), avec quelques harmoniques"""
    n = int(dur * RATE); out = []; ph = 0.0
    for i in range(n):
        t = i / n
        k = shape(t) if shape else t
        f = f0 + (f1 - f0) * k
        f *= 1 + vib * math.sin(2 * math.pi * 6 * i / RATE)
        ph += 2 * math.pi * f / RATE
        s = sum(math.sin(ph * h) / h for h in harm) / sum(1 / h for h in harm)
        out.append(s * vol * env(i, n, a, r))
    return out


def noise(dur, vol=.5, lp=.15):
    n = int(dur * RATE); out = []; y = 0
    for i in range(n):
        y += lp * (random.uniform(-1, 1) - y)
        out.append(y * vol * 3 * env(i, n, .005, .9))
    return out


def silence(d):
    return [0.0] * int(d * RATE)


def mix(*tracks):
    n = max(len(t) for t in tracks)
    return [sum(t[i] if i < len(t) else 0 for t in tracks) for i in range(n)]


tone = lambda f, d, v=.4: sweep(f, f, d, v, harm=(1, 2))
pop = sweep(660, 2000, .09, .5)
ding = tone(1046, .22) + tone(1318, .5)
non = sweep(330, 250, .14, .35, harm=(1, 2)) + silence(.05) + sweep(300, 220, .18, .35, harm=(1, 2))
# frotti : petit frottement doux (brosse, gant, peigne), joué en boucle courte pendant qu'on frotte
frotti = noise(.16, .22, .35)
pschitt = noise(.28, .4, .95)
# clic des ciseaux : deux petits claquements métalliques
snip = mix(noise(.025, .6, .95), tone(2600, .04, .15)) + silence(.05) + mix(noise(.03, .5, .95), tone(2300, .05, .12))
gloup = []
for k in range(4):
    gloup += sweep(300, 700, .09, .45, shape=lambda t: t * t) + silence(.12)
bulles = []
for k in range(6):
    bulles += sweep(random.uniform(500, 900), random.uniform(1200, 1800), .05, .3) + silence(random.uniform(.03, .08))
blop = sweep(400, 160, .12, .45, harm=(1, 2))
# noeud défait : petite glissade montante
zip_ = sweep(500, 1500, .16, .3, harm=(1, 2), shape=lambda t: t * t)
tombe = sweep(1200, 500, .25, .18, harm=(1,))
brille = mix(tone(2093, .25, .18), silence(.08) + tone(2637, .3, .15), silence(.16) + tone(3136, .35, .12))
bisou = sweep(900, 1800, .06, .35, harm=(1, 2)) + silence(.02) + noise(.04, .3, .9)
youpi = mix(tone(523, .18, .3) + tone(659, .18, .3) + tone(784, .18, .3) + tone(1046, .5, .3), noise(.05, .02, .1))
tourne = sweep(250, 600, .5, .25, harm=(1, 2, 3), shape=lambda t: math.sin(math.pi * t / 2))
# beauté : sèche-cheveux (souffle chaud), fer (petit ressort), tampon (toc), photo (clic-clac), envie réalisée
souffle = noise(.4, .3, .25)
boing = sweep(300, 900, .12, .3, harm=(1, 2), vib=.3) + sweep(900, 600, .1, .2, harm=(1,))
toc = mix(sweep(220, 120, .08, .5, harm=(1, 2)), noise(.03, .2, .6))
clic = mix(noise(.02, .6, .95), tone(1800, .02, .1)) + silence(.06) + mix(noise(.03, .5, .9), tone(1400, .03, .1))
envie = tone(784, .12, .3) + tone(988, .12, .3) + tone(1175, .12, .3) + tone(1568, .6, .3)

import sys
ONLY = set(sys.argv[1:])
for name, s in dict(souffle=souffle, boing=boing, toc=toc, clic=clic, envie=envie, pop=pop, ding=ding, non=non, frotti=frotti, pschitt=pschitt, snip=snip, gloup=gloup, bulles=bulles,
                    blop=blop, zip=zip_, tombe=tombe, brille=brille, bisou=bisou, youpi=youpi, tourne=tourne).items():
    if not ONLY or name in ONLY: write(name, s)
print("sons écrits :", ", ".join(sorted(p.name for p in OUT.glob("*.wav"))))
