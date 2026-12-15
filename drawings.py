"""Line drawings for each object. Every drawing is viewBox 0 0 400 300,
stroked in currentColor so the room decides its colour."""
import math
import random


def _lbl(x, y, t, anchor="start"):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" class="lbl">{t}</text>'


def _lead(x1, y1, x2, y2):
    return f'<path d="M{x1} {y1}L{x2} {y2}" class="lead"/>'


def chamber():
    s = []
    s.append('<path d="M10 150H390" class="axis"/>')
    s.append('<rect x="52" y="104" width="20" height="92"/>')
    s.append('<path d="M18 124H52M18 176H52"/>')
    s.append('<path d="M18 120v8M18 172v8" class="thin"/>')
    s.append('<rect x="72" y="96" width="10" height="108"/>')
    s.append('<rect x="82" y="112" width="160" height="76"/>')
    s.append('<rect x="242" y="96" width="10" height="108"/>')
    for x in (77, 247):
        for y in (102, 198):
            s.append(f'<circle cx="{x}" cy="{y}" r="2.4"/>')
    s.append('<path d="M252 112C276 112 284 140 296 144C312 139 334 112 372 98"/>')
    s.append('<path d="M252 188C276 188 284 160 296 156C312 161 334 188 372 202"/>')
    s.append('<path d="M372 98V202" class="dash"/>')
    s.append('<path d="M96 120h132M96 180h132" class="thin"/>')
    s.append(_lead(62, 104, 62, 70) + _lbl(62, 64, "injector", "middle"))
    s.append(_lead(160, 112, 160, 70) + _lbl(160, 64, "chamber", "middle"))
    s.append(_lead(296, 144, 296, 70) + _lbl(296, 64, "throat", "middle"))
    s.append('<path d="M52 244H372M52 238v12M372 238v12" class="thin"/>')
    s.append(_lbl(212, 270, "one hardware set, cold flow and hot fire", "middle"))
    return "".join(s)


def tec():
    s = ['<g transform="translate(34 0)">']
    s.append('<path d="M150 70Q200 40 250 70" class="thin"/>')
    s.append('<path d="M200 54V30M190 38l10-10 10 10" class="thin"/>')
    s.append('<rect x="180" y="84" width="40" height="16"/>')
    s.append('<rect x="166" y="100" width="68" height="10"/>')
    s.append('<rect x="152" y="110" width="96" height="5"/><rect x="152" y="129" width="96" height="5"/>')
    for i in range(8):
        s.append(f'<rect x="{156 + i * 11.5}" y="115" width="6" height="14" class="thin"/>')
    s.append('<rect x="128" y="134" width="144" height="5"/><rect x="128" y="155" width="144" height="5"/>')
    for i in range(12):
        s.append(f'<rect x="{132 + i * 11.6}" y="139" width="6" height="16" class="thin"/>')
    s.append('<rect x="106" y="160" width="188" height="14"/>')
    for i in range(16):
        x = 112 + i * 11.7
        s.append(f'<path d="M{x:.1f} 174V232"/>')
    s.append('<path d="M326 96V220M320 210l6 10 6-10" class="thin"/>')
    s.append(_lbl(326, 240, "heat", "middle"))
    s.append('</g>')
    s.append(_lead(214, 92, 120, 92) + _lbl(114, 96, "sensor", "end"))
    s.append(_lead(200, 105, 120, 118) + _lbl(114, 122, "cold plate", "end"))
    s.append(_lead(162, 144, 120, 148) + _lbl(114, 152, "Peltier stages", "end"))
    s.append(_lead(140, 200, 120, 200) + _lbl(114, 204, "heat sink", "end"))
    s.append(_lbl(234, 22, "starlight", "middle"))
    return "".join(s)


