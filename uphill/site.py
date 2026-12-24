"""Uphill: builds the solo page into the site repo, or (with --studio) a second set of words as one file."""
import base64, html, os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("SITE_REPO") or os.path.dirname(HERE)
e = html.escape
MAIL = "swastikdpatnaik@gmail.com"

# shape = object in src/models.js and scene in src/world.js. h = height on the hill (0 to 1). obj = side the object sits on.
SOLO = [
 dict(id="top", shape="boulder", name="Start", h=.10, alt="Vellore, on the ground", obj="right", hero=True, title="Swastik D. Patnaik",
      text="I study mechanical engineering and want to build things for space. Most of that is uphill.", cue="Scroll to push"),
 dict(id="rover-arm", shape="arm", name="Rover arm", h=.14, alt="On the ground", obj="right", title="An arm for a desert rover", meta="2025, done. Designer.",
      text="A robotic arm for a desert rover, drawn in more than ten parts. Move your pointer and it will reach for it.",
      more=["Modelled in Fusion 360 with assembly checks and motion studies.", "I placed the actuators and designed the parts so they could actually be made.",
            "Two smaller machines came from the same year: a robot you drive with your hand (OpenCV and an ESP32), and an RFID sorting arm that replaces a conveyor."],
      facts=[("Tools", "Fusion 360"), ("Role", "Designer"), ("Year", "2025")], link=("/exhibits/rover-arm/", "Drawing in the museum")),
 dict(id="ramie-composite", shape="weave", name="Ramie and brick dust", h=.19, alt="On the ground", obj="left", title="Ramie fibre and brick dust", meta="2026, samples in testing. With Prof. Gaurav Gupta.",
      text="A composite made from woven plant fibre and a waste material. Does brick dust make it stronger, or just heavier?",
      more=["Woven ramie in a matrix filled with red brick dust.", "Plates made at 0, 5, 10 and 15 percent brick dust by weight.", "Samples are out for mechanical testing. The paper is drafted, and the results go in when the tests come back."],
      facts=[("Method", "Composite fabrication"), ("Guide", "Prof. Gaurav Gupta"), ("Status", "Waiting on test results")], link=("/exhibits/ramie-composite/", "Drawing in the museum")),
 dict(id="static-fire-chamber", shape="chamber", name="Static-fire chamber", h=.24, alt="Test stand, on the ground", obj="right", title="Static-fire test chamber", meta="2026, in design. With Navyaa Nayak.",
      text="A small rocket chamber, fired on its side, that runs cold-flow and hot-fire tests on the same hardware. The flame here is a render. It has not been lit yet.",
      more=["Sized so it can be machined on campus and bolted together, with no brazing.", "It started as a cooled bell nozzle nobody could make. That story is on the way down.", "Five-axis toolpaths and a machining plan are done in Fusion 360. The machine, the budget and a test site come next."],
      facts=[("Tools", "Fusion 360, five-axis CAM"), ("With", "Navyaa Nayak"), ("Status", "In design")], link=("/exhibits/static-fire-chamber/", "Drawing in the museum")),
 dict(id="pcm-storage", shape="pcm", name="Heat in a melting solid", h=.30, alt="On the ground", obj="left", title="Storing heat in a melting solid", meta="2026, presented at InDecarb 2026.",
      text="Some materials store a lot of heat while they melt, but melt slowly. Graphite speeds them up and takes up room. We worked out how much is worth adding when the heat comes and goes.",
      more=["A one-dimensional model of a shell-and-tube store, with erythritol and a paraffin.", "If each heat cycle fits inside the charging time, a design made for steady heat loses about 1 percent. If the cycle is longer, it can lose up to 6.3 percent.", "I presented it at InDecarb 2026. The best paper award went elsewhere; that is on the way down too."],
      facts=[("Tools", "MATLAB"), ("With", "Navyaa Nayak, Rushi Mahajan, Arushi, Dr. N. Govindha Rasu"), ("Venue", "InDecarb 2026")], link=("/exhibits/pcm-storage/", "Drawing in the museum")),
 dict(id="multirotor", shape="quad", name="Quadcopter", h=.40, alt="120 m, where drones fly", obj="right", title="Making a quadcopter fly well", meta="2025, done. Team RotorFPV.",
      text="Thrust, weight, propellers and control tuning for a racing quadcopter. Move your pointer to fly it.",
      more=["Stability simulation and thrust-to-weight budgets.", "Propeller trade studies.", "Tuned the control response and checked it against structural limits."],
      facts=[("Work", "Flight mechanics, simulation"), ("Team", "RotorFPV"), ("Year", "2025")], link=("/exhibits/multirotor/", "Drawing in the museum")),
 dict(id="camera-cooling", shape="camera", name="Camera cooling", h=.50, alt="2 km, where telescopes sit", obj="left", title="Cooling a camera that watches the sky", meta="Summer 2026. Physical Research Laboratory, Ahmedabad.",
      text="Astronomy cameras get noisier as they warm up. I spent a summer at PRL studying how to keep the sensor cold.",
      more=["Astronomy and Astrophysics Division, under Mr. J S S V Prasad Neelam, 11 May to 10 July 2026.", "A simulation study of thermoelectric cooling for scientific cameras. The model shown here is a generic camera, not the design.", "It is the project that made me want to work where engineering meets space science."],
      facts=[("Role", "Summer research intern"), ("Where", "PRL, Ahmedabad"), ("Status", "Done")], link=("/exhibits/tec-cooler/", "Drawing in the museum")),
 dict(id="gas-turbine", shape="turbine", name="Gas turbine", h=.62, alt="11 km, where airliners cruise", obj="right", title="What limits a gas turbine", meta="2025 to now. A team of five.",
      text="More than 200 papers on one question: how hot can it run, what can the metal take, and where does the pressure go? Scroll faster to spin it up.",
      more=["I reviewed and coded more than 50 of the papers.", "Trends were checked with MATLAB cycle models and ANSYS flow runs.", "It has since grown into a gas turbine model that a few of us are experimenting with."],
      facts=[("Tools", "MATLAB, ANSYS"), ("Team", "Five people"), ("Status", "Ongoing")], link=("/exhibits/gas-turbine-review/", "Drawing in the museum")),
 dict(id="attitude-control", shape="satellite", name="Holding steady", h=.76, alt="550 km, low Earth orbit", obj="left", title="Holding a spacecraft steady", meta="2026, paper written. First author.",
      text="Four spinning wheels turn a satellite without burning fuel. I compared three ways of controlling them. Knock it with your pointer and watch it settle.",
      more=["PID, LQR, and LQR with a disturbance observer, under the same disturbances.", "The observer does not settle faster. It points better: a third less error in the normal case, and 44 percent less across random trials.", "Written with Mahir Khan, Navyaa Nayak and Savir Ghai. Revised after peer review, and now looking for a venue."],
      facts=[("Role", "First and corresponding author"), ("Work", "Control design, simulation"), ("Status", "Manuscript")], link=("/exhibits/attitude-control/", "Drawing in the museum")),
 dict(id="orbit", shape="orbit", name="Orbit", h=.88, alt="35,786 km, geostationary", obj="right", title="Orbit", meta="2026, in daily use. Solo.",
      text="Mail, calendar, people, papers, opportunities and money were all in different places. So I built one place for them to circle.",
      more=["A desktop app that sits next to my notes, with a daily brief and application tracking.", "A Telegram bot catches things from my phone."],
      facts=[("Built with", "Node.js, SQLite, Google APIs"), ("Role", "Solo"), ("Status", "In daily use")], link=("/exhibits/orbit/", "Drawing in the museum")),
 dict(id="hub-filament", shape="hub", name="Star-forming gas", h=1.0, alt="Light-years away", obj="left", title="Where star-forming gas puts its energy", meta="2026, paper in preparation.",
      text="Stars often form where long filaments of gas meet. We are working out how these systems share their energy between gravity, motion and the light of new stars.",
      more=["An analytical framework that follows a hub-filament system from infall to dispersal.", "More filaments only help star formation under certain conditions, and the paper says which.", "Prepared for IAU Symposium 412 with Anirudhan S, Sriranjani J and Dr. Arun Tom Mathew."],
      facts=[("Tools", "Python, analytical modelling"), ("Role", "Co-author"), ("Code", "Public repository")], link=("https://github.com/SwastikVoiD/hfs-energy-partition", "Code on GitHub")),
 dict(id="down", shape="fall", name="Over the top", h=.93, alt="Over the top", obj="mid", fall=True, turn=True, title="Then it rolls back down.",
      text="Three things that did not work, and what each one left in the stone."),
 dict(id="space-debris", shape="debris", name="Never reached", h=.72, alt="800 km, the debris belt", obj="right", fall=True, title="The conference we never reached", meta="2025, missed. SEDS VIT team.",
      text="We spent months on ideas for clearing space debris. The work was ready. The trip was not.", kept="It was my first real look at research, and at how hard debris is to clean up. Most of what I have written since started there."),
 dict(id="bell-nozzle", shape="nozzle", name="Impossible nozzle", h=.38, alt="80 km, where things burn up", obj="left", fall=True, title="The nozzle we could not make", meta="2026, abandoned. With Navyaa Nayak.",
      text="Sixty-odd cooling channels, a good presentation, and no machine on campus that could cut it.", kept="I wanted to build something, not just present it. So it became the test chamber you passed on the way up."),
 dict(id="best-paper", shape="mic", name="Second place", h=.10, alt="Back on the ground", obj="right", fall=True, title="Second place is not a prize", meta="2026, InDecarb.",
      text="We hoped for the best paper award. It went to an industry case study that spoke to the room better than we did.", kept="Good results do not explain themselves. I am learning to."),
 dict(id="again", shape="stone3", name="Again", h=.03, alt="Vellore, at the bottom again", obj="right", fall=True, end=True, title="Same stone. Three seams of gold.",
      text="I am looking for summer 2027 research and internships in propulsion, thermal systems and space instruments."),
]

