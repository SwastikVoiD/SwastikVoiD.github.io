"""Dust: a black, one-light version of the site. Every page is a real page; links swap the words while the dust carries on."""
import base64, html, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.environ.get("SITE_REPO") or os.path.dirname(HERE); BASE = "/versions/dust/"
e = html.escape; MAIL = "swastikdpatnaik@gmail.com"
B = lambda h, t, shape=None, **k: dict(h=h, t=t, **({"shape": shape} if shape else {}), **k)

# ------------------------------------------------------------------ projects: one page each
# beats: heading, words, and how the camera sees it. shot = turn, height, distance, look-at x y z, roll. ex = how far apart, x = as light only.
WORK = [
 dict(id="static-fire-chamber", shape="chamber", title="Static-fire test chamber", when="2026", state="In design", role="With Navyaa Nayak", tools="Fusion 360, five-axis CAM", shot="-.35,.12,6.6", one="A small rocket chamber that fires on its side.",
  beats=[B("One set of hardware, two kinds of test", "It runs cold flow first, with compressed air through the injector. Then the same parts run hot. Nothing is swapped in between.", shot="-1.0,.2,4.2,-.6,0,0", shot2="-.6,.1,4.0,-.2,0,0"),
         B("Bolted, so it can come apart", "Every part is sized for the machines on campus. No brazing and no welding, so a burnt liner is a new liner and not a new engine.", ex=1, shot="-.12,.26,10.4,.5,0,0", shot2=".12,.22,10,.5,0,0", marks=[("-1.9,.55,.3", "-70,-90", "Injector"), ("-.4,.45,.4", "-30,-130", "Cooled liner"), ("1.75,.66,.2", "20,-110", "Water sleeve"), ("3.1,.8,.1", "50,-90", "Exit flange")]),
         B("It has not been lit yet", "The flame here is a render. The toolpaths and machining plan are done. The machine, the budget and a safe test site come next.", shot=".95,.1,4.6,.9,0,0", shot2=".7,.08,4.9,1,0,0")]),
 dict(id="gas-turbine", shape="turbine", title="What limits a gas turbine", when="2025 to now", state="Ongoing", role="Team of five", tools="MATLAB, ANSYS", shot="-.35,.12,6.8", one="More than 200 papers on one question.",
  beats=[B("Two hundred papers", "The question is old, so we started by reading. I reviewed and coded more than 50 of the papers myself.", shape="papers", mode=1, shot=".2,.12,8.4", shot2="-.1,.06,6.6"),
         B("How hot can it run?", "Hotter gas means more work from the same fuel. The first blades after the burner take the worst of it, so the metal sets the limit.", shot=".5,.1,3.4,.75,.1,0", shot2=".25,.12,3.2,.8,.1,0"),
         B("Where does the pressure go?", "Every stage, bend and gap loses a little. The review follows those losses from the inlet to the exhaust.", ex=1, shot="-.4,.24,8.6,0,.1,0", shot2="-.15,.2,8.4,0,.1,0", marks=[("-1.42,.75,.4", "-60,-110", "Compressor"), ("-.05,.72,.35", "0,-150", "Burners"), ("1.0,.6,.5", "80,-110", "Turbine")]),
         B("My part", "I checked the trends with MATLAB cycle models and ANSYS flow runs. It has since grown into a turbine model a few of us are experimenting with.", shot="-1.1,.1,6.2", shot2="-.8,.14,6")]),
 dict(id="attitude-control", shape="satellite", title="Holding a spacecraft steady", when="2026", state="Paper written", role="First author", tools="Control design, simulation", shot=".1,.1,6.8", one="Four spinning wheels turn a satellite without burning fuel.",
  beats=[B("Nudge it", "Sunlight and gravity keep pushing a satellite off target. Move your pointer across it and watch it correct itself.", shot=".5,.16,3.6,0,.1,0", shot2=".25,.2,3.4,0,.1,0"),
         B("Turn a wheel, turn the craft", "Spin a wheel one way and the body turns the other. Four of them, tilted, can point it anywhere. I compared three ways of deciding how hard to spin them.", ex=1, shot=".2,.2,9.6", shot2="-.05,.16,9.4", marks=[(".25,.2,.3", "120,-60", "Reaction wheels"), ("-2.3,.3,.2", "-20,-100", "Solar panel"), (".12,1.8,.1", "60,-60", "Antenna")]),
         B("Better aim, not more speed", shape="screen:plot", mode=1, t="Adding a disturbance observer did not make it settle faster. It made it point better: a third less error normally, and 44 percent less across random trials. The curves here are a sketch, not the paper's data.", shot="-.1,.08,7.2,0,.1,0", shot2=".12,.04,6.2,0,.15,0"),
         B("Where it stands", shape="news:attitude", mode=2, t="Written with Mahir Khan, Navyaa Nayak and Savir Ghai, and revised after peer review. It is looking for a venue.", shot="0,.05,8.2", shot2="-.1,.02,6.4,0,.5,0")]),
 dict(id="hub-filament", shape="hub", title="Where star-forming gas puts its energy", when="2026", state="Paper in preparation", role="Co-author", tools="Python, analytical modelling", shot=".25,.34,7.2", one="Stars often form where long threads of gas meet.",
  beats=[B("Threads, and a hub", "Gas runs down the filaments and piles up in the middle. That is where the clusters are born.", shot=".9,.12,4.2,.3,0,0", shot2=".6,.1,3.4,.1,0,0"),
         B("Follow the energy", "Most studies measure one moment. We built a framework that follows gravity, motion and the light of new stars from the first infall until the gas is blown away.", shot="-.3,.9,8.6", shot2="-.6,1.05,8.2"),
         B("More threads, more stars?", shape="news:hub", mode=1, t="Only under certain conditions, and the paper says which. Prepared for IAU Symposium 412 with Anirudhan S, Sriranjani J and Dr. Arun Tom Mathew.", shot=".1,.05,8.2", shot2="-.1,.02,6.4,0,.5,0")], link=("https://github.com/SwastikVoiD/hfs-energy-partition", "Code on GitHub")),
 dict(id="camera-cooling", shape="camera", title="Cooling a camera that watches the sky", when="Summer 2026", state="Done", role="Research intern, PRL Ahmedabad", tools="Thermal simulation, CAD", shot="-.05,.12,6.2", one="Astronomy cameras get noisier as they warm up.",
  beats=[B("Noise is heat", "A warm sensor makes its own signal. On a long, faint exposure that signal hides the stars, so the sensor has to be kept cold.", shot=".35,.05,3.0,.25,0,.3", shot2=".15,.03,2.7,.25,0,.3"),
         B("Move the heat away", "I spent the summer simulating thermoelectric cooling for scientific cameras. This is a generic camera, drawn for the site. It is not the design.", ex=1, shot=".25,.22,8.2", shot2=".05,.18,8", marks=[("0,.8,1.3", "-40,-100", "Housing"), ("0,.4,.2", "0,-150", "Sensor"), ("0,.8,-1.2", "50,-90", "Heat sink")]),
         B("What it changed", "Astronomy and Astrophysics Division, under Mr. J S S V Prasad Neelam, 11 May to 10 July 2026. It is the project that made me want to work where engineering meets space science.", shot="-.6,.1,5.8", shot2="-.4,.1,5.6")]),
 dict(id="pcm-storage", shape="pcm", title="Storing heat in a melting solid", when="2026", state="Presented at InDecarb 2026", role="With Navyaa Nayak, Rushi Mahajan, Arushi and Dr. N. Govindha Rasu", tools="MATLAB", shot=".1,.16,6.8", one="Some solids soak up a lot of heat while they melt. They just do it slowly.",
  beats=[B("Watch the front", "Heat comes in through the tubes and the melt spreads outward from them. Graphite speeds it up, but takes the place of material that stores heat.", shot=".25,.75,3.8,0,.55,0", shot2=".05,.9,3.5,0,.6,0"),
         B("How much graphite is worth it?", "Most designs assume steady heat. Sun and factory waste heat come and go, so we asked whether the best mix changes.", ex=1, shot=".2,.2,8.6", shot2="0,.16,8.4", marks=[("0,1.85,.4", "90,-40", "Header"), (".6,.9,0", "130,20", "Tubes"), ("-.6,.4,.6", "-90,-60", "Melting solid")]),
         B("It depends on the clock", shape="news:pcm", mode=2, t="If each heat cycle fits inside the charging time, a steady design loses about 1 percent. If the cycle is longer, it can lose up to 6.3.", shot="0,.05,8.2", shot2="-.1,.02,6.4,0,.5,0")]),
 dict(id="ramie-composite", shape="weave", title="Ramie fibre and brick dust", when="2026", state="Samples in testing", role="With Prof. Gaurav Gupta", tools="Composite fabrication", shot=".6,.42,6.6", one="A plate made from plant fibre and a waste material.",
  beats=[B("Woven, then filled", "Ramie is one of the strongest plant fibres. We weave it, then fill the matrix with red brick dust that would otherwise be thrown away.", shot=".5,.5,2.7,.2,.4,.2", shot2=".8,.42,2.5,.1,.4,.2"),
         B("Four recipes", "Plates at 0, 5, 10 and 15 percent brick dust by weight. Does it make them stronger, or just heavier?", ex=1, shot=".7,.2,7.6", shot2=".95,.16,7.4"),
         B("Waiting on the numbers", "The samples are out for mechanical testing. The paper is drafted, and the results go in when the tests come back.", shot="1.3,.3,6.4", shot2="1.5,.34,6.2")]),
 dict(id="multirotor", shape="quad", title="Making a quadcopter fly well", when="2025", state="Done", role="Team RotorFPV", tools="Flight mechanics, simulation", shot=".4,.24,6.4", one="Thrust, weight, propellers and control.",
  beats=[B("Fly it", "Move your pointer. The frame tilts, and the thrust goes where the frame points.", shot=".9,.1,3.4,.5,0,.3", shot2=".7,.14,3.2,.5,0,.3"),
         B("Everything is a trade", "A bigger propeller lifts more and answers slower. I ran thrust-to-weight budgets and propeller studies, then checked the frame against its limits.", ex=1, shot=".5,.34,8.2,0,.2,0", shot2=".25,.3,8,0,.2,0", marks=[("0,1.3,0", "90,-50", "Battery"), ("-.12,.6,0", "-140,-50", "Electronics"), ("1.35,.4,1.2", "-90,90", "Motor and propeller")]),
         B("Tuned", "Stability simulation first, then control tuning until it held still when told to and moved when asked.", shot="-.3,.8,6.2", shot2="-.5,.9,6")]),
 dict(id="rover-arm", shape="arm", title="An arm for a desert rover", when="2025", state="Done", role="Designer", tools="Fusion 360", shot=".5,.16,6.6", one="Drawn in more than ten parts.",
  beats=[B("It follows you", "Move your pointer and the arm works out its own joint angles to reach for it.", shot=".9,.14,3.8,.6,.7,0", shot2=".7,.1,3.6,.6,.7,0"),
         B("Made to be made", "I placed the actuators, designed the parts for manufacture, and checked the assembly and its motion.", shot="-.6,.14,6.6", shot2="-.35,.1,6.4")]),
 dict(id="rfid-sorter", shape="sorter", title="RFID sorting arm", when="2025 to 2026", state="Prototype", role="Design lead", tools="CAD, ESP32, RFID", shot=".5,.3,6.6", one="It reads the tag, then decides where the part goes.",
  beats=[B("An arm instead of a conveyor", "Most sorters use a belt and gates. This one uses a three-axis arm, so there are fewer moving parts.", shot=".9,.35,4.4,-.4,-.3,.3", shot2=".65,.3,4.2,-.4,-.3,.3"),
         B("Two bins or more", "I led the design: the full CAD assembly and the system diagram. Adding a category means adding a bin.", shot="-.4,.6,6.6", shot2="-.6,.7,6.4")]),
 dict(id="gesture-robot", shape="hand", title="A robot you drive with your hand", when="2025", state="Done", role="Builder", tools="ESP32, OpenCV, Python", shot=".15,.04,7", one="My first robot.",
  beats=[B("Twenty-one points", "A laptop camera watches your hand and OpenCV tracks it in real time. These are the points a hand tracker looks for.", shot="-.35,.1,3.9,0,1,0", shot2="-.1,.06,3.7,0,.9,0"),
         B("Then it moves", "The gesture becomes a command, the command goes to an ESP32 without a wire, and the wheels turn.", shot=".5,.16,4,0,-1.2,0", shot2=".3,.12,3.8,0,-1.2,0")]),
 dict(id="orbit", shape="screen:orbit", title="Orbit", when="2026", state="In daily use", role="Solo", tools="Node.js, SQLite, Google APIs", shot="-.05,.06,7.4,0,-.1,0", one="One place for everything to circle.",
  beats=[B("The problem was me", shape="orbit", mode=1, t="Mail, calendar, people, papers, opportunities and money were all in different places. I kept losing things between them.", ex=.9, shot=".6,.3,6.2", shot2=".35,.24,6"),
         B("So I built a hub", shape="screen:orbit", mode=1, t="A desktop app that sits next to my notes, with a daily brief and application tracking. A Telegram bot catches things from my phone. The screen here is drawn for the site, with nothing of mine on it.", shot=".7,.12,4.4,.5,.3,0", shot2=".45,.08,4.8,.2,.2,0")]),
 dict(id="seds-website", shape="screen:seds", title="A website for a student space chapter", when="2026", state="Test build", role="Built for SEDS VIT", tools="JavaScript, Supabase", shot="-.05,.06,7.4,0,-.1,0", one="It opens with the sky over Vellore.",
  beats=[B("Real stars", shape="sky", mode=2, t="The chapter site draws its star map from the Yale Bright Star Catalogue. Orion and the Plough are in their true places here too.", shot=".7,.06,6,0,0,0", shot2=".5,.1,5,0,0,0"),
         B("A door behind it", shape="screen:seds", mode=1, t="Members sign in to a hub where project leads build their own pages, with access set by role.", shot="1.0,.14,5.2,0,.2,0", shot2=".7,.1,5.6,0,.2,0")], link=("https://seds-vellore.github.io/sedsvit-site/", "See the test build")),
]
FAIL = [
 dict(id="space-debris", shape="debris", title="The conference we never reached", when="2025, with the SEDS VIT team", shot=".2,.2,6.8", shot2="-.1,.16,6.2", t="We spent months on ideas for clearing space debris for the National Students' Space Symposium. The work was ready. The trip was not.", kept="It was my first real look at research, and at how hard debris is to clean up. Most of what I have written since started there."),
 dict(id="bell-nozzle", shape="nozzle", title="The nozzle we could not make", when="2026, with Navyaa Nayak", shot="0,-.05,6.8", shot2=".3,-.12,6.2", t="Sixty-odd cooling channels, a good presentation, and no machine on campus that could cut it.", kept="I wanted to build something, not just present it. So it became the test chamber."),
 dict(id="best-paper", shape="news:second", title="Second place is not a prize", when="2026, InDecarb", shot=".05,.05,8", shot2="-.12,.02,6.2,0,.5,0", t="We hoped for the best paper award. It went to an industry case study that spoke to the room better than we did.", kept="Good results do not explain themselves. I am learning to."),
]
PAPERS = [("PID, LQR and disturbance-observer LQR for reaction-wheel spacecraft attitude control", "Swastik D. Patnaik, Mahir Khan, Navyaa Nayak, Savir Ghai", "Manuscript", "attitude-control"),
 ("Optimal expanded-graphite loading of PCM storage under intermittent heat", "Swastik D. Patnaik, Navyaa Nayak, Rushi Mahajan, Arushi, N. Govindha Rasu", "Presented, InDecarb 2026", "pcm-storage"),
 ("An energy-partition framework for hub-filament systems", "Anirudhan S, Sriranjani J, Swastik D. Patnaik, Arun Tom Mathew", "In preparation", "hub-filament"),
 ("A ramie fibre and red brick dust composite", "Swastik D. Patnaik, with Prof. Gaurav Gupta", "Waiting on test results", "ramie-composite"),
 ("What limits a gas turbine: a review of the Brayton cycle", "A team of five, including Swastik D. Patnaik", "Ongoing", "gas-turbine")]