def wheel():
    s = []
    s.append('<path d="M110 70L170 104L110 138L50 104Z"/>')
    s.append('<path d="M50 104L110 138V210L50 176Z"/>')
    s.append('<path d="M110 138L170 104V176L110 210Z"/>')
    s.append('<ellipse cx="110" cy="104" rx="22" ry="12" class="thin"/>')
    s.append('<ellipse cx="80" cy="157" rx="10" ry="20" transform="rotate(-28 80 157)" class="thin"/>')
    s.append('<ellipse cx="140" cy="157" rx="10" ry="20" transform="rotate(28 140 157)" class="thin"/>')
    s.append('<path d="M110 104V44M80 157L34 188M140 157L186 188" class="axis"/>')
    s.append(_lbl(110, 30, "three reaction wheels", "middle"))
    # plot
    s.append('<path d="M230 80V220H385" class="thin"/>')
    s.append('<path d="M230 120H385" class="dash"/>')
    s.append('<path d="M230 212C252 58 274 168 296 112S344 122 385 120"/>')
    s.append('<path d="M230 212C270 140 300 122 385 120" class="thin"/>')
    s.append('<path d="M230 212C248 130 286 121 385 120" class="thick"/>')
    s.append(_lbl(254, 70, "PID overshoots"))
    s.append('<path d="M232 252h20" class="thin"/><path d="M232 274h20" class="thick"/>')
    s.append(_lbl(258, 256, "LQR"))
    s.append(_lbl(258, 278, "LQR + observer"))
    s.append(_lbl(385, 236, "time", "end"))
    s.append(_lbl(224, 84, "angle", "end"))
    return "".join(s)


def pcm():
    s = []
    s.append('<path d="M60 50V240H370" class="thin"/>')
    s.append('<path d="M60 232C112 150 132 134 156 132L276 128C306 126 330 92 362 66"/>')
    s.append('<path d="M60 232C96 156 116 136 136 136L222 132C252 128 284 90 362 56" class="dash"/>')
    s.append('<path d="M156 132V250M276 128V250" class="axis"/>')
    s.append('<path d="M156 262H276M156 256v12M276 256v12" class="thin"/>')
    s.append(_lbl(216, 290, "charging window: it is melting", "middle"))
    s.append(_lbl(150, 100, "paraffin or erythritol"))
    s.append(_lbl(236, 166, "with expanded graphite"))
    s.append(_lead(226, 134, 240, 152))
    s.append(_lbl(66, 40, "temperature"))
    s.append(_lbl(370, 256, "time", "end"))
    return "".join(s)


def composite():
    s = ['<g transform="translate(-30 0)">']
    for i in range(9):
        x = 110 + i * 22
        d = f"M{x} 40" + "".join(f"Q{x + (6 if j % 2 else -6)} {40 + j * 22 + 11} {x} {40 + (j + 1) * 22}" for j in range(8))
        s.append(f'<path d="{d}" class="thin"/>')
    for j in range(9):
        y = 40 + j * 22
        d = f"M100 {y}" + "".join(f"Q{100 + i * 22 + 11} {y + (5 if i % 2 else -5)} {100 + (i + 1) * 22} {y}" for i in range(9))
        s.append(f'<path d="{d}" class="thin"/>')
    rnd = random.Random(7)
    for _ in range(70):
        s.append(f'<circle cx="{rnd.uniform(104, 294):.1f}" cy="{rnd.uniform(44, 212):.1f}" r="{rnd.uniform(1, 2.4):.1f}" class="fill"/>')
    s.append('</g>')
    for k, w in enumerate((0, 5, 10, 15)):
        x0 = 50 + k * 66
        s.append(f'<rect x="{x0}" y="232" width="44" height="34" class="thin"/>')
        for _ in range(w * 2):
            s.append(f'<circle cx="{rnd.uniform(x0 + 3, x0 + 41):.1f}" cy="{rnd.uniform(235, 263):.1f}" r="1.2" class="fill"/>')
        s.append(_lbl(x0 + 22, 282, f"{w}%", "middle"))
    s.append(_lbl(316, 92, "ramie"))
    s.append(_lbl(316, 152, "brick dust"))
    s.append(_lbl(392, 254, "by weight", "end"))
    return "".join(s)


