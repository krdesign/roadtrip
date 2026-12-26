# Passi 14-117 + minifigure. Eseguito da build.py. Posizioni approssimate, lette dai disegni.
# Assi: -x muso, +x coda; -y alto; z fianchi. 1 stud = 20, piastra = 8, mattone = 24.
import math
TAN, DTAN, WHITE, YELLOW, ORANGE, TBLUE, TCLEAR, TRED, TGREEN = 19, 28, 15, 14, 25, 43, 47, 36, 34

def mat(rx=0, ry=0, rz=0):
    def rot(a, i, j):
        m = [[float(r == c) for c in range(3)] for r in range(3)]
        co, si = round(math.cos(math.radians(a)), 5), round(math.sin(math.radians(a)), 5)
        m[i][i] = m[j][j] = co; m[i][j] = -si; m[j][i] = si
        return m
    mul = lambda a, b: [[sum(a[r][k] * b[k][c] for k in range(3)) for c in range(3)] for r in range(3)]
    return mul(rot(ry, 2, 0), mul(rot(rx, 1, 2), rot(rz, 0, 1)))

def S(part, color, x, y, z, rx=0, ry=0, rz=0):
    """Pezzo orientato liberamente, con il centro dell'ingombro in (x,y,z)."""
    fetch(part + ".dat")
    r = mat(rx, ry, rz)
    c = [(a + b) / 2 for a, b in bbox(part + ".dat")]
    o = [t - sum(r[i][j] * c[j] for j in range(3)) for i, t in enumerate((x, y, z))]
    return f"1 {color} " + " ".join(f"{v:g}" for v in o + sum(r, [])) + f" {part}.dat"

def spline(pts, n=10):
    """Catmull-Rom centripeta: curva morbida che passa per i punti, senza cappi né rigonfiamenti."""
    est = [[2*pts[0][i] - pts[1][i] for i in range(3)], *pts, [2*pts[-1][i] - pts[-2][i] for i in range(3)]]
    out = []
    for p0, p1, p2, p3 in zip(est, est[1:], est[2:], est[3:]):
        t = [0]
        for a, b in ((p0, p1), (p1, p2), (p2, p3)): t.append(t[-1] + (math.dist(a, b) ** .5 or 1e-3))
        mix = lambda a, b, ta, tb, u: [(tb-u)/(tb-ta)*a[i] + (u-ta)/(tb-ta)*b[i] for i in range(3)]
        for k in range(n):
            u = t[1] + (t[2] - t[1]) * k / n
            a1, a2, a3 = mix(p0, p1, t[0], t[1], u), mix(p1, p2, t[1], t[2], u), mix(p2, p3, t[2], t[3], u)
            out.append(mix(mix(a1, a2, t[0], t[2], u), mix(a2, a3, t[1], t[3], u), t[1], t[2], u))
    return out + [list(pts[-1])]