PATH = [("2026 to now", "Project Manager, SEDS India", "Coordinating 15+ student chapters across the country."), ("May to July 2026", "Research intern, Physical Research Laboratory", "Astronomy and Astrophysics Division, Ahmedabad."), ("2025 to now", "Events Head, SEDS VIT", "Before that Junior Core, Senior Core and R&D Head."), ("February to September 2025", "Core team, Team RotorFPV", "Multirotor simulation, propellers and control tuning."), ("2024 to 2028", "B.Tech, Mechanical Engineering", "VIT Vellore.")]
SKILLS = [("Design", "SolidWorks, Fusion 360, CAM, GD&T"), ("Analysis", "MATLAB, ANSYS, control design, thermal simulation"), ("Electronics", "ESP32, embedded systems, ROS, OpenCV"), ("Software", "Python, Node.js, SQL, JavaScript, Git")]

# ------------------------------------------------------------------ pieces
class Site:
    def __init__(s, base, inline=False): s.base, s.inline = base, inline
    def url(s, key): return ("#" + key) if s.inline else s.base + ("" if key == "home" else key + "/")
def attrs(shape, obj="right", **k):
    return f'data-shape="{e(shape)}" data-obj="{obj}"' + "".join(f' data-{a}="{e(str(v))}"' for a, v in k.items() if v not in (None, ""))