def turbine():
    s = []
    s.append('<path d="M60 40V250H380" class="thin"/>')
    s.append('<path d="M60 70H380" class="dash"/>')
    for i in range(14):
        x = 70 + i * 22
        s.append(f'<path d="M{x} 70L{x + 14} 50" class="thin"/>')
    s.append(_lbl(380, 40, "inlet limit: what the blades survive", "end"))
    s.append('<path d="M110 220L150 140"/>')
    s.append('<path d="M150 140C200 112 262 86 320 72"/>')
    s.append('<path d="M320 72L294 190"/>')
    s.append('<path d="M294 190C230 206 170 216 110 220"/>')
    s.append('<path d="M110 220V132M320 72V180" class="axis"/>')
    for n, (x, y) in enumerate(((110, 220), (150, 140), (320, 72), (294, 190)), 1):
        s.append(f'<circle cx="{x}" cy="{y}" r="4" class="fill"/>')
        s.append(_lbl(x + (10 if n in (2, 3) else -10), y + (4 if n != 3 else 16), str(n), "start" if n in (2, 3) else "end"))
    s.append(_lbl(130, 186, "compress", "end"))
    s.append(_lbl(226, 98, "burn", "end"))
    s.append(_lbl(316, 140, "expand"))
    s.append(_lbl(200, 232, "reject heat", "middle"))
    s.append(_lbl(54, 46, "T", "end"))
    s.append(_lbl(380, 268, "s", "end"))
    return "".join(s)


def filament():
    s = []
    cx, cy = 200, 150
    rnd = random.Random(3)
    for k, ang in enumerate((-160, -100, -30, 30, 110, 170)):
        a = math.radians(ang)
        x2, y2 = cx + 190 * math.cos(a), cy + 130 * math.sin(a)
        mx, my = cx + 100 * math.cos(a + 0.35), cy + 70 * math.sin(a + 0.35)
        s.append(f'<path d="M{x2:.0f} {y2:.0f}Q{mx:.0f} {my:.0f} {cx} {cy}"/>')
        for t in (0.35, 0.6, 0.8):
            px = (1 - t) ** 2 * x2 + 2 * (1 - t) * t * mx + t * t * cx
            py = (1 - t) ** 2 * y2 + 2 * (1 - t) * t * my + t * t * cy
            s.append(f'<circle cx="{px:.0f}" cy="{py:.0f}" r="{2 + rnd.random() * 2:.1f}" class="fill"/>')
    for r in (14, 26, 40):
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" class="thin"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="6" class="fill"/>')
    s.append(_lead(222, 132, 290, 84) + _lbl(294, 80, "hub"))
    s.append(_lbl(20, 292, "gas flows in along filaments"))
    return "".join(s)


def orbit():
    s = []
    s.append('<circle cx="200" cy="150" r="14" class="fill"/>')
    for rx, ry, rot in ((70, 34, -12), (124, 58, 8), (176, 92, -6)):
        s.append(f'<ellipse cx="200" cy="150" rx="{rx}" ry="{ry}" transform="rotate({rot} 200 150)" class="thin"/>')
    pts = (("mail", 132, 132), ("calendar", 262, 170), ("people", 92, 196), ("papers", 318, 108), ("money", 40, 128), ("inbox", 360, 196))
    for t, x, y in pts:
        s.append(f'<circle cx="{x}" cy="{y}" r="5" class="bg"/>')
        s.append(_lbl(x, y - 12, t, "middle"))
    return "".join(s)


def website():
    s = []
    s.append('<rect x="40" y="40" width="320" height="220" rx="6"/>')
    s.append('<path d="M40 64H360" class="thin"/>')
    for i in range(3):
        s.append(f'<circle cx="{56 + i * 12}" cy="52" r="3" class="thin"/>')
    rnd = random.Random(11)
    for _ in range(46):
        s.append(f'<circle cx="{rnd.uniform(50, 350):.0f}" cy="{rnd.uniform(72, 190):.0f}" r="{rnd.choice((0.8, 1.2, 1.8))}" class="fill"/>')
    s.append('<path d="M40 230Q200 170 360 230" class="thin"/>')
    s.append('<path d="M64 244h80M260 244h76" class="thin"/>')
    s.append(_lbl(200, 284, "live sky over Vellore", "middle"))
    return "".join(s)