def liscio(color, pts, rad=3.5, lati=16):
    """Tubo flessibile lungo una spline: anelli continui, la sezione non si torce nelle curve."""
    pts = spline(pts)
    unit = lambda v: [c / math.sqrt(sum(x*x for x in v)) for c in v]
    cr = lambda u, v: [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
    rings, e = [], None
    for k, p in enumerate(pts):
        a, b = pts[max(k-1, 0)], pts[min(k+1, len(pts)-1)]
        t = unit([b[i] - a[i] for i in range(3)])
        if e is None: e = unit(cr(t, [0,1,0] if abs(t[1]) < .9 else [1,0,0]))
        else:
            d = sum(e[i]*t[i] for i in range(3)); e = unit([e[i] - d*t[i] for i in range(3)])
        f = cr(t, e)
        rings.append([[p[i] + rad*(math.cos(2*math.pi*j/lati)*e[i] + math.sin(2*math.pi*j/lati)*f[i]) for i in range(3)] for j in range(lati)])
    fmt = lambda q: " ".join(f"{v:.2f}" for p in q for v in p)
    tris = ["4 16 " + fmt((A[j], A[(j+1) % lati], B[(j+1) % lati], B[j])) for A, B in zip(rings, rings[1:]) for j in range(lati)]
    for c, ring in ((pts[0], rings[0]), (pts[-1], rings[-1])):   # tappi
        for j in range(lati):
            tris += ["3 16 " + fmt((c, ring[j], ring[(j+1) % lati])), "2 24 " + fmt((ring[j], ring[(j+1) % lati]))]
    name = f"cavo{len(custom)}.dat"
    custom[name] = "0 cavo\n" + "\n".join(tris)
    return f"1 {color} 0 0 0 1 0 0 0 1 0 0 0 1 {name}"

def tube(color, pts, rad=3.5):
    """Cavo/antenna: tubo generato (sostituisce i pezzi flessibili)."""
    tris = []
    for a, b in zip(pts, pts[1:]):
        d = [b[i] - a[i] for i in range(3)]
        n = math.sqrt(sum(v * v for v in d)); d = [v / n for v in d]
        h = [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]
        cr = lambda u, v: [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
        e = cr(d, h); ne = math.sqrt(sum(v * v for v in e)); e = [v / ne for v in e]; f = cr(d, e)
        ring = lambda p: [[p[i] + rad*(math.cos(k*math.pi/4)*e[i] + math.sin(k*math.pi/4)*f[i]) for i in range(3)] for k in range(8)]
        A, B = ring(a), ring(b)
        for k in range(8):
            q = [A[k], A[(k+1) % 8], B[(k+1) % 8], B[k]]
            tris.append("4 16 " + " ".join(f"{v:.2f}" for p in q for v in p))
    for p0, p1 in ((pts[0], pts[1]), (pts[-1], pts[-2])):   # tappi
        d = [p1[i] - p0[i] for i in range(3)]; n = math.sqrt(sum(v * v for v in d)); d = [v / n for v in d]
        h = [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]
        cr = lambda u, v: [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
        e = cr(d, h); ne = math.sqrt(sum(v * v for v in e)); e = [v / ne for v in e]; f = cr(d, e)
        ring = [[p0[i] + rad*(math.cos(k*math.pi/4)*e[i] + math.sin(k*math.pi/4)*f[i]) for i in range(3)] for k in range(8)]
        for k in range(8):
            tris.append("3 16 " + " ".join(f"{v:.2f}" for p in (p0, ring[k], ring[(k+1) % 8]) for v in p))
            tris.append("2 24 " + " ".join(f"{v:.2f}" for p in (ring[k], ring[(k+1) % 8]) for v in p))
    name = f"cavo{len(custom)}.dat"
    custom[name] = "0 cavo\n" + "\n".join(tris)
    return f"1 {color} 0 0 0 1 0 0 0 1 0 0 0 1 {name}"

B = BLACK; LG = LGRAY; DG = DGRAY
both = (1, -1)
L, R_ = 1, -1

def cavo_lungo(s):
    """Cavo nero dal frontale al motore, un pezzo per lato (passi 105 e 110, percorso di pag. 111)."""
    via = [(-362,-14,86), (-346,-32,84), (-322,-52,82), (-292,-63,80), (-258,-68,76),      # sopra la ruota, nel gancio
           (-236,-58,80), (-223,-36,83), (-217,-12,84), (-206,0,84),                       # giù dietro la ruota
           (-170,1,84), (-110,1,84), (-60,0,84),                                           # lungo il sottoporta
           (-46,-10,83), (-41,-34,83), (-40,-58,81), (-34,-76,74), (-20,-86,62), (-6,-86,54)]   # su fino al motore
    via = [(x, y, z*s) for x, y, z in via]
    pezzi = [liscio(B, via, 3.2), tube(DG, [(-362,-14,80*s), (-362,-14,92*s)], 6), tube(DG, [(-10,-86,54*s), (4,-86,52*s)], 6)]
    nome = f"cavo_lungo{(s + 1) // 2}.dat"                        # un solo pezzo, con i due attacchi
    righe = []
    for riga in pezzi:
        t = riga.split(); col, parte = t[1], custom.pop(t[-1])
        righe += [l.replace(" 16 ", f" {col} ", 1) if l[0] in "34" else l for l in parte.split("\n")[1:]]
    custom[nome] = "0 cavo\n" + "\n".join(righe)
    return [f"1 16 0 0 0 1 0 0 0 1 0 0 0 1 {nome}"]


# --- Carrozzeria liscia: cofano e fiancate ridisegnati dalle viste del manuale (sostituiscono pezzi a scalini)
def mesh(name, facce, linee=()):
    fmt = lambda p: " ".join(f"{v:.2f}" for pt in p for v in pt)
    custom[name] = "0 " + name + "\n" + "\n".join([f"4 {c} " + fmt(q) for c, q in facce] + ["2 24 " + fmt(l) for l in linee])
    return f"1 16 0 0 0 1 0 0 0 1 0 0 0 1 {name}"

def interp(punti, x):
    for (x0, y0), (x1, y1) in zip(punti, punti[1:]):
        if x0 <= x <= x1: return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return punti[-1][1]

TETTO_FIANCO = [(-368,-54), (-224,-54), (-206,-52), (-62,-50), (-40,-57), (60,-56), (94,-48)]

def fiancata(sgn):
    z = 78 * sgn
    ruote, R = (-270, 0), 36
    xs = sorted({float(x) for x in range(-368, 95, 4)} | {p[0] for p in TETTO_FIANCO} | {cx + d for cx in ruote for d in (-R, R)} | {94.0})
    def basso(x):
        y = -14 if x < -330 else -2
        for cx in ruote:
            if abs(x - cx) < R: y = min(y, 4 - math.sqrt(R*R - (x - cx)**2))
        return y
    facce, linee = [], []
    for a, b in zip(xs, xs[1:]):
        ta, tb, ba, bb = interp(TETTO_FIANCO, a), interp(TETTO_FIANCO, b), basso(a), basso(b)
        # fasce orizzontali: lamiera, modanatura nera continua, lamiera
        for colore, y0, y1 in ((LG, -200, -28), (B, -28, -20), (LG, -20, 50)):
            q = [(a, max(ta, min(ba, y0)), z), (b, max(tb, min(bb, y0)), z), (b, max(tb, min(bb, y1)), z), (a, max(ta, min(ba, y1)), z)]
            if q[3][1] - q[0][1] > .1 or q[2][1] - q[1][1] > .1: facce.append((colore, q))
        facce.append((LG, [(a, ta, z), (b, tb, z), (b, tb, 68*sgn), (a, ta, 68*sgn)]))   # labbro che chiude verso la scocca
        linee += [[(a, ta, z), (b, tb, z)], [(a, ba, z), (b, bb, z)]]
    def riquadro(colore, x0, x1, y0, y1, dz):
        facce.append((colore, [(x0, y0, z + dz*sgn), (x1, y0, z + dz*sgn), (x1, y1, z + dz*sgn), (x0, y1, z + dz*sgn)]))
    riquadro(LG, -205, -93, -40, -5, .7)                                   # coprire la riga sulla portiera
    riquadro(DG, -201, -97, -32, -8, 1.3)
    linee.extend([[(-201, y, z + 1.6*sgn), (-97, y, z + 1.6*sgn)] for y in (-32, -28, -12, -8)])
    for cx in ruote:                                                       # parafango a filo
        n = 20
        for k in range(n):
            p = lambda j, rr: (cx + rr*math.cos(math.pi*j/n), 4 - rr*math.sin(math.pi*j/n), z + 2*sgn)
            facce.append((LG, [p(k, R), p(k+1, R), p(k+1, R+4), p(k, R+4)]))
            linee += [[p(k, R), p(k+1, R)], [p(k, R+4), p(k+1, R+4)]]
    for x in (-206, -92, -40):                                             # tagli di portiera
        linee.append([(x, interp(TETTO_FIANCO, x), z + .3*sgn), (x, -2, z + .3*sgn)])
    linee += [[(-206,-42,z+.3*sgn), (-92,-42,z+.3*sgn)]]
    return mesh(f"scocca{1 if sgn > 0 else 2}.dat", facce, linee)

def cofano():
    """Cofano piatto a tegole rettangolari (pp. 99-103), 8 stud di larghezza."""
    facce, linee = [], []
    def tegola(col, pts):
        facce.append((col, pts + pts[-1:] * (4 - len(pts))))        # i triangoli ripetono l'ultimo vertice
        linee.extend([[(p[0], p[1] - .3, p[2]), (q[0], q[1] - .3, q[2])] for p, q in zip(pts, pts[1:] + pts[:1])])
    piana = lambda col, *xz: tegola(col, [(x, -64, z) for x, z in xz])
    rett = lambda col, x0, x1, z0, z1: piana(col, (x0, z0), (x1, z0), (x1, z1), (x0, z1))
    rett(LG, -344, -224, -44, 44)                                   # tegola quadrata centrale
    rett(LG, -383, -344, -22, 22)                                   # base dei quattro bottoni
    for s_ in (1, -1):
        rett(DG, -383, -344, 22*s_, 62*s_)                          # tegole scure del muso
        rett(LG, -344, -264, 44*s_, 62*s_)                          # striscia 1x4
        piana(LG, (-264, 44*s_), (-224, 44*s_), (-224, 52*s_), (-240, 62*s_))                  # angolo tagliato
        piana(LG, (-264, 44*s_), (-240, 62*s_), (-264, 62*s_))
        for x0, x1 in ((-383,-344), (-344,-304), (-304,-264), (-264,-224)):    # pendenze dritte sul bordo
            tegola(LG, [(x0,-64,62*s_), (x1,-64,62*s_), (x1,-57,78*s_), (x0,-57,78*s_)])
            facce.append((LG, [(x0,-57,78*s_), (x1,-57,78*s_), (x1,-54,78*s_), (x0,-54,78*s_)]))
        piana(LG, (-240, 62*s_), (-224, 52*s_), (-224, 62*s_))
        rett(LG, -224, -208, 52*s_, 62*s_)
        tegola(LG, [(-224,-64,62*s_), (-208,-64,62*s_), (-208,-55,78*s_), (-224,-57,78*s_)])
        facce.append((LG, [(-208,-64,52*s_), (-208,-64,62*s_), (-208,-55,78*s_), (-208,-52,52*s_)]))
    facce.append((LG, [(-383,-64,-62), (-383,-64,62), (-383,-54,70), (-383,-54,-70)]))
    fetch("stud.dat")
    pezzo = mesh("cofano.dat", facce, linee)
    for x in (-373, -353):
        for z in (-10, 10):   # bottoni dentro lo stesso pezzo
            custom["cofano.dat"] += f"\n1 {B} {x} -64 {z} 1 0 0 0 1 0 0 0 1 stud.dat"
    return [pezzo]

def solido(color, pts):
    """Prisma a 8 vertici (4 davanti, 4 dietro, stesso ordine) con spigoli, facce verso l'esterno."""
    name = f"frontale{len(custom)}.dat"
    mid = [sum(p[i] for p in pts) / 8 for i in range(3)]
    fmt = lambda p: " ".join(f"{v:.2f}" for pt in p for v in pt)
    body = []
    for f in ((0,1,2,3), (7,6,5,4), (0,4,5,1), (1,5,6,2), (2,6,7,3), (3,7,4,0)):
        q = [pts[i] for i in f]
        u, v = [q[1][i] - q[0][i] for i in range(3)], [q[2][i] - q[0][i] for i in range(3)]
        n = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0])
        if sum(n[i] * (sum(p[i] for p in q)/4 - mid[i]) for i in range(3)) < 0: q = q[::-1]
        body.append("4 16 " + fmt(q))
        body += ["2 24 " + fmt((q[k], q[(k+1) % 4])) for k in range(4)]
    custom[name] = "0 frontale\n" + "\n".join(body)
    return f"1 {color} 0 0 0 1 0 0 0 1 0 0 0 1 {name}"

def blocco(color, x0, x1, y0, y1, z0, z1):
    return solido(color, [(x, y, z) for x in (x0, x1) for y, z in ((y0, z0), (y0, z1), (y1, z1), (y1, z0))])

# Muso dalle istruzioni (passi 95-101): pezzi modellati, con gli adesivi elencati in STAMPE
STAMPE = []
def stampa(pezzo, kind, c, n, w, h):
    STAMPE.append((pezzo, kind, c, n, w, h)); return pezzo

# --- Abitacolo e retro (14-28)
step(*[P("35480", DG, x, 0, z) for x in (-190, -90) for z in (-20, 20)], n=14)
step(P("15573" if False else "3794b", DG, -250, -8, 0, 90), P("35480", DG, -210, 0, 0), *[P("6141", RED, x, -8, 0) for x in (-250, -130)], n=15)
step(*[P("77850", WHITE, -110, 0, z, 90) for z in (-30, 30)], *[P("6141", BLUE, -110, -8, z) for z in (-50, 50)], n=16)
step(*[P("77850", B, x, 0, 0, 90) for x in (-230, -150)], n=17)
step(*[P("4085c", B, x, -8, z) for x in (-110, -90) for z in (-20, 20)], n=18)
step(*[S("85984", B, -150, -16, z, ry=90) for z in (-30, 30)], P("85861", B, -170, -16, 0), P("85861", B, -190, -16, 0), P("6141", BLUE, -130, -24, 0), n=19)
step(P("4070", DTAN, -130, -32, 0, 90), S("87087", TAN, -112, -20, 0, ry=90), P("3070b", LG, -130, -40, 0), S("6141", B, -146, -22, 0, rz=-90), S("85861", DG, -152, -22, 0, rz=-90), n=20)
step(S("3062b", B, -170, -30, 0), n=21)
step(*[S("99781", LG, -95, -38, z, ry=90*s) for s, z in ((1, 50), (-1, -50))], n=22)
step(*[corner(LG, -32, [(-10, 30*s), (10, 30*s), (10, 10*s)]) for s in both], n=23)
step(P("3004", B, 60, -32, 0, 90), P("3460", LG, 10, -40, 0, 90), *[P("11211", LG, 60, -32, 40*s, 270) for s in both], n=25)
step(*[S("99781", LG, 72, -24, 50*s) for s in both], n=26)
step(*[P("77850", B, 68, 0, 60*s) for s in both], *[P("3023b", LG, 58, -8, 60*s) for s in both], *[S("11477", TBLUE, 84, -18, 80*s, rx=90, ry=270) for s in both], n=27)
step(*[corner(B, -48, [(30, 50*s), (50, 50*s), (50, 30*s)]) for s in both], *[P("3069b", LG, 40, -56, 50*s) for s in both], n=28)
# --- Paraurti posteriore e telaio (29-42)
step(stampa(blocco(B, 88, 108, -22, -2, -82, 82), "coda", [108.6, -12, 0], [1,0,0], 150, 11), *[S("4070", B, 76, -24, -70 + 20*k, rz=90) for k in range(8)], *[S("85984", DG, 82, -44, 40*s, ry=90) for s in both], n=29)
step(P("11211", LG, -20, -40, 0, 90), n=31)
step(*[P("3023b", BLUE, 40, -48, z, 90) for z in (-20, 0, 20)], n=32)
step(P("3020", B, -10, -48, 0, 90), *[P("2540", B, -20, -56, 20*s, 90) for s in both], n=33)
step(*[P("35480", B, -10, -56, 45*s) for s in both], n=34)
step(*[P("3794b", DG, 20, -56, 45*s) for s in both], P("6141", BLUE, 20, -64, 45), P("6141", BLUE, 20, -64, -45), P("85861", DG, 20, -72, 45), P("6141", RED, 20, -72, -45), n=35)
step(*[P("3023b", BLUE, -300, -32, 30*s, 90) for s in both], P("3034", B, -200, -16, 0), n=36)
step(S("6141", BLUE, -100, -44, 56), *[S("87552", LG, x, -38, 56, ry=180) for x in (-220, -180, -140)], P("30414", B, -80, -24, 50, 180), P("11211", B, -20, -24, 50, 180), P("30414", LG, -80, -48, 50, 180), P("11211", LG, -20, -48, 50, 180), n=37)
step(S("6141", BLUE, -100, -44, -56), S("2436b", LG, -200, -22, -64, rx=90), P("30414", B, -80, -24, -50), P("11211", B, -20, -24, -50), P("30414", LG, -80, -48, -50), P("11211", LG, -20, -48, -50),
     *[S("87552", LG, x, -38, -56) for x in (-180, -140)], n=38)
step(*[P("35480", B, -100, -44, 40*s) for s in both], *[S("54200", LG, -100, -56, 40*s, ry=90) for s in both], n=39)
step(S("2412b", DTAN, -76, -56, 20, rz=90), *[S("99781", LG, -72, -40, z, ry=90) for z in (20, -20)], S("6141", TRED, -82, -34, -20, rz=90), S("3070b", TGREEN, -82, -50, -20, rz=90), n=40)
step(S("60592", LG, -66, -54, 0, ry=90), S("3070b", DG, -74, -58, 0, rz=90), n=41)
step(*[S("2540", B, -146, 2, 22*s, ry=90) for s in both],                  # sedili: base
     *[S("15068", B, -132, -36, 22*s, rx=-72, ry=270) for s in both], n=42)  # e schienale
# --- Reattore e motore (43-57)
step(S("14718", LG, -44, -72, 0, ry=90), n=43)
step(S("6628", DG, -28, -72, 0), n=44)
step(n=45)
step(*[S("32062", DTAN, 0, -60, 22*s, rz=90) for s in both], *[S("6536", DG, 0, -84, 22*s) for s in both], n=46)
step(*[S("6536", DG, -28, -72, 20*s, ry=90) for s in both], *[S("4274", B, -28, -86, 20*s, rz=90) for s in both], n=47)
step(liscio(DG, [(-30,-74,32),(-12,-92,40),(8,-80,34)]), liscio(DG, [(-30,-74,-32),(-12,-92,-40),(8,-80,-34)]), S("4274", DG, -16, -84, 0, ry=90), n=48)
step(S("6628", RED, 6, -74, 40, rz=90), n=49)
step(S("6628", DG, -20, -92, -8, ry=90), P("3794b", DG, -20, -80, -8), n=50)
step(*[S("3937", LG, 16, -62, 30*s, ry=90) for s in both], *[S("3938", DG, 20, -74, 30*s, ry=90) for s in both], n=51)
step(P("98100", B, 30, -72, 0), P("14769", DTAN, 30, -80, 0), n=52)
step(liscio(DBLUE, [(28,-78,4),(26,-102,4),(8,-116,2),(-12,-108,0),(-18,-92,0)], 5), n=53)
step(*[S("85861", DG, 44, -62, 26*s) for s in both], *[P("87087", RED, 48, -72, 44*s) for s in both], n=54)
step(*[S("11211", B, 68, -56, 30*s, ry=90) for s in both], *[S("54200", B, 68, -68, 30*s, ry=270) for s in both], n=55)
step(*[S("63864", LG, 84, -52, 30*s, rx=-90, ry=90) for s in both], n=56)
step(S("54200", B, 46, -86, 16, ry=270), S("54200", B, 46, -86, -16, ry=270), *[S("92947" if False else "3062b", B, 36, -68, 42*s) for s in both], n=57)
# --- Luci posteriori e sfiati (58-65)
fanali = []
for s_ in (1, -1):
    # trapezio: più stretto in alto, leggermente inclinato in avanti
    guscio = [(106, -23, 46*s_), (106, -23, 82*s_), (100, -54, 76*s_), (100, -54, 48*s_),
              (80, -23, 46*s_), (80, -23, 82*s_), (80, -54, 76*s_), (80, -54, 48*s_)]
    fanali.append(stampa(solido(DG, guscio), "fanale" if s_ > 0 else "fanale2", [103.8, -38.5, 63*s_], [.982, -.19, 0], 30, 25))
step(*fanali, n=58)
step(blocco(LG, 80, 98, -54, -22, -46, 46), n=59)
step(P("3022", DG, 56, -64, 0), P("2412b", DG, 56, -72, 0, 90), n=60)
for n, s_ in ((61, 1), (62, -1)):  # turbine dalle istruzioni: cuneo nero con due griglie inclinate
    zc = 42 * s_
    profilo = [(46,-64), (46,-90), (88,-116), (101,-55)]
    corpo = solido(B, [(x, y, zc - 20) for x, y in profilo] + [(x, y, zc + 20) for x, y in profilo])
    tegole = [solido(B, [(x, y, zc + dz) for x, y in q for dz in ()] or
                       [(x, y, zc - 20) for x, y in q] + [(x, y, zc + 20) for x, y in q])
              for q in ([(48,-91), (47,-93), (66,-105), (67,-103)], [(68,-104), (67,-106), (87,-119), (88,-116)])]
    griglie = []
    for d in (-10, 10):
        q = [(101,-57), (89,-112), (95,-113), (107,-58)]
        g = solido(B, [(x, y, zc + d - 9) for x, y in q] + [(x, y, zc + d + 9) for x, y in q])
        griglie.append(stampa(g, "griglia", [101.6, -85.6, zc + d], [.979, -.205, 0], 17, 54))
    step(blocco(DG, 56, 96, -64, -54, zc - 12, zc + 12), corpo, *tegole, *griglie, n=n)
step(S("11477", LG, -40, -16, 72, ry=90), S("2412b", LG, -40, -4, 72), S("3070b", LG, -52, -28, 72, rx=-90), n=63)
step(S("11477", LG, -40, -16, -72, ry=90), S("2412b", LG, -40, -4, -72), S("3070b", LG, -52, -28, -72, rx=90), n=64)
step(P("3666", WHITE, -270, -40, 0, 90), P("77850", B, -250, -32, 0, 90), n=65)
# --- Portiere e interni (66-76)
def door(s):
    sbarra = [tube(LG, [(-224,-2,76*s), (-92,-2,76*s)], 4.5)] + [tube(LG, [(x,-2,76*s), (x+7,-2,76*s)], 6.5) for x in range(-220, -96, 12)]
    nomi = [l.split()[-1] for l in sbarra]
    unito = f"cavo_battitacco{(s + 1) // 2}.dat"
    custom[unito] = "0 battitacco\n" + "\n".join(custom.pop(n).split("\n", 1)[1] for n in nomi)
    return [fiancata(s), f"1 {LG} 0 0 0 1 0 0 0 1 0 0 0 1 {unito}"]
step(*door(1), n=67)
step(P("3024", LG, -210, -40, 50), S("54200", LG, -212, -48, 50), S("63864", LG, -150, -44, 66), n=68)
step(S("87087", LG, -212, -52, 66, ry=180), S("54200", B, -212, -64, 66, ry=90), n=69)
step(P("3460", LG, -250, -48, 0, 90), S("54200", B, -250, -58, 50, ry=90), n=70)
step(S("4070", B, -202, -44, -30, ry=90), S("30663", B, -188, -50, -30, rz=90), S("6141", DG, -196, -50, -30, rz=90), n=71)
step(S("2412b", DTAN, -214, -54, 30, ry=90),
     stampa(blocco(B, -222, -204, -50, -22, -60, 60), "cruscotto", [-203.6, -38, 0], [1,0,0], 116, 22), n=72)
step(S("3069b", B, -220, -54, 24, ry=90), n=73)
step(*door(-1), n=74)
step(P("3024", LG, -210, -40, -50), S("54200", LG, -212, -48, -50), S("63864", LG, -150, -44, -66), n=75)
step(S("87087", LG, -212, -52, -66, ry=0), S("54200", B, -212, -64, -66, ry=90), n=76)
# --- Muso: blocco fari (77-86)
step(P("3795", B, -340, 0, 0, 90), P("3022", B, -340, -8, 0), n=77)
step(*[P("3022", B, -340, -8, 40*s) for s in both], n=78)
step(*[corner(BLUE, -16, [(-350, 10*s), (-330, 10*s), (-330, 30*s)]) for s in both], n=79)
step(*[P("6141", BLUE, -350, -24, 30*s) for s in both], n=80)
step(*[S("11211", WHITE, -358, -26, 34*s, ry=90) for s in both], n=81)
step(*[S("4865b", B, -368, -18, 36*s, ry=90) for s in both], *[S("2540", B, -362, -6, 36*s, ry=90) for s in both], n=82)
step(*[P("3666", B, x, -40, 0, 90) for x in (-350, -330)], n=83)
step(P("3666", WHITE, -310, -40, 0, 90), P("35480", DG, -330, -48, 0, 90), n=84)
step(*[corner(BLUE, -48, [(-350, 10*s), (-330, 10*s), (-330, 30*s)]) for s in both], *[P("6141", BLUE, -310, -48, 50*s) for s in both], n=85)
step(n=86)
# --- Cofano, passaruota anteriori, parabrezza (87-93)
step(P("3001", RED, -290, -56, 0, 90), n=87)
step(P("3460", LG, -260, -56, 0, 90), n=89)
step(P("3034", B, -290, -56, 0, 90), n=90)
step(*cofano(), n=91)
step(*[S("54200", LG, -204, -78, 70*s, ry=90) for s in both], *[P("4085c", LG, -190, -72, 70*s) for s in both], n=92)
def canopy():
    """Parabrezza e tettuccio in un pezzo solo (elemento 6585375, non in LDraw), ridisegnato da pag. 126."""
    fetch("stud.dat")
    body = []
    fmt = lambda p: " ".join(f"{v:.2f}" for pt in p for v in pt)
    def poly(color, *p):
        # tutte le facce orientate verso l'esterno, altrimenti le normali si annullano e restano nere
        u, v = [p[1][i] - p[0][i] for i in range(3)], [p[2][i] - p[0][i] for i in range(3)]
        n = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0])
        out = [sum(q[i] for q in p) / len(p) - c for i, c in enumerate((-135, -60, 0))]
        if sum(n[i] * out[i] for i in range(3)) < 0: p = p[::-1]
        for i in range(1, len(p) - 1):
            body.append(f"3 {color} " + fmt((p[0], p[i], p[i+1])))
    def edge(*p):
        for k in range(len(p)): body.append("2 24 " + fmt((p[k], p[(k+1) % len(p)])))
    def mix(a, b, t): return [a[i] + (b[i] - a[i]) * t for i in range(3)]
    def window(a, b, c, d, u, v):
        """Vetro con cornice: a-b lato basso-anteriore, u/v = spessore relativo della cornice."""
        at = lambda s_, t: mix(mix(a, b, t), mix(d, c, t), s_)
        inner = [at(u, v), at(u, 1-v), at(1-u, 1-v), at(1-u, v)]
        outer = [a, b, c, d]
        for k in range(4):
            poly(LG, outer[k], outer[(k+1) % 4], inner[(k+1) % 4], inner[k])
        core = [at(u+.035, v+.05), at(u+.035, 1-v-.05), at(1-u-.035, 1-v-.05), at(1-u-.035, v+.05)]
        for k in range(4):
            poly(B, inner[k], inner[(k+1) % 4], core[(k+1) % 4], core[k])      # filo nero attorno al vetro
        poly(TCLEAR, *core)
        edge(*outer)
    F0, F1 = lambda s_: (-224, -68, 64*s_), lambda s_: (-156, -116, 46*s_)
    R1, R0 = lambda s_: (-90, -116, 46*s_), lambda s_: (-54, -84, 56*s_)
    basso = lambda k: (-224 - 14*(1 - k*k), -68 + 4*(1 - k*k), 64*k)           # bordo anteriore curvo
    alto = lambda k: (-156, -116, 46*k)
    bande = [(-1,-.9,LG), (-.9,-.8,B), (-.8,-.4,TCLEAR), (-.4,0,TCLEAR), (0,.4,TCLEAR), (.4,.8,TCLEAR), (.8,.9,B), (.9,1,LG)]
    for a, b, col in bande:
        poly(col, basso(a), alto(a), alto(b), basso(b))
        edge(basso(a), basso(b)); edge(alto(a), alto(b))
    for k in (-1, 1): edge(basso(k), alto(k))
    poly(LG, F1(-1), R1(-1), R1(1), F1(1)); edge(F1(-1), R1(-1), R1(1), F1(1))  # tetto
    poly(LG, R1(-1), R0(-1), R0(1), R1(1)); edge(R1(-1), R0(-1), R0(1), R1(1))  # coda del tetto
    for t in (.3, .5, .7):                                                      # feritoie del lunotto
        p, q = mix(R1(-.6), R0(-.6), t), mix(R1(.6), R0(.6), t)
        poly(DG, (p[0]+1, p[1]-2, p[2]), (q[0]+1, q[1]-2, q[2]), (q[0]+7, q[1]+1, q[2]), (p[0]+7, p[1]+1, p[2]))
    for s_ in (1, -1):
        low0, low1 = (-224, -68, 64*s_), (-92, -66, 66*s_)
        top0, top1 = F1(s_), (-102, -116, 46*s_)
        window(low0, top0, top1, low1, .08, .09)                                # finestrino
        poly(LG, top1, R1(s_), R0(s_), (-54, -66, 62*s_), low1)                 # montante posteriore
        edge(top1, R1(s_), R0(s_), (-54, -66, 62*s_), low1)
        poly(LG, low0, low1, (-54, -66, 62*s_), (-54, -48, 62*s_), (-224, -48, 64*s_))   # fascia di appoggio
        edge((-224, -48, 64*s_), (-54, -48, 62*s_))
        body.append(f"1 {B} -106 -116.4 {10*s_} 1 0 0 0 1 0 0 0 1 stud.dat")
    poly(151, (-132, -116.4, -22), (-132, -116.4, 22), (-94, -116.4, 22), (-94, -116.4, -22))   # riquadro dei bottoni
    poly(TCLEAR, (-237, -60, -12), (-237, -60, 12), (-245, -57, 9), (-245, -57, -9))   # linguetta anteriore
    body.append(f"1 {TCLEAR} -238 -58 0 1 0 0 0 1 0 0 0 1 stud.dat")
    custom["parabrezza.dat"] = "0 parabrezza\n" + "\n".join(body)
    return ["1 16 0 0 0 1 0 0 0 1 0 0 0 1 parabrezza.dat"]