def marks(m): return '<ul class="marks">' + "".join(f'<li data-p="{p}" data-d="{d}">{e(t)}</li>' for p, d, t in m) + "</ul>" if m else ""
def scene(inner, shape, obj="right", cls="", mk=None, id=None, **k):
    return f'<section class="scene {cls}"{f" id={chr(34)}{id}{chr(34)}" if id else ""} {attrs(shape, obj, **k)}><div class="pin"><div class="txt">{inner}</div></div>{marks(mk)}</section>'
ln = lambda t: f'<span class="ln"><span>{e(t)}</span></span>'

def work_page(S, p, nxt):
    side = ["left", "right"]; out = [scene(f'<h1>{ln(p["title"])}</h1><p class="lead rv">{e(p["one"])}</p><dl class="facts rv">' + "".join(f'<div><dt class="mono">{k}</dt><dd>{e(v)}</dd></div>' for k, v in (("When", p["when"]), ("Status", p["state"]), ("Role", p["role"]), ("Tools", p["tools"]))) + "</dl>", p["shape"], "mid", "title", shot=p["shot"], mode=2, lift=.075, seam=.3)]
    for i, b in enumerate(p["beats"]):
        o = side[(i + 1) % 2]; out.append(scene(f'<h2>{ln(b["h"])}</h2><p class="rv">{e(b["t"])}</p>', b.get("shape", p["shape"]), o, "beat", b.get("marks"), shot=b.get("shot"), shot2=b.get("shot2"), ex=b.get("ex"), mode=b.get("mode")))
    lk = f'<p class="rv"><a class="lnk" href="{p["link"][0]}">{e(p["link"][1])}</a></p>' if p.get("link") else ""
    out.append(scene(f'{lk}<p class="mono rv">Next</p><h2><a class="next" data-shape="{nxt["shape"]}" href="{S.url("work/" + nxt["id"] if not S.inline else nxt["id"])}">{ln(nxt["title"])}</a></h2><p class="rv"><a class="lnk" href="{S.url("work")}">All work</a></p>', p["shape"], "mid", "last", shot=".5,.5,9.5", shot2=".7,.6,10.5"))
    return "".join(out)