def sorter():
    s = []
    s.append('<rect x="60" y="226" width="70" height="18"/>')
    s.append('<path d="M95 226V196L170 120L250 150"/>')
    for x, y in ((95, 196), (170, 120), (250, 150)):
        s.append(f'<circle cx="{x}" cy="{y}" r="6" class="bg"/>')
    s.append('<path d="M250 150v22m-10 0h20m-20 0v12m20-12v12"/>')
    for i, t in enumerate("ABC"):
        x = 220 + i * 54
        s.append(f'<path d="M{x} 214v34h44v-34" />')
        s.append(_lbl(x + 22, 266, t, "middle"))
    for r in (10, 18, 26):
        s.append(f'<path d="M{40 - r * .2:.0f} {120 - r}A{r} {r} 0 0 1 {40 - r * .2:.0f} {120 + r}" class="thin"/>')
    s.append('<rect x="20" y="110" width="14" height="20"/>')
    s.append(_lbl(14, 160, "RFID reader"))
    s.append(_lbl(170, 104, "3-DOF arm", "middle"))
    return "".join(s)


def multirotor():
    s = []
    s.append('<path d="M110 60L290 240M290 60L110 240"/>')
    s.append('<rect x="180" y="130" width="40" height="40" class="bg"/>')
    for x, y in ((110, 60), (290, 60), (110, 240), (290, 240)):
        s.append(f'<circle cx="{x}" cy="{y}" r="42" class="dash"/>')
        s.append(f'<circle cx="{x}" cy="{y}" r="5" class="fill"/>')
    s.append(_lbl(200, 296, "thrust, props, tuning", "middle"))
    return "".join(s)


def rover():
    s = []
    s.append('<rect x="70" y="170" width="170" height="40"/>')
    for x in (90, 155, 220):
        s.append(f'<circle cx="{x}" cy="226" r="20"/><circle cx="{x}" cy="226" r="5" class="thin"/>')
    s.append('<path d="M210 170V140L280 96L340 118"/>')
    for x, y in ((210, 140), (280, 96), (340, 118)):
        s.append(f'<circle cx="{x}" cy="{y}" r="6" class="bg"/>')
    s.append('<path d="M340 118l18-10m-18 10l18 12"/>')
    s.append('<path d="M20 248H380" class="thin"/>')
    s.append(_lbl(280, 80, "arm, 10+ parts", "middle"))
    return "".join(s)


def gesture():
    s = []
    s.append('<rect x="40" y="80" width="80" height="54" rx="4"/>')
    s.append('<circle cx="80" cy="107" r="12" class="thin"/>')
    s.append('<path d="M70 134L60 160H100L90 134" class="thin"/>')
    s.append(_lbl(80, 184, "camera and OpenCV", "middle"))
    for r in (20, 34, 48):
        s.append(f'<path d="M{150} {120 - r}A{r} {r} 0 0 1 {150} {120 + r}" class="thin" transform="translate({r * .4:.0f} 0)"/>')
    s.append(_lbl(176, 60, "wireless", "middle"))
    s.append('<rect x="250" y="130" width="110" height="50" rx="4"/>')
    s.append('<rect x="290" y="142" width="30" height="20" class="thin"/>')
    s.append(_lbl(305, 124, "ESP32", "middle"))
    for x in (270, 340):
        s.append(f'<circle cx="{x}" cy="190" r="16"/>')
    s.append('<path d="M240 212H380" class="thin"/>')
    return "".join(s)