try:
    from studio_content import STUDIO, ALT_DESC, ALT_NAME, ALT_LINES  # optional second set of words
except ImportError:
    STUDIO, ALT_DESC, ALT_NAME, ALT_LINES = [], '', '', []

def scene(s, studio):
    a = f'id="{s["id"]}" data-shape="{s["shape"]}" data-name="{e(s["name"])}" data-h="{s["h"]}" data-alt="{e(s["alt"])}" data-obj="{s["obj"]}"' + (' data-fall="1"' if s.get("fall") else "")
    cls = "scene" + (" hero" if s.get("hero") else "") + (" turn" if s.get("turn") else "") + (" end" if s.get("end") else "") + (" kept-scene" if s.get("kept") else "")
    if s.get("hero"):
        w = "".join(f'<span class="ln"><span>{e(x)}</span></span> ' for x in (["Swastik", "Debesh", "Patnaik"] if not studio else ALT_LINES))
        inner = f'<h1 aria-label="{e(s["title"])}">{w}</h1><p class="lead rv">{e(s["text"])}</p><p class="cue rv">{e(s["cue"])}</p>'
    else:
        inner = f'<h2><span class="ln"><span>{e(s["title"])}</span></span></h2>'
        if s.get("meta"): inner += f'<p class="meta rv">{e(s["meta"])}</p>'
        inner += f'<p class="lead rv">{e(s["text"])}</p>'
        if s.get("kept"): inner += f'<p class="kept rv"><b>What I kept</b> {e(s["kept"])}</p>'
        if s.get("more"):
            inner += f'<button class="btn rv" type="button" data-open>Look closer</button>'
            facts = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in s.get("facts", []))
            lk = f'<p><a href="{s["link"][0]}">{e(s["link"][1])}</a></p>' if s.get("link") and not studio else ""
            inner += f'<div class="more" hidden><h2>{e(s["title"])}</h2><p class="lead">{e(s["text"])}</p>' + "".join(f"<p>{e(p)}</p>" for p in s["more"]) + f"<dl>{facts}</dl>{lk}</div>"
        if s.get("end"):
            inner += f'<p class="mail rv"><a href="mailto:{MAIL}">{MAIL}</a></p><ul class="links rv"><li><a href="https://www.linkedin.com/in/swastik813/">LinkedIn</a></li><li><a href="https://github.com/SwastikVoiD">GitHub</a></li>' + ("" if studio else '<li><a href="/reading-room/">Papers</a></li><li><a href="/">The museum</a></li>') + f'</ul><button class="btn rv" type="button" data-go="top">Push it again</button>'
    return f'<section class="{cls}" {a}><div class="pin"><div class="txt">{inner}</div></div></section>'

