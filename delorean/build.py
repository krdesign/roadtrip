"""Genera model.mpd (modello + geometrie LDraw incorporate). Uso: python3 build.py"""
import urllib.request, itertools
BASE = "https://raw.githubusercontent.com/pybricks/ldraw/master/"
cache = {}

def fetch(name):
    n = name.replace("\\", "/").lower()
    if n not in cache:
        for d in ("parts/", "p/"):
            try:
                cache[n] = urllib.request.urlopen(BASE + d + n).read().decode("utf-8", "replace")
                break
            except urllib.error.HTTPError:
                pass
        else:
            raise SystemExit("parte mancante: " + n)
        for l in cache[n].splitlines():
            t = l.split()
            if t and t[0] == "1":
                fetch(" ".join(t[14:]))
    return cache[n]

def bbox(name):
    pts = []
    def walk(n, m, o):
        for l in fetch(n).splitlines():
            t = l.split()
            if not t or t[0] not in "134": continue
            v = list(map(float, t[2:14] if t[0] == "1" else t[2:]))
            ap = lambda p: [o[i] + sum(m[i][j] * p[j] for j in range(3)) for i in range(3)]
            if t[0] == "1":
                c = [v[3:6], v[6:9], v[9:12]]
                walk(" ".join(t[14:]), [[sum(m[i][k] * c[k][j] for k in range(3)) for j in range(3)] for i in range(3)], ap(v[:3]))
            else:
                pts.extend(ap(v[i:i+3]) for i in range(0, len(v), 3))
    walk(name, [[1,0,0],[0,1,0],[0,0,1]], [0,0,0])
    return [(min(c), max(c)) for c in zip(*pts)]

ROT = {0: "1 0 0 0 1 0 0 0 1", 90: "0 0 1 0 1 0 -1 0 0", 180: "-1 0 0 0 1 0 0 0 -1", 270: "0 0 -1 0 1 0 1 0 0"}
BLACK, BLUE, RED, LGRAY, DGRAY, DBLUE = 0, 1, 4, 71, 72, 272
steps = []

def P(part, color, x, y, z, rot=0):
    """x,z = centro dell'ingombro in LDU (1 stud = 20); y = faccia superiore del corpo (negativo = su)."""
    fetch(part + ".dat")
    r = list(map(float, ROT[rot].split()))
    (x0, x1), _, (z0, z1) = bbox(part + ".dat")
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    ox, oz = x - (r[0]*cx + r[2]*cz), z - (r[6]*cx + r[8]*cz)
    return f"1 {color} {ox:g} {y} {oz:g} {ROT[rot]} {part}.dat"

def corner(color, y, cells):
    """Piastra ad angolo 2x2 (2420) sulle 3 celle indicate."""
    mx, mz = sum({c[0] for c in cells}) / 2, sum({c[1] for c in cells}) / 2
    for rot in ROT:
        r = list(map(float, ROT[rot].split()))
        line = P("2420", color, mx, y, mz, rot)
        t = line.split(); ox, oz = float(t[2]), float(t[4])
        got = {(round(ox + r[0]*a + r[2]*b), round(oz + r[6]*a + r[8]*b)) for a, b in ((0,0),(20,0),(0,20))}
        if got == set(cells): return line
    raise SystemExit(f"nessuna rotazione per {cells}")

def step(*lines): steps.append(list(lines))

# Passi 1-9: modulo posteriore. Posizioni ricostruite a occhio dai disegni del manuale.
step(P("32803", BLACK, 40, 0, 0, 90), P("3020", LGRAY, 20, -8, 0, 90))
step(P("3795", DGRAY, 0, 0, 0, 90), P("32064", DGRAY, 0, -24, -40-0, 0), P("32064", DGRAY, 0, -24, 40, 0))
step(*[corner(BLACK, -8, [(50, 50*s), (30, 50*s), (50, 30*s)]) for s in (1, -1)],
     *[corner(BLACK, -8, [(-30, 30*s), (-10, 30*s), (-30, 10*s)]) for s in (1, -1)])
step(P("3031", BLACK, 0, 8, 0), P("3666", DBLUE, -30, -16, 0, 90))
step(P("32803", BLACK, 40, 0, -40, 90), P("32803", BLACK, 40, 0, 40, 90))
step(*[P("3005", DGRAY, -30, -40, 50*s) for s in (1, -1)], *[P("6141", BLUE, 50, -16, 30*s) for s in (1, -1)])
step(*[P("4070", BLACK, 50, -16, 50*s, 270) for s in (1, -1)])
step(P("3009", DGRAY, 30, -32, 0, 90), P("3666", DBLUE, 50, -24, 0, 90))
step(*[corner(LGRAY, -16, [(10, 30*s), (-10, 30*s), (10, 10*s)]) for s in (1, -1)])

# Passo 10: il telaio (elemento 6605193) non è nella libreria: sostituto composto da piastre.
step(*[P("3795", BLACK, x, 0, z) for x in (-100, -220) for z in (-40, 0, 40)])
step(P("3001", RED, -60, -24, 0, 90), P("3001", RED, -100, -24, 0, 90))
step(P("3795", DGRAY, -300, -8, 0, 90), P("3020", LGRAY, -300, -16, 0, 90),
     P("32064", DGRAY, -300, -32, -40), P("32064", DGRAY, -300, -32, 40))
step(*[P("4070", BLACK, -270, -24, 50*s, 90) for s in (1, -1)])

out = ["0 FILE delorean.ldr", "0 DeLorean 77256 - ricostruzione"]
for s in steps: out += s + ["0 STEP"]
out.append("0 NOFILE")
for n, src in cache.items():
    out += [f"0 FILE {'parts/' + n if n.startswith('s/') else 'p/' + n if n.startswith(('48/', '8/')) else n}", src.replace("\r", "").strip(), "0 NOFILE"]
open("model.mpd", "w").write("\n".join(out) + "\n")
ld = urllib.request.urlopen(BASE + "LDConfig.ldr").read().decode()
open("LDConfig.ldr", "w").write(ld)
print(len(steps), "passi,", sum(map(len, steps)), "pezzi")