step(*canopy(), n=93)
# --- Paraurti anteriore (94-102)
for_front = []
step(blocco(DG, -380, -362, -28, -6, -70, 70), n=95)                                  # supporto
fari = []
for s_ in (1, -1):
    zc = 50 * s_
    fari += [blocco(DG, -383, -364, -54, -50, zc-20, zc+20), blocco(DG, -383, -364, -30, -26, zc-20, zc+20),   # cornice
             blocco(DG, -383, -364, -50, -30, zc+16*s_, zc+20*s_), blocco(DG, -383, -364, -50, -30, zc-20*s_, zc-16*s_),
             stampa(blocco(B, -379, -364, -50, -30, zc-16, zc+16), "faro", [-379.4, -40, zc], [-1,0,0], 32, 20)]
step(*fari, n=97)
step(*[solido(DG, [(-383,-54,70*s_), (-372,-52,86*s_), (-372,-26,86*s_), (-383,-26,70*s_),
                   (-362,-54,70*s_), (-362,-52,86*s_), (-362,-26,86*s_), (-362,-26,70*s_)]) for s_ in (1, -1)], n=98)
paraurti = []
curva = [(-375,-88), (-392,-46), (-396,0), (-392,46), (-375,88)]                        # (x, z) della faccia
for (x0, z0), (x1, z1) in zip(curva, curva[1:]):
    L = math.hypot(x1 - x0, z1 - z0); nx, nz = -(z1 - z0) / L, (x1 - x0) / L
    seg = solido(43, [(x0,-27,z0), (x1,-27,z1), (x1,-7,z1), (x0,-7,z0), (x0+10,-27,z0), (x1+10,-27,z1), (x1+10,-7,z1), (x0+10,-7,z0)])
    paraurti.append(stampa(seg, "paraurti", [(x0+x1)/2 + .5*nx, -17, (z0+z1)/2 + .5*nz], [nx, 0, nz], L - 1, 19))