def nsss():
    s = []
    s.append('<path d="M20 290A260 260 0 0 1 380 290"/>')
    for rx, ry in ((150, 60), (190, 90)):
        s.append(f'<ellipse cx="200" cy="250" rx="{rx}" ry="{ry}" class="thin"/>')
    rnd = random.Random(5)
    for _ in range(34):
        a = rnd.uniform(math.pi, 2 * math.pi)
        rx, ry = rnd.choice(((150, 60), (190, 90)))
        x, y = 200 + rx * math.cos(a) + rnd.uniform(-6, 6), 250 + ry * math.sin(a) + rnd.uniform(-6, 6)
        s.append(f'<path d="M{x - 3:.0f} {y - 3:.0f}l6 6m0-6l-6 6" class="thin"/>')
    s.append('<rect x="276" y="34" width="84" height="104" rx="4" class="dash"/>')
    s.append('<path d="M318 34V10" class="dash"/>')
    s.append(_lbl(318, 70, "delegate", "middle"))
    s.append(_lbl(318, 92, "badge", "middle"))
    s.append(_lbl(318, 114, "unused", "middle"))
    s.append(_lbl(40, 60, "space debris"))
    return "".join(s)


def award():
    s = []
    s.append('<rect x="60" y="50" width="200" height="150"/>')
    s.append('<rect x="72" y="62" width="176" height="126" class="thin"/>')
    s.append('<path d="M100 96h120M110 118h100M120 140h80" class="thin"/>')
    s.append('<circle cx="214" cy="170" r="26" class="dash"/>')
    s.append('<path d="M200 192l-8 34 22-12 22 12-8-34" class="dash"/>')
    s.append(_lbl(160, 236, "best paper: not this one", "middle"))
    s.append('<path d="M290 120V210H380" class="thin"/>')
    s.append('<path d="M290 204C306 168 316 160 326 160L352 158C362 157 370 140 380 128"/>')
    s.append(_lbl(335, 236, "our PCM curve", "middle"))
    return "".join(s)


def nozzle():
    s = []
    s.append('<path d="M20 150H380" class="axis"/>')
    up = "M40 96H120C150 96 160 132 176 136C204 130 260 92 340 60"
    lo = "M40 204H120C150 204 160 168 176 164C204 170 260 208 340 240"
    s.append(f'<path d="{up}" class="dash"/><path d="{lo}" class="dash"/>')
    for k in range(1, 4):
        s.append(f'<path d="{up}" class="thin ghost" transform="translate(0 {-k * 5})"/>')
        s.append(f'<path d="{lo}" class="thin ghost" transform="translate(0 {k * 5})"/>')
    s.append(_lbl(40, 54, "regeneratively cooled bell nozzle"))
    s.append(_lbl(40, 74, "channels nothing on campus could cut"))
    s.append('<path d="M250 268H370M362 262l8 6-8 6" class="thin"/>')
    s.append(_lbl(380, 290, "rebuilt as the test chamber", "end"))
    return "".join(s)


def plinth():
    s = []
    s.append('<path d="M150 30L120 210M250 30L280 210" class="dash"/>')
    s.append('<ellipse cx="200" cy="210" rx="80" ry="12" class="thin"/>')
    s.append('<rect x="140" y="214" width="120" height="70"/>')
    s.append(_lbl(200, 150, "reserved", "middle"))
    return "".join(s)


DRAWINGS = {
    "static-fire-chamber": chamber, "tec-cooler": tec, "attitude-control": wheel,
    "pcm-storage": pcm, "ramie-composite": composite, "gas-turbine-review": turbine,
    "hub-filament": filament, "orbit": orbit, "seds-website": website,
    "rfid-sorter": sorter, "multirotor": multirotor, "rover-arm": rover,
    "gesture-robot": gesture, "nsss": nsss, "best-paper": award,
    "bell-nozzle": nozzle, "reserved": plinth,
}


def svg(slug, title):
    body = DRAWINGS[slug]()
    return (f'<svg class="draw" viewBox="0 0 400 300" role="img" aria-label="Line drawing: {title}">'
            f'{body}</svg>')
