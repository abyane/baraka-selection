"""Faysal : compose une musique originale (sans droits) pour les reels de Baraka Sélection.
Style demandé par Aby : douce, sobre, orientale, « sensationnelle ».
Synthèse maison : nappe (bourdon ré + la), oud pincé (Karplus-Strong) en maqam Hijaz,
darbouka feutrée (dum / tek) et réverbération. Chaque graine donne une mélodie différente.
Usage : python3 reels/musique.py <graine> <durée_s> <sortie.wav> [maqam] [bpm]
maqam (facultatif, hijaz par défaut) : hijaz, nahawand, kurd, rast (approché sans quarts de ton), ajam ; bpm : 76 par défaut.
Youba (YouTube) varie maqam, tempo et graine d'un Short à l'autre pour ne jamais répéter la même musique."""
import sys, wave
import numpy as np

SR = 44100
graine, duree, sortie = int(sys.argv[1]), float(sys.argv[2]), sys.argv[3]
maqam = sys.argv[4] if len(sys.argv) > 4 else "hijaz"
bpm = float(sys.argv[5]) if len(sys.argv) > 5 else 76
rng = np.random.default_rng(graine)
N = int(SR * duree)
t = np.arange(N) / SR

# Maqam Hijaz sur ré : ré mib fa# sol la sib do ré (Hz, octave 3-4)
D3 = 146.83
MAQAMS = {
    "hijaz":    [0, 1, 4, 5, 7, 8, 10, 12, 13, 16],
    "nahawand": [0, 2, 3, 5, 7, 8, 11, 12, 14, 15],
    "kurd":     [0, 1, 3, 5, 7, 8, 10, 12, 13, 15],
    "rast":     [0, 2, 4, 5, 7, 9, 10, 12, 14, 16],
    "ajam":     [0, 2, 4, 5, 7, 9, 11, 12, 14, 16],
}
demi = MAQAMS[maqam]
gamme = [D3 * 2 ** (d / 12) for d in demi]

def oud(f, dur, amp=0.5):
    """Corde pincée (Karplus-Strong), attaque douce, timbre chaud."""
    n = int(SR * dur)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = np.convolve(buf, np.ones(4) / 4, mode="same")  # attaque moins brillante
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.4985 * (buf[i % p] + buf[(i + 1) % p])
    env = np.minimum(1, np.arange(n) / (0.006 * SR))
    return amp * out * env

def ajoute(piste, son, debut):
    i = int(debut * SR)
    j = min(len(piste), i + len(son))
    if i < len(piste):
        piste[i:j] += son[: j - i]

musique = np.zeros(N)

# 1. Nappe : bourdon ré2 + la2, très doux, qui respire
nappe = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f, a in
            [(D3 / 2, .16), (D3 / 2 * 1.5, .08), (D3, .06), (D3 * 1.002, .05)])
nappe *= 0.75 + 0.25 * np.sin(2 * np.pi * t / 7.5)
musique += nappe

# 2. Darbouka feutrée : dum (grave) / tek (léger), rythme maqsoum lent (≈ 76 bpm)
tempo = 60 / bpm
def dum():
    n = int(.35 * SR); x = np.arange(n) / SR
    return .55 * np.sin(2 * np.pi * (95 * np.exp(-x * 9) + 55) * x) * np.exp(-x * 11)
def tek():
    n = int(.09 * SR); x = np.arange(n) / SR
    return .10 * rng.uniform(-1, 1, n) * np.exp(-x * 60)
motif = [(0, dum), (1, tek), (1.5, tek), (2, dum), (3, tek)]
debut_rythme = 2 * tempo
m = debut_rythme
while m < duree - 2:
    for pos, f in motif:
        ajoute(musique, f(), m + pos * tempo)
    m += 4 * tempo

# 3. Mélodie d'oud : phrases qui montent et redescendent dans le maqam, avec ornements
temps = tempo / 2
x = 1.2
deg = 0
while x < duree - 1.5:
    longueur = rng.choice([1, 1, 2, 2, 3])
    deg = int(np.clip(deg + rng.choice([-2, -1, -1, 1, 1, 2]), 0, len(gamme) - 1))
    f = gamme[deg]
    if rng.random() < .3:  # petit ornement (appoggiature) à l'orientale
        ajoute(musique, oud(gamme[min(deg + 1, len(gamme) - 1)], .25, .22), x)
        x += temps / 2
    ajoute(musique, oud(f, 2.2, .42), x)
    if rng.random() < .35:  # trémolo léger, typique du oud
        for k in range(1, 4):
            ajoute(musique, oud(f, .6, .18), x + k * temps / 4)
    x += longueur * temps
    if rng.random() < .18:  # respiration entre deux phrases
        x += 2 * temps
        deg = rng.choice([0, 4, 7])

# Réverbération simple (quelques échos amortis) + fondus
rev = musique.copy()
for d, g in [(.043, .35), (.089, .28), (.137, .22), (.211, .16), (.307, .11), (.433, .07)]:
    k = int(d * SR)
    rev[k:] += g * musique[:-k]
rev *= np.minimum(1, t / 1.5) * np.minimum(1, (duree - t) / 2.0)
rev /= np.max(np.abs(rev)) + 1e-9
rev *= .8

with wave.open(sortie, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((rev * 32767).astype(np.int16).tobytes())
print(sortie)