step(*paraurti, n=99)
griglia = solido(B, [(-398,-27,-30), (-398,-27,30), (-386,-62,30), (-386,-62,-30), (-388,-27,-30), (-388,-27,30), (-376,-62,30), (-376,-62,-30)])
step(stampa(griglia, "dmc", [-392.5, -44.5, 0], [-.946, -.324, 0], 58, 35), n=100)
step(*[blocco(DG, -383, -364, -63.5, -54, *z) for z in ((30, 70), (-70, -30))], blocco(DG, -376, -362, -56, -50, -30, 30), n=102)
# --- Dettagli, cavi, flusso (103-117)
step(S("43723", LG, -330, 2, 66), S("6141", DG, -340, -10, 72), S("3070b", TBLUE, -356, -6, 72, rz=-90), n=103)
step(S("43722", LG, -330, 2, -66), S("6141", DG, -340, -10, -72), S("3070b", TBLUE, -356, -6, -72, rz=-90), n=104)
step(*cavo_lungo(1), n=105)
def nastro(sgn, i0, i1):
    """Fascia del flusso: nastro liscio azzurro trasparente con striscia argento (l'adesivo)."""
    ctrl = [(-78,-134,22), (-72,-134,44), (-54,-122,60), (-30,-106,69), (-13,-84,74), (-10,-56,81), (2,-34,82), (26,-22,82), (58,-18,81)]
    ctrl = [ctrl[0]] + ctrl + [ctrl[-1]]
    pts = []
    for k in range(1, len(ctrl) - 2):
        p0, p1, p2, p3 = ctrl[k-1:k+3]
        for j in range(8):
            t = j / 8
            pts.append([.5 * (2*p1[i] + (p2[i]-p0[i])*t + (2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*t*t + (3*p1[i]-p0[i]-3*p2[i]+p3[i])*t**3) for i in range(3)])
    pts.append(list(ctrl[-2]))
    pts = pts[i0*8:i1*8+1]
    def unit(v):
        n = math.sqrt(sum(c*c for c in v)); return [c/n for c in v]
    cross = lambda u, v: [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
    def band(color, width, lo, hi):
        rings = []
        for k, p in enumerate(pts):
            q = [p[0], p[1], p[2] * sgn]
            a0, a1 = pts[max(k-1, 0)], pts[min(k+1, len(pts)-1)]
            t = unit([a1[0]-a0[0], a1[1]-a0[1], (a1[2]-a0[2]) * sgn])
            out = [0, p[1] + 40, p[2] * sgn]
            d = sum(out[i]*t[i] for i in range(3))
            n = unit([out[i] - d*t[i] for i in range(3)])
            w = cross(t, n)
            rings.append([[q[i] + w[i]*u*width/2 + n[i]*h for i in range(3)] for u, h in ((-1,lo), (1,lo), (1,hi), (-1,hi))])
        faces = [[A[k], A[(k+1)%4], B[(k+1)%4], B[k]] for A, B in zip(rings, rings[1:]) for k in range(4)]
        faces += [rings[0], rings[-1]]
        tris = ["4 16 " + " ".join(f"{v:.2f}" for p in f for v in p) for f in faces]
        for k in range(4, len(rings) - 1, 4):   # giunzioni fra un tratto e l'altro
            tris.append("2 24 " + " ".join(f"{v:.2f}" for v in rings[k][3] + rings[k][2]))
        name = f"nastro{len(custom)}.dat"
        custom[name] = "0 nastro\n" + "\n".join(tris)
        return f"1 {color} 0 0 0 1 0 0 0 1 0 0 0 1 {name}"
    def punti():   # trama puntinata e viti dell'adesivo
        tris = []
        for k in range(1, len(pts) - 1):
            p, a0, a1 = pts[k], pts[k-1], pts[k+1]
            t = unit([a1[0]-a0[0], a1[1]-a0[1], (a1[2]-a0[2]) * sgn])
            q = [p[0], p[1], p[2] * sgn]
            out = [0, p[1] + 40, p[2] * sgn]
            d = sum(out[i]*t[i] for i in range(3))
            n = unit([out[i] - d*t[i] for i in range(3)])
            w = cross(t, n)
            for u in ((-2.5, 1.5) if k % 2 else (-1.5, 2.5)):
                c = [q[i] + w[i]*u + n[i]*3.9 for i in range(3)]
                tris.append("4 16 " + " ".join(f"{v:.2f}" for v in [c[i] - .7*t[i] for i in range(3)] + [c[i] + .7*w[i] for i in range(3)]
                                             + [c[i] + .7*t[i] for i in range(3)] + [c[i] - .7*w[i] for i in range(3)]))
        name = f"nastro{len(custom)}.dat"
        custom[name] = "0 nastro\n" + "\n".join(tris)
        return f"1 {DG} 0 0 0 1 0 0 0 1 0 0 0 1 {name}"
    return [band(TBLUE, 15, -2.5, 2.5), band(179, 10, 2.5, 3.6), punti()]
step(*[S("3062b", LG, -76, -124, 36*s) for s in both], *[l for s in both for l in nastro(s, 0, 2)], n=106)
step(S("4589", TBLUE, 16, -100, -46, rz=90), S("48729b", TBLUE, -10, -100, -46, rz=90), n=107)
step(*nastro(1, 2, 5), n=108)
step(*nastro(-1, 2, 5), n=109)
step(*cavo_lungo(-1), n=110)
step(*nastro(1, 5, 8), n=111)
step(*nastro(-1, 5, 8), n=112)
step(tube(LG, [(-80,-122,46),(60,-104,54)], 5), tube(LG, [(-80,-122,-46),(60,-104,-54)], 5), n=113)
def ingranaggio():
    facce = []
    p = lambda a, rr, y: (30 + rr * math.cos(a), y, rr * math.sin(a))
    for k in range(32):
        a, b = 2 * math.pi * k / 32, 2 * math.pi * (k + 1) / 32
        facce.append((DG, [p(a, 9, -100), p(b, 9, -100), p(b, 19, -99), p(a, 19, -99)]))
        facce.append((DG, [p(a, 19, -99), p(b, 19, -99), p(b, 19, -92), p(a, 19, -92)]))
        m = a + (b - a) * .55
        facce.append((297, [p(a, 13, -100.6), p(m, 13, -100.6), p(m, 18.5, -100), p(a, 18.5, -100)]))
    return mesh("frontale_ingranaggio.dat", facce)
step(ingranaggio(), tube(YELLOW, [(30,-99,0), (30,-116,0)], 9),
     liscio(YELLOW, [(22,-115,0), (22,-124,0), (26,-129,0), (34,-129,0), (38,-124,0), (38,-115,0)], 2.8), n=114)
# collari neri del tubo blu e i due perni rossi
step(tube(B, [(28,-78,4), (28,-88,4)], 7), tube(B, [(-18,-90,0), (-18,-100,0)], 7),
     tube(RED, [(-6,-54,-46), (-6,-100,-46)], 3.5), tube(RED, [(-6,-78,-46), (-6,-88,-46)], 6),
     tube(RED, [(16,-54,-40), (16,-72,-40)], 9), tube(RED, [(16,-72,-40), (16,-80,-40)], 4.5), n=57)
# paratie inclinate ai lati del vano, con i due fori
for s_ in (1, -1):
    q = [(-53,76), (-76,66), (-76,59), (-53,69)]
    step(solido(LG, [(x, y, z * s_) for x in (-34, 30) for y, z in q]),
         *[tube(B, [(x,-63.5,71.8*s_), (x,-65,75*s_)], 5) for x in (-18, 4)], n=57)
# passaruota in rilievo
for s_ in (1, -1):
    step(*[liscio(LG, [(cx + 40*math.cos(math.radians(g)), 4 - 40*math.sin(math.radians(g)), 80*s_) for g in range(10, 171, 16)], 4.5)
           for cx in (0, -270)], n=114)
# specchietti, fori sopra la ruota posteriore, discese dei cavi
for s_ in (1, -1):
    step(solido(LG, [(x, y, z * s_) for x in (-208, -196) for y, z in ((-58,74), (-66,74), (-68,86), (-60,86))]),
         solido(DG, [(x, y, z * s_) for x in (-213, -195) for y, z in ((-64,80), (-72,80), (-72,96), (-64,96))]),
         solido(B, [(-213,-72,80*s_), (-213,-72,96*s_), (-195,-72,96*s_), (-195,-72,80*s_),
                    (-208,-82,82*s_), (-208,-82,92*s_), (-196,-82,92*s_), (-196,-82,82*s_)]),
         liscio(LG, [(-262,-58,72*s_), (-262,-72,72*s_), (-254,-72,72*s_), (-254,-68,72*s_)], 3),   # gancio del cavo
         solido(B, [(-372,-6,52*s_), (-360,-6,82*s_), (-336,-6,82*s_), (-340,-6,52*s_),            # aletta sotto l'angolo
                    (-372,0,52*s_), (-360,0,82*s_), (-336,0,82*s_), (-340,0,52*s_)]),
         *[tube(B, [(x,-43,77*s_), (x,-43,80.5*s_)], 5) for x in (-26, -8)], tube(B, [(70,-34,77*s_), (70,-34,83*s_)], 5.5),
         n=114)
# doppio cilindro sul tetto, con l'anello nero che regge l'antenna
step(P("3023b", DG, -76, -124, 0, 90), *[tube(DG, [(-100,-131,7*s), (-64,-131,7*s)], 6) for s in both],
     *[tube(B, [(-106,-131,7*s), (-100,-131,7*s)], 4) for s in both],
     liscio(B, [(-64,-124,0), (-58,-130,0), (-58,-138,0), (-64,-142,0), (-70,-136,0)], 3), n=114)
# cofano: dettaglio argento alla base del vetro e perni neri dei cavi
step(tube(179, [(-232,-67,-34), (-226,-71,-20), (-233,-68,-7), (-226,-72,7), (-233,-68,20), (-226,-70,34)], 3.2),
     *[tube(179, [(-236,-67,z), (-222,-69,z)], 2.5) for z in (-30, -14, 2, 18, 30)], n=114)
step(S("63864", WHITE, 106, -34, 0, rx=-90, ry=90),
     S("87079", DG, 62, -66, 0, ry=90), n=115)
step(liscio(B, [(-10,-110,-24),(-8.6,-124,-24),(-6,-135,-24),(-1,-143,-24),(12,-158,-24),(66,-224,-24),(120,-290,-24)], 3), S("6141", B, 122, -292, -24, rz=45), n=116)
def rivoluzione(name, profilo, n=48):
    """Solido di rotazione attorno a z (profilo = punti raggio,z): gomma liscia e cerchio del set."""
    ring = [[(r*math.cos(2*math.pi*k/n), r*math.sin(2*math.pi*k/n), z) for r, z in profilo] for k in range(n)]
    fmt = lambda p: " ".join(f"{v:.2f}" for pt in p for v in pt)
    body = []
    for k in range(n):
        A, C = ring[k], ring[(k+1) % n]
        for j in range(len(profilo) - 1):
            if profilo[j][0] == 0: body.append("3 16 " + fmt((A[j], C[j+1], A[j+1])))
            elif profilo[j+1][0] == 0: body.append("3 16 " + fmt((A[j], C[j], A[j+1])))
            else: body.append("4 16 " + fmt((A[j], C[j], C[j+1], A[j+1])))
        for j in range(1, len(profilo) - 1):
            if profilo[j][0]: body.append("2 24 " + fmt((A[j], C[j])))
    custom[name] = f"0 {name}\n" + "\n".join(body)
    return lambda color, x, y, z: f"1 {color} {x:g} {y:g} {z:g} 1 0 0 0 1 0 0 0 1 {name}"
gomma = rivoluzione("gomma.dat", [(23,-13), (28,-13), (31,-10), (31,10), (28,13), (23,13), (23,-13)])
cerchio = rivoluzione("cerchio.dat", [(0,-11), (23,-11), (23,11), (0,11)])
wheels = []
for x in (0, -270):
    for s in both:
        wheels += [gomma(B, x, 4, 74*s), cerchio(179, x, 4, 74*s), S("4274", TAN, x, 4, 64*s, ry=90)]
step(*wheels, n=117)
# --- Minifigure (matrici di montaggio standard LDraw; il davanti è -z)
ID = "1 0 0 0 1 0 0 0 1"
def fig(x, z, torso, legs, hair, hair_color, tool=None):
    y = -68  # spalle: i piedi poggiano a y=+4
    def o(part, color, dx, dy, dz, m=ID):
        fetch(part + ".dat")
        return f"1 {color} {x+dx} {y+dy} {z+dz} {m} {part}.dat"
    step(o("3815", legs, 0, 32, 0), o("3816", legs, 0, 44, 0), o("3817", legs, 0, 44, 0), n="Minifigure")
    step(o("973", torso, 0, 0, 0),
         o("3818", torso if torso == WHITE else BLUE, -15.6, 8, 0, "0.985 -0.170 0 0.170 0.985 0 0 0 1"),
         o("3819", torso if torso == WHITE else BLUE, 15.6, 8, 0, "0.985 0.170 0 -0.170 0.985 0 0 0 1"),
         o("3820", 78, -23, 26, -10, "0.985 -0.120 0.120 0.170 0.697 -0.697 0 0.707 0.707"),
         o("3820", 78, 23, 26, -10, "0.985 0.120 -0.120 -0.170 0.697 -0.697 0 0.707 0.707"), n="Minifigure")
    extra = [S(tool, DGRAY, x - 24, y + 24, z - 22)] if tool else []
    step(o("3626c", 78, 0, -24, 0), o(hair, hair_color, 0, -24, 0), *extra, n="Minifigure")
fig(-340, -200, BLUE, BLUE, "62810", 6)
fig(40, -170, WHITE, WHITE, "21269", WHITE, "4006")

# --- Adesivi e stampe: texture disegnate in index.html, agganciate alla faccia di un pezzo.
def decals():
    pieces = [l for s in steps for l in s]
    def box(line):
        t = line.split(); o = [float(v) for v in t[2:5]]; m = [float(v) for v in t[5:14]]
        b = bbox(t[14])
        pts = [[o[i] + sum(m[3*i+j] * b[j][k >> j & 1] for j in range(3)) for i in range(3)] for k in range(8)]
        return [(min(c), max(c)) for c in zip(*pts)]
    out = []
    def add(step_n, pick, kind, normal, w, h, dy=0):
        lines = [l for n, s in zip(nums, steps) if n == step_n for l in s if pick(l.split())]
        for l in lines:
            b = box(l)
            c = [(a + z) / 2 for a, z in b]
            for i, v in enumerate(normal):
                if v: c[i] = (b[i][1] if v > 0 else b[i][0]) + .6 * v
            c[1] += dy
            out.append({"i": pieces.index(l), "kind": kind, "c": c, "n": normal, "w": w, "h": h})
    part = lambda name, color=None: lambda t: t[14] == name + ".dat" and (color is None or t[1] == str(color))
    add(41, part("3070b"), "pannello", [-1,0,0], 30, 38)
    add(20, part("3070b"), "tasti", [0,-1,0], 18, 18)
    add(63, part("3070b"), "freccia", [0,0,1], 18, 14)                            # adesivo 4
    add(64, part("3070b"), "freccia", [0,0,-1], 18, 14)                           # adesivo 3
    add(67, part("69729"), "fiancata", [0,0,1], 116, 30)
    add(67, part("3068b"), "fiancata", [0,0,1], 36, 30)                           # adesivo 2
    add(74, part("69729"), "fiancata", [0,0,-1], 116, 30)
    add(74, part("3068b"), "fiancata", [0,0,-1], 36, 30)
    add(73, part("3069b"), "crono", [0,-1,0], 38, 18)                             # adesivo 5
    for l in pieces:                                                              # copricerchi argento
        t = l.split()
        if t[14] == "cerchio.dat":
            x, y, z = map(float, t[2:5]); side = 1 if z > 0 else -1
            out.append({"i": pieces.index(l), "kind": "cerchio", "c": [x, y, z + 11.4*side], "n": [0, 0, side], "w": 45, "h": 45})
    for line, kind, c, n, w, h in STAMPE:
        out.append({"i": pieces.index(line), "kind": kind, "c": c, "n": n, "w": w, "h": h})
    add(115, part("63864"), "targa", [1,0,0], 56, 22)
    add("Minifigure", part("3626c"), "faccia-marty" if False else "faccia", [0,0,-1], 24, 20, 1)
    add("Minifigure", part("973", BLUE), "torso-marty", [0,0,-1], 39, 31, 2)
    add("Minifigure", part("973", WHITE), "torso-doc", [0,0,-1], 39, 31, 2)
    for d in out:  # il busto si aggancia all'origine del pezzo, non all'ingombro
        if d["kind"].startswith("torso"):
            t = pieces[d["i"]].split()
            d["c"] = [float(t[2]), float(t[3]), float(t[4]) - 10]
    faces = [d for d in out if d["kind"] == "faccia"]
    for d, who in zip(faces, ("marty", "doc")):
        d["kind"], d["r"] = "faccia-" + who, abs(d["c"][2] - box(pieces[d["i"]])[2][0]) and (box(pieces[d["i"]])[2][1] - box(pieces[d["i"]])[2][0]) / 2
    return out
