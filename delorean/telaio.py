def telaio():
    """Elemento 6605193 ridisegnato dalle misure di pag. 15: ponte posteriore, vasca, muso a gradini, fiancate."""
    fetch("stud.dat")
    body = []
    def quad(*p): body.append("4 16 " + " ".join(f"{v:g}" for pt in p for v in pt))
    def box(x0, x1, y0, y1, z0, z1):
        c = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        for i in range(8):  # spigoli, come nei disegni
            for bit in (1, 2, 4):
                if not i & bit:
                    body.append("2 24 " + " ".join(f"{v:g}" for v in c[i] + c[i | bit]))
        for f in ((0,1,3,2), (4,6,7,5), (0,4,5,1), (2,3,7,6), (0,2,6,4), (1,5,7,3)):
            quad(*[c[i] for i in f])
    def stud(x, y, z, side=0):
        m = "1 0 0 0 1 0 0 0 1" if not side else ("1 0 0 0 0 -1 0 1 0" if side > 0 else "1 0 0 0 0 1 0 -1 0")
        body.append(f"1 16 {x} {y} {z} {m} stud.dat")
    box(-120, -40, 0, 8, -60, 60)                      # ponte posteriore
    for x in (-110, -90, -70, -50):
        for z in range(-50, 60, 20): stud(x, 0, z)
    box(-240, -120, 8, 16, -60, 60)                    # vasca
    for x in range(-230, -120, 20):
        for z in range(-30, 40, 20): stud(x, 8, z)
    box(-260, -240, 0, 16, -60, 60)                    # muso
    box(-280, -260, 0, 8, -40, 40)
    box(-300, -280, 0, 8, -40, -20); box(-300, -280, 0, 8, 20, 40)
    for x, zs in ((-290, (-30, 30)), (-270, (-30, -10, 10, 30)), (-250, (-50, -30, -10, 10, 30, 50))):
        for z in zs: stud(x, 0, z)
    for s in (1, -1):                                  # fiancate con bottoni laterali
        box(-240, -120, -14 if s > 0 else -26, 16, *sorted((52*s, 60*s)))
        for x in range(-230, -120, 20): stud(x, 0, 60*s, s)
    custom["telaio.dat"] = "0 telaio\n" + "\n".join(body)
    return f"1 {BLACK} 0 0 0 1 0 0 0 1 0 0 0 1 telaio.dat"