def index_page(S, items, head, key):
    rows = "".join(f'<li><a href="{S.url(key(p))}" data-shape="{p["shape"]}" data-shot="{p["shot"]}"><b>{e(p["title"])}</b><span class="mono">{e(p["when"])}</span></a></li>' for p in items)
    return f'<section class="scene index-scene" {attrs(items[0]["shape"], "right", seam=.55, shot=items[0]["shot"])}><div class="index"><h1 class="mono">{e(head)}</h1><ol>{rows}</ol></div></section>'
def foot(S, extra=""):
    return f'<p class="mail rv"><a href="mailto:{MAIL}">{MAIL}</a></p><ul class="links rv"><li><a href="https://www.linkedin.com/in/swastik813/">LinkedIn</a></li><li><a href="https://github.com/SwastikVoiD">GitHub</a></li>{extra}</ul>'

def solo(S):
    W = {w["id"]: w for w in WORK}; P = {}
    pick = lambda id, h, name, obj, shot, shot2, mode, one=None: scene(f'<h2>{ln(W[id]["title"])}</h2><p class="rv">{e(one or W[id]["one"])}</p><p class="rv"><a class="lnk" href="{S.url("work/" + id)}">Open project</a></p>', W[id]["shape"], obj, "pick", h=h, name=name, shot=shot, shot2=shot2, mode=mode)
    P["home"] = ("Swastik D. Patnaik", "Mechanical engineering student at VIT Vellore building things for space.", "".join([
        scene('<h1 class="ghosted">Swastik Debesh Patnaik</h1><p class="lead rv">Mechanical engineer in training.<br>I want to build things for space.</p><p class="cue mono rv">Scroll to push</p>', "text:Swastik|Patnaik", "mid", "hero", seam=.55, h=.06, name="Start", shot="0,.03,7", shot2="0,.0,6.2", floor=.55, **{"shape-tall": "text:Swastik|Debesh|Patnaik"}),
        scene(f'<h2>{ln("Everything starts as a stone at the bottom of a hill.")}</h2><p class="rv">I push. Some of it reaches the top.</p>', "boulder", "right", "say", h=.12, name="The stone", shot=".5,.1,7.4", shot2=".15,.02,6.2", mode=2),
        pick("static-fire-chamber", .28, "Test chamber", "left", "-.7,.16,7.2", "-.25,.1,6", 0),
        pick("multirotor", .44, "Quadcopter", "right", ".8,.3,6.8", ".35,.2,5.6", 3),
        pick("gas-turbine", .60, "Gas turbine", "left", "-.7,.2,7", "-.3,.1,5.9", 1),
        pick("attitude-control", .78, "Satellite", "right", ".5,.2,7", ".1,.08,5.9", 2),
        pick("hub-filament", 1.0, "Star-forming gas", "left", ".25,.5,8", ".6,.24,6", 1),
        scene(f'<h2>{ln("Then it rolls back down.")}</h2><p class="rv">Three things did not work. I kept something from each.</p><p class="rv"><a class="lnk" href="{S.url("failures")}">See the failures</a></p>', "fall", "mid", "say", h=.5, name="The fall", shot="0,-.1,7.4", shot2="0,-.3,6.4", mode=4, floor=.3),
        scene(f'<h2>{ln("Same stone. Three seams of light.")}</h2><p class="rv">I am looking for summer 2027 research and internships in propulsion, thermal systems and space instruments.</p>' + foot(S, f'<li><a href="{S.url("work")}">All thirteen projects</a></li>'), "stone3", "right", "end", h=.06, name="Again", shot="-.4,.1,7", shot2="-.1,.04,6.2", mode=4)]))
    P["work"] = ("Work", "Every project, each with its own page.", index_page(S, WORK, "Thirteen projects", lambda p: "work/" + p["id"]))
    for i, w in enumerate(WORK): P["work/" + w["id"]] = (w["title"], w["one"], work_page(S, w, WORK[(i + 1) % len(WORK)]))
    P["failures"] = ("Failures", "Three things that did not work, and what was kept.", scene(f'<h1>{ln("Three things that did not work")}</h1><p class="lead rv">Each one left something in the stone.</p>', "fall", "mid", "title", shot="0,-.1,7.4", shot2="0,-.3,6.4", mode=4, floor=.3)
        + "".join(scene(f'<h2>{ln(f["title"])}</h2><p class="mono rv">{e(f["when"])}</p><p class="rv">{e(f["t"])}</p><p class="kept rv"><span class="mono">What I kept</span>{e(f["kept"])}</p>', f["shape"], ["right", "left"][i % 2], "beat", id=f["id"], shot=f["shot"], shot2=f["shot2"], mode=4) for i, f in enumerate(FAIL))
        + scene(f'<h2>{ln("It goes back up")}</h2><p class="rv">Three seams, one for each. Then I push it again.</p><p class="rv"><a class="lnk" data-shape="chamber" href="{S.url("work")}">All work</a></p>', "stone3", "mid", "last", shot=".2,.1,5", shot2="-.1,.06,6.6"))
    news = {"attitude-control": "attitude", "pcm-storage": "pcm", "hub-filament": "hub", "ramie-composite": "ramie", "gas-turbine": "turbine"}
    P["papers"] = ("Papers", "Papers written, presented and in progress.", f'<section class="scene index-scene" {attrs("news:attitude", "right", seam=.45, shot="0,.03,7.4", floor=.4)}><div class="index paper-index"><h1 class="mono">Papers</h1><ol>' + "".join(f'<li><a href="{S.url("work/" + s)}" data-shape="news:{news[s]}" data-shot="{".08,.03,7.4" if i % 2 else "-.08,.03,7.4"}"><b>{e(t)}</b><span class="by">{e(a)}</span><span class="mono">{e(st)}</span></a></li>' for i, (t, a, st, s) in enumerate(PAPERS)) + "</ol></div></section>")
    P["about"] = ("About", "Who I am, where I have worked, and how to reach me.", scene(f'<h1>{ln("Mechanical engineer by degree. Space person by choice.")}</h1><p class="rv">A summer at the Physical Research Laboratory settled it. I want to work where engineering meets space science, on propulsion, thermal systems and the instruments that go with them.</p>', "stone3", "left", "say", shot=".6,.1,5.8,0,0,0", shot2=".2,.06,6.8")
        + f'<section class="scene flow" {attrs("sky", "right", shot="0,.1,7", shot2=".3,.3,6", mode=1)}><div class="page"><h2>{ln("Where I have been")}</h2><ol class="path">' + "".join(f'<li class="rv"><span class="mono">{e(a)}</span><b>{e(b)}</b><span>{e(c)}</span></li>' for a, b, c in PATH) + f'</ol><h2>{ln("What I use")}</h2><dl class="facts wide rv">' + "".join(f'<div><dt class="mono">{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in SKILLS) + '</dl></div></section>'
        + scene(f'<h2>{ln("Write to me")}</h2><p class="rv">Open to summer 2027 research and internships. I am in Vellore, India, and can travel.</p>' + foot(S, '<li><a href="/">The museum</a></li>'), "boulder", "mid", "end", id="contact", shot="-.3,.1,6.8", shot2="0,.06,6.2"))
    return P, [("work", "Work"), ("failures", "Failures"), ("papers", "Papers"), ("about", "About")], "Swastik D. Patnaik"

def shell(S, key, title, desc, body, nav, who, css, js, tpl=""):
    navs = "".join(f'<li><a href="{S.url(k)}"{" data-root=1" if k == "work" else ""}>{e(n)}</a></li>' for k, n in nav)
    t = who if key == "home" else f"{title} | {who}"
    og = "" if S.inline else f'<meta property="og:title" content="{e(t)}"><meta property="og:image" content="https://swastikvoid.github.io/versions/shots/dust.jpg"><link rel="preload" href="{S.base}fonts/tektur.woff2" as="font" type="font/woff2" crossorigin>'
    return f'''<!doctype html>
<html lang="en" data-base="{S.base}" data-view="{key}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(t)}</title><meta name="description" content="{e(desc)}"><meta name="theme-color" content="#343a46">{og}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23343a46'/%3E%3Cpath d='M6 20l3-12 11-4 7 9-3 13-12 3z' fill='%23cfd3d8'/%3E%3Cpath d='M9 8l8 9-3 12M17 17l10-4' fill='none' stroke='%23000' stroke-width='2'/%3E%3C/svg%3E">
{css}<script>document.documentElement.classList.add('js')</script></head>
<body><a class="skip" href="#view">Skip to content</a><canvas id="gl" aria-hidden="true"></canvas><div class="veil" aria-hidden="true"></div>
<header><a class="name" href="{S.url("home")}">{e(who)}</a><nav aria-label="Pages"><ul>{navs}</ul></nav><button type="button" id="sound" aria-pressed="false">Sound off</button><button type="button" id="menu-open">Menu</button></header>
<main id="view" data-view="{key}">{body}</main>
<svg id="overlay" aria-hidden="true"><path id="lines" d="M0 0"/></svg><i id="bar" aria-hidden="true"></i>
<nav id="hill" aria-label="Places on the hill"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><i id="stone" aria-hidden="true"></i></nav>
<dialog id="menu" aria-label="Menu"><button type="button" id="menu-close">Close</button><ul><li><a href="{S.url("home")}">Home</a></li>{navs}</ul></dialog>
{tpl}{js}</body></html>'''
def build():
    subprocess.run(["npx", "esbuild", "src/main.js", "--bundle", "--minify", "--format=iife", "--target=es2021", "--legal-comments=none", "--outfile=dist/app.js", "--log-level=error"], cwd=HERE, check=True)
    css, js = open(f"{HERE}/dust.css").read(), open(f"{HERE}/dist/app.js").read(); N = f"{HERE}/node_modules/@fontsource-variable"
    F = {"tektur": f"{N}/tektur/files/tektur-latin-wght-normal.woff2", "lexend": f"{N}/lexend/files/lexend-latin-wght-normal.woff2", "gothic": f"{HERE}/node_modules/@fontsource/unifrakturmaguntia/files/unifrakturmaguntia-latin-400-normal.woff2", "playfair": f"{N}/playfair-display/files/playfair-display-latin-wght-normal.woff2", "mono": f"{N}/martian-mono/files/martian-mono-latin-wght-normal.woff2"}
    if "--studio" in sys.argv:
        from studio_content import studio
        for k, p in F.items(): css = css.replace(f"FONTS{k}.woff2", "data:font/woff2;base64," + base64.b64encode(open(p, "rb").read()).decode())
        S = Site("", True); P, nav, who, meta = studio(S); tpl = "".join(f'<template data-view="{k}" data-title="{e(who if k == "home" else t + " | " + who)}">{b}</template>' for k, (t, d, b) in P.items())
        out = shell(S, "home", *P["home"], nav, who, f"<style>{css}</style>", "<script>" + js.replace("</script", "<\\/script") + "</script>", tpl).replace("</title>", "</title>" + meta, 1); os.makedirs(f"{HERE}/dist/studio", exist_ok=True); open(f"{HERE}/dist/studio/index.html", "w").write(out); print("studio", len(P)); return
    out = REPO + BASE; os.makedirs(out + "fonts", exist_ok=True); css = css.replace("FONTS", "fonts/")
    for k, p in F.items(): open(f"{out}fonts/{k}.woff2", "wb").write(open(p, "rb").read())
    open(out + "app.js", "w").write(js); open(out + "style.css", "w").write(css); import hashlib; v = hashlib.md5((js + css).encode()).hexdigest()[:8]
    S = Site(BASE); P, nav, who = solo(S)
    for k, (t, d, b) in P.items():
        f = out + ("" if k == "home" else k + "/"); os.makedirs(f, exist_ok=True); open(f + "index.html", "w").write(shell(S, k, t, d, b, nav, who, f'<link rel="stylesheet" href="{BASE}style.css?{v}">', f'<script src="{BASE}app.js?{v}" defer></script>'))
    print("built", len(P), "pages")
if __name__ == "__main__": build()