def page(data, studio, css, js):
    up = [s for s in data if not s.get("fall") and not s.get("hero")]; dn = [s for s in data if s.get("kept")]
    li = lambda L: "".join(f'<li><a href="#{s["id"]}" data-to="{s["id"]}"><b>{e(s["title"])}</b><span>{e(s.get("meta", ""))}</span></a></li>' for s in L)
    extra = "" if studio else '<h3>Not on the hill</h3><ul><li><a href="/exhibits/rfid-sorter/"><b>RFID sorting arm</b><span>2025 to 2026, prototype</span></a></li><li><a href="/exhibits/gesture-robot/"><b>A robot you drive with your hand</b><span>2025, done</span></a></li><li><a href="/exhibits/seds-website/"><b>A website for a student space chapter</b><span>2026, test build</span></a></li></ul>'
    m = f'<h3>{"Work" if studio else "The way up"}</h3><ul>{li(up)}</ul>' + (f"<h3>The way down</h3><ul>{li(dn)}</ul>" if dn else "") + extra
    who = ALT_NAME if studio else "Swastik D. Patnaik"
    desc = ALT_DESC if studio else "Mechanical engineering student at VIT Vellore building things for space. One stone, pushed uphill through every project, and back down through the ones that failed."
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(who)}{"" if studio else ": uphill"}</title><meta name="description" content="{e(desc)}">{'<meta name="robots" content="noindex">' if studio else ''}<meta name="theme-color" content="#27405a">
{'' if studio else '<meta property="og:title" content="Swastik D. Patnaik: uphill"><meta property="og:image" content="https://swastikvoid.github.io/versions/shots/uphill.jpg"><link rel="preload" href="fonts/display.woff2" as="font" type="font/woff2" crossorigin>'}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M6 20l3-12 11-4 7 9-3 13-12 3z' fill='%238d7f74'/%3E%3Cpath d='M9 8l8 9-3 12M17 17l10-4' fill='none' stroke='%23ffb45a' stroke-width='2'/%3E%3C/svg%3E">
{css}
<script>document.documentElement.classList.add('js')</script></head>
<body><a class="skip" href="#{data[1]["id"]}">Skip to the work</a>
<canvas id="gl" aria-hidden="true"></canvas><div class="scrim" aria-hidden="true"></div>
<header><a class="name" href="#top" data-go="top">{e(who)}</a><nav><button type="button" id="menu-open">All work</button><button type="button" id="sound" aria-pressed="false">Sound off</button><a href="#again" data-go="again">Contact</a></nav></header>
<main>{"".join(scene(s, studio) for s in data)}</main>
<div class="gauge"><p id="alt" aria-live="off"></p><nav id="hill" aria-label="Places on the hill"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><i id="stone" aria-hidden="true"></i></nav></div>
<dialog id="sheet" aria-label="Project details"><div id="sheet-body"></div><div class="sheet-nav"><button type="button" id="prev"><small>Before</small><span></span></button><button type="button" id="next"><small>After</small><span></span></button></div><button type="button" id="sheet-close" class="btn">Close</button><p class="hint">Drag to turn it</p></dialog>
<dialog id="menu" aria-label="All work"><div class="menu-in"><button type="button" id="menu-close" class="btn">Close</button>{m}</div></dialog>
{js}</body></html>'''

if __name__ == "__main__":
    subprocess.run(["npx", "esbuild", "src/main.js", "--bundle", "--minify", "--format=iife", "--target=es2021", "--legal-comments=none", "--outfile=dist/app.js", "--log-level=error"], cwd=HERE, check=True)
    css = open(f"{HERE}/uphill.css").read(); js = open(f"{HERE}/dist/app.js").read()
    F = {"display.woff2": "node_modules/@fontsource/special-gothic-expanded-one/files/special-gothic-expanded-one-latin-400-normal.woff2", "text.woff2": "node_modules/@fontsource-variable/special-gothic/files/special-gothic-latin-wght-normal.woff2"}
    if "--studio" in sys.argv:
        for k, p in F.items(): css = css.replace(f"fonts/{k}", "data:font/woff2;base64," + base64.b64encode(open(f"{HERE}/{p}", "rb").read()).decode())
        os.makedirs(f"{HERE}/dist/studio", exist_ok=True)
        open(f"{HERE}/dist/studio/index.html", "w").write(page(STUDIO, True, f"<style>{css}</style>", "<script>" + js.replace("</script", "<\\/script") + "</script>"))
    else:
        out = f"{REPO}/versions/uphill"; os.makedirs(f"{out}/fonts", exist_ok=True)
        for k, p in F.items(): open(f"{out}/fonts/{k}", "wb").write(open(f"{HERE}/{p}", "rb").read())
        open(f"{out}/app.js", "w").write(js); open(f"{out}/style.css", "w").write(css)
        v = str(abs(hash(js + css)) % 10**8)
        open(f"{out}/index.html", "w").write(page(SOLO, False, f'<link rel="stylesheet" href="style.css?{v}">', f'<script src="app.js?{v}" defer></script>'))
    print("built")
