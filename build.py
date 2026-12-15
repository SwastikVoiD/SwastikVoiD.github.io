"""Builds the whole site. All content lives here. Run: python3 build.py"""
import html
import os
from drawings import svg

ROOT = os.path.dirname(os.path.abspath(__file__))
EMAIL = "swastikdpatnaik@gmail.com"
# Engineering Instagram account: set to its full URL to show it everywhere, e.g. "https://www.instagram.com/<handle>/"
INSTAGRAM = None


def load_posts():
    """Markdown posts from posts/*.md (newest first). Files starting with _ or README are skipped."""
    import glob, re
    try:
        import markdown
        md = lambda t: markdown.markdown(t, extensions=["extra"])
    except ImportError:
        md = lambda t: "".join(f"<p>{html.escape(p)}</p>" for p in t.split("\n\n") if p.strip())
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "posts", "*.md")), reverse=True):
        name = os.path.basename(f)
        if name.startswith("_") or name.lower() == "readme.md":
            continue
        text = open(f, encoding="utf-8").read()
        meta = {}
        m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
        if m:
            for line in m.group(1).splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
            text = text[m.end():]
        slug = re.sub(r"^\d{4}-\d{2}-\d{2}-", "", name[:-3])
        out.append(dict(slug=slug, title=meta.get("title", slug), date=meta.get("date", name[:10]),
                        summary=meta.get("summary", ""), body=md(text)))
    return out


POSTS = load_posts()

ROOMS = [
    # key, path, name, short line
    ("foyer", "", "Foyer", "Where the visit starts."),
    ("trying", "trying/", "Gallery of Trying", "Everything I have built, tried or am still building."),
    ("failure", "failure/", "Museum of Failure", "Work that went wrong, and what I kept from it."),
    ("reading", "reading-room/", "Reading Room", "Papers and reviews, finished and unfinished."),
    ("desk", "visitor-desk/", "Visitor desk", "Who I am, where I have worked, how to reach me."),
]
ROOM = {r[0]: r for r in ROOMS}

# ---------------------------------------------------------------- objects
# room: trying | failure. kind = which wing of the gallery.
# span: columns on the gallery wall (of 12). drop: how far it hangs down (px).
EXHIBITS = [
    dict(slug="static-fire-chamber", room="trying", acc="T-2026.01", kind="Propulsion",
         title="Static-fire test chamber", year="2026", status="In design",
         medium="Fusion 360, five-axis CAM, machine design", credit="With Navyaa Nayak",
         span=7, drop=0,
         tried="A small rocket-engine test chamber, fired horizontally, that uses one set of hardware for both cold-flow and hot-fire runs. It is sized so it can be machined on campus.",
         notes=["Started as a regeneratively cooled bell nozzle for a machining course.",
                "Redesigned as a scaled-down chamber that can take different propellants.",
                "Full five-axis toolpaths and a machining plan in Fusion 360."],
         stands="Still in design. The machine, the budget and a test site come next."),
    dict(slug="tec-cooler", room="trying", acc="T-2026.02", kind="Thermal",
         title="Cooling a camera that watches the sky", year="2026", status="Done",
         medium="Thermal simulation, CAD", credit="Summer research intern, Physical Research Laboratory, Ahmedabad",
         span=5, drop=96,
         tried="Scientific sCMOS cameras used in astronomy get noisier as they warm up. I studied a two-stage thermoelectric (Peltier) cooler to keep the sensor cold.",
         notes=["Astronomy and Astrophysics Division, under Mr. J S S V Prasad Neelam, 11 May to 10 July 2026.",
                "Simulation study of the Peltier stages, the heat sink and the sensor temperature.",
                "Presented as my VIT industrial internship (BMEE399J)."],
         stands="Finished. It is the project that made me want to work where engineering meets space science."),
    dict(slug="attitude-control", room="trying", acc="T-2026.03", kind="Space science",
         title="Holding a spacecraft steady", year="2026", status="Paper",
         medium="MATLAB, control design", credit="First and corresponding author, with Mahir Khan, Navyaa Nayak and Savir Ghai",
         span=5, drop=40,
         tried="Three ways to point a spacecraft with reaction wheels, compared under the same disturbances: PID, LQR, and LQR with a disturbance observer on top.",
         notes=["Simulated attitude regulation with external disturbances.",
                "Added a disturbance observer to LQR (DOBC-LQR).",
                "Led the revision after review and resubmitted it."],
         stands="Provisionally accepted at IEEE INDICON 2026; revision submitted."),
    dict(slug="pcm-storage", room="trying", acc="T-2026.04", kind="Thermal",
         title="Storing heat in a melting solid", year="2026", status="Presented",
         medium="Experiments and analysis", credit="With my InDecarb co-authors",
         span=7, drop=-30,
         tried="Phase-change materials such as paraffin and erythritol store heat while they melt. We studied how adding expanded graphite changes how fast and how much they charge.",
         notes=["When the heat source runs longer than the charging window, expanded graphite is usually not needed.",
                "There is a design penalty once that ratio goes above one.",
                "Presented at InDecarb 2026."],
         stands="Presented in December 2026. See the Museum of Failure for how the award went."),
    dict(slug="ramie-composite", room="trying", acc="T-2026.05", kind="Materials",
         title="Ramie fibre and brick dust", year="2026", status="Testing",
         medium="Composite fabrication", credit="With Prof. Gaurav Gupta",
         span=6, drop=60,
         tried="A natural-fibre composite: woven ramie in a matrix filled with red brick dust, a waste material, to see what the filler does to strength.",
         notes=["Plates made at 0, 5, 10 and 15 percent brick dust by weight.",
                "Samples sent out for mechanical testing.",
                "Paper drafted; results go in once the tests are back."],
         stands="Waiting on test results."),
    dict(slug="gas-turbine-review", room="trying", acc="T-2025.06", kind="Propulsion",
         title="What limits a gas turbine", year="2025–26", status="Ongoing",
         medium="Literature review, MATLAB, ANSYS", credit="Team of five",
         span=6, drop=0,
         tried="A structured review of more than 200 papers on the Brayton cycle: how hot the turbine inlet can run, what the materials allow, and where pressure is lost.",
         notes=["I reviewed and coded more than 50 of the papers.",
                "Checked the trends with MATLAB cycle models and ANSYS flow runs."],
         stands="Ongoing."),
    dict(slug="hub-filament", room="trying", acc="T-2026.07", kind="Space science",
         title="Where star-forming gas puts its energy", year="2026", status="In preparation",
         medium="Analytical framework, Python", credit="With Anirudhan S, Sriranjani J and Dr. Arun Tom Mathew",
         span=5, drop=30,
         tried="Stars often form where long filaments of gas meet in a hub. We are building a framework for how energy is split between gravity, turbulence and flow in these systems.",
         notes=["Written for the hub-filament systems work around IAU Symposium 412.",
                "Code and paper kept in a public repository."],
         stands="Paper in preparation."),
    dict(slug="orbit", room="trying", acc="T-2026.08", kind="Software",
         title="Orbit", year="2026", status="Building",
         medium="Node.js, SQLite, Google APIs, Obsidian", credit="Solo",
         span=7, drop=-20,
         tried="My own hub for work and life, next to my notes: mail, calendar, people, papers, opportunities and money in one place, with a Telegram bot for capturing things from my phone.",
         notes=["Google sign-in for mail and calendar.",
                "A daily brief, application tracking and a research base.",
                "Phone capture through a Telegram bot."],
         stands="In daily use and still being built."),
    dict(slug="seds-website", room="trying", acc="T-2026.09", kind="Software",
         title="A website for a student space chapter", year="2026", status="Test build",
         medium="HTML, CSS, JavaScript, Supabase", credit="Built for SEDS VIT",
         span=6, drop=50, url="https://seds-vellore.github.io/sedsvit-site/",
         tried="A new chapter website with a live sky over Vellore, a log of every project, and a members-only hub where project leads can build their own pages.",
         notes=["Star map drawn from the Yale Bright Star Catalogue.",
                "Members' hub with role-based access on Supabase."],
         stands="Public test build on GitHub Pages."),
    dict(slug="gesture-robot", room="trying", acc="T-2025.13", kind="Robotics",
         title="A robot you drive with your hand", year="2025", status="Done",
         medium="ESP32, OpenCV, Python", credit="Builder",
         span=6, drop=0,
         tried="A wheeled robot driven by hand gestures: OpenCV tracks the hand on a laptop and sends commands wirelessly to an ESP32.",
         notes=["Real-time hand tracking with OpenCV.", "Wireless motor control on the ESP32."],
         stands="Done. My first robot."),
    dict(slug="rfid-sorter", room="trying", acc="T-2025.10", kind="Robotics",
         title="RFID sorting arm", year="2025–26", status="Prototype",
         medium="CAD, ESP32, RFID", credit="Design lead",
         span=4, drop=0,
         tried="A sorter that reads RFID tags and moves parts with a three-axis arm instead of a conveyor and diverters.",
         notes=["Full CAD assembly and system block diagram.",
                "Sorts into two or more categories with fewer moving parts than a conveyor line."],
         stands="Prototype."),
    dict(slug="multirotor", room="trying", acc="T-2025.11", kind="Robotics",
         title="Making a quadcopter fly well", year="2025", status="Done",
         medium="Flight mechanics, simulation", credit="Team RotorFPV",
         span=4, drop=70,
         tried="Flight-mechanics work for FPV quadcopters: stability simulation, thrust-to-weight budgets, propeller choice and control tuning.",
         notes=["Thrust-to-weight and propeller trade studies.",
                "Tuned the control response and checked it against structural limits."],
         stands="Done."),
    dict(slug="rover-arm", room="trying", acc="T-2025.12", kind="Robotics",
         title="An arm for a desert rover", year="2025", status="Done",
         medium="Fusion 360", credit="Designer",
         span=4, drop=20,
         tried="A robotic arm for a desert rover, modelled in more than ten parts with assembly checks and motion studies.",
         notes=["Actuator placement and design for manufacture.",
                "Motion analysis of the full assembly."],
         stands="Done."),
    # ---------------- failure wing
    dict(slug="best-paper", room="failure", acc="F-2026.01", kind="Failure",
         title="Second place is not a prize", year="2026", status="Lost",
         medium="A conference paper and a presentation", credit="InDecarb 2026",
         span=7, drop=0,
         tried="We presented our phase-change storage paper at InDecarb 2026 and hoped for the best paper award.",
         broke="The award went to an industry case study. It was a good one, and it was probably more relevant to the room than our paper.",
         kept="Good results do not explain themselves. I need to get much better at presenting and explaining my own work, and I am working on it.",
         stands=""),
    dict(slug="nsss", room="failure", acc="F-2025.02", kind="Failure",
         title="The conference we never reached", year="2025", status="Missed",
         medium="Research on space debris mitigation", credit="SEDS VIT team",
         span=5, drop=80,
         tried="We spent the start of the year preparing ideas on space debris mitigation for the National Students' Space Symposium.",
         broke="We could not attend because of logistics. The work was ready; the trip was not.",
         kept="It was my first real look at research culture, and at how hard debris mitigation actually is. Most of what I have written since started there.",
         stands=""),
    dict(slug="bell-nozzle", room="failure", acc="F-2026.03", kind="Failure",
         title="The nozzle we could not make", year="2026", status="Abandoned",
         medium="Fusion 360, CAM", credit="With Navyaa Nayak",
         span=6, drop=20,
         tried="For a machining course I designed a regeneratively cooled bell nozzle, cooling channels and all.",
         broke="It made a good presentation and an impossible part. Nothing on campus could machine those channels.",
         kept="I wanted to build something, not just present it. So it became the static-fire test chamber in the Gallery of Trying.",
         stands="", link="static-fire-chamber"),
    dict(slug="reserved", room="failure", acc="F-2026.04", kind="Failure",
         title="Space reserved", year="", status="Open",
         medium="", credit="",
         span=6, drop=90,
         tried="Some projects failed in ways I have not written up yet. This plinth is kept for the next one.",
         broke="", kept="", stands="", quiet=True),
]
BY = {e["slug"]: e for e in EXHIBITS}
TRYING = [e for e in EXHIBITS if e["room"] == "trying"]
FAILURE = [e for e in EXHIBITS if e["room"] == "failure"]

PAPERS = [
    ("PID, LQR and disturbance-observer LQR for reaction-wheel spacecraft attitude control",
     "<b>Swastik D. Patnaik</b>, Mahir Khan, Navyaa Nayak, Savir Ghai", "IEEE INDICON 2026",
     "Provisionally accepted", "attitude-control"),
    ("Phase-change material thermal energy storage", "<b>Swastik D. Patnaik</b> and co-authors",
     "InDecarb 2026", "Presented", "pcm-storage"),
    ("An energy-partition framework for hub-filament systems",
     "Anirudhan S, Sriranjani J, <b>Swastik D. Patnaik</b>, Arun Tom Mathew", "Star formation",
     "In preparation", "hub-filament"),
    ("A ramie fibre and red brick dust composite", "<b>Swastik D. Patnaik</b>, with Prof. Gaurav Gupta",
     "Natural fibre composites", "Testing", "ramie-composite"),
    ("Efficiency of gas turbines: a review of the Brayton cycle", "A team of five, including <b>Swastik D. Patnaik</b>",
     "Review paper", "Ongoing", "gas-turbine-review"),
]

PROVENANCE = [
    ("2026 to now", "Project Manager", "SEDS India",
     "Coordinate 15+ chapters across India: deadlines, workflow, and projects and events that span chapters."),
    ("May to July 2026", "Summer research intern", "Physical Research Laboratory, Ahmedabad",
     "Astronomy and Astrophysics Division. Thermoelectric cooling for scientific sCMOS cameras."),
    ("2025 to 2026", "Junior Core, Senior Core, then R&D Head", "SEDS VIT",
     "Led five or more technical events on space technology and ran the chapter's technical projects."),
    ("February to September 2025", "Core team member", "Team RotorFPV",
     "Multirotor stability and aerodynamic simulation, propeller selection and control tuning."),
    ("2024 to 2028", "B.Tech, Mechanical Engineering", "VIT Vellore", ""),
]

SKILLS = [("Design", "SolidWorks, Fusion 360, CAM, GD&T, machine design"),
          ("Analysis", "MATLAB, ANSYS, control design, thermal simulation"),
          ("Electronics", "ESP32, embedded systems, ROS, OpenCV"),
          ("Software", "Python, Node.js, SQL, HTML, CSS, JavaScript, Git"),
          ("Languages", "English, Hindi, Odia, German (A1)")]

FONTS = ""

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
           "%3Crect width='32' height='32' fill='%2322372E'/%3E%3Crect x='7' y='7' width='18' height='18' fill='none' "
           "stroke='%23C49B5A' stroke-width='2'/%3E%3C/svg%3E")

e_ = html.escape


def rel(depth):
    return "../" * depth


def nav(room, r):
    items = []
    for key, path, name, _ in ROOMS:
        cur = ' aria-current="page"' if key == room else ""
        items.append(f'<a href="{r}{path}"{cur} data-room-link="{key}">{name}</a>')
    return "".join(items)


def page(room, depth, title, desc, main, extra_class=""):
    r = rel(depth)
    return f"""<!doctype html>
<html lang="en" data-room="{room}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)}</title>
<meta name="description" content="{e_(desc)}">
<meta property="og:title" content="{e_(title)}">
<meta property="og:description" content="{e_(desc)}">
<link rel="icon" href="{FAVICON}">
<link rel="preload" href="{r}assets/fonts/gloock-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}assets/site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="{extra_class}">
<a class="skip" href="#main">Skip to content</a>
<header class="sign">
  <a class="brand" href="{r}">Swastik D. Patnaik</a>
  <nav class="rooms" aria-label="Rooms">{nav(room, r)}</nav>
  <button class="map-btn" type="button" aria-expanded="false" aria-controls="map-sheet">Rooms</button>
</header>
<div class="map-sheet" id="map-sheet" hidden>
  <nav aria-label="Rooms">{''.join(f'<a href="{r}{p}"{" aria-current=page" if k == room else ""}><span>{n}</span><small>{s}</small></a>' for k, p, n, s in ROOMS)}</nav>
</div>
<main id="main">
{main}
</main>
<footer class="info">
  <div>
    <p class="info-title">Visitor information</p>
    <p>Open to summer 2027 research and internships in propulsion, thermal systems and space instrumentation.</p>
  </div>
  <ul>
    <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
    <li><a href="https://github.com/SwastikVoiD">GitHub</a></li>
    <li><a href="https://www.linkedin.com/in/swastik813/">LinkedIn</a></li>
    {f'<li><a href="{INSTAGRAM}">Instagram</a></li>' if INSTAGRAM else ''}
    <li>Vellore, India</li>
  </ul>
  <p class="fine">Every drawing on this site is a line drawing of the real object, made for it.</p>
</footer>
<div class="spot" aria-hidden="true"></div>
<script src="{r}assets/site.js" defer></script>
</body>
</html>
"""


def placard(e, r, link=True, heading="h3"):
    line2 = ", ".join(x for x in (e.get("year"),) if x)
    t = e_(e["title"])
    title = f'<a href="{r}exhibits/{e["slug"]}/">{t}</a>' if link else t
    med = f'<p class="med">{e_(e["medium"])}</p>' if e.get("medium") else ""
    cred = f'<p class="cred">{e_(e["credit"])}</p>' if e.get("credit") else ""
    st = f'<span class="state">{e_(e["status"])}</span>' if e.get("status") else ""
    return (f'<div class="placard"><p class="acc"><span>{e["acc"]}</span>{st}</p>'
            f'<{heading} class="ptitle">{title}{", " + line2 if line2 else ""}</{heading}>{med}{cred}</div>')


def frame(e, big=False):
    cls = "case" if e["room"] == "failure" else "frame"
    q = " quiet" if e.get("quiet") else ""
    return (f'<div class="{cls}{q}{" big" if big else ""}" data-obj="{e["slug"]}">'
            f'{svg(e["slug"], e["title"])}</div>')


def work(e, r):
    return (f'<article class="work" data-kind="{e_(e["kind"])}" style="--span:{e["span"]};--drop:{e["drop"]}px">'
            f'<a class="hit" href="{r}exhibits/{e["slug"]}/" aria-label="{e_(e["title"])}">{frame(e)}</a>'
            f'{placard(e, r)}'
            + (f'<p class="kept"><span>What I kept</span>{e_(e["kept"])}</p>' if e.get("kept") and e["room"] == "failure" else "")
            + '</article>')


# ---------------------------------------------------------------- pages
def floor_plan(r):
    rooms = [
        ("trying", 20, 20, 300, 270, 1),
        ("failure", 340, 20, 280, 150, 1),
        ("reading", 340, 190, 280, 100, 1),
        ("foyer", 20, 310, 420, 110, 1),
        ("desk", 460, 310, 160, 110, 1),
    ]
    out = []
    for key, x, y, w, h, _ in rooms:
        _, path, name, _ = ROOM[key]
        here = key == "foyer"
        out.append(f'<a href="{r}{path}" class="plan-room" data-plan="{key}" aria-label="{name}">'
                   f'<rect x="{x}" y="{y}" width="{w}" height="{h}"/>'
                   f'<text x="{x + 18}" y="{y + 34}" class="plan-name">{name}</text>'
                   + (f'<circle cx="{x + w - 40}" cy="{y + h / 2 + 8}" r="6" class="here"/>'
                      f'<text x="{x + w - 54}" y="{y + h / 2 + 13}" text-anchor="end" class="plan-small">You are here</text>' if here else "")
                   + '</a>')
    # what hangs in each room, drawn small
    inside = []
    for i in range(len(TRYING)):  # frames along the gallery walls
        if i < 6:
            inside.append(f'<rect x="{44 + i * 42}" y="84" width="26" height="6" class="obj"/>')
        elif i < 10:
            inside.append(f'<rect x="28" y="{116 + (i - 6) * 40}" width="6" height="24" class="obj"/>')
        else:
            inside.append(f'<rect x="{110 + (i - 10) * 56}" y="{190 + (i % 2) * 40}" width="22" height="22" class="obj"/>')
    for i in range(len(FAILURE)):  # cases on plinths
        inside.append(f'<rect x="{372 + i * 60}" y="104" width="30" height="30" class="obj{" open" if i == len(FAILURE) - 1 else ""}"/>')
    for i in range(3):  # reading desks
        inside.append(f'<rect x="{372 + i * 82}" y="244" width="56" height="16" class="obj"/>')
    inside.append('<rect x="490" y="370" width="100" height="18" class="obj"/>')  # the desk
    doors = [(150, 306, 60, 8), (336, 80, 8, 50), (336, 220, 8, 40), (444, 340, 12, 50), (420, 172, 60, 14)]
    d = "".join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" class="door"/>' for x, y, w, h in doors)
    counts = {"trying": f"{len(TRYING)} objects", "failure": f"{len(FAILURE) - 1} objects and one empty plinth",
              "reading": f"{len(PAPERS)} papers", "desk": "About me, and how to get in touch"}
    guide = "".join(
        f'<li><a href="{r}{ROOM[k][1]}" data-plan-link="{k}"><span class="g-name">{ROOM[k][2]}</span>'
        f'<span class="g-line">{ROOM[k][3]}</span><span class="g-count">{counts[k]}</span></a></li>'
        for k in ("trying", "failure", "reading", "desk"))
    return f"""
<section class="plan-wrap" aria-labelledby="plan-h">
  <div class="plan-head">
    <h2 id="plan-h">Floor plan</h2>
    <p>Four rooms. Start anywhere.</p>
  </div>
  <div class="plan-grid">
    <svg class="plan" viewBox="0 0 640 440" role="group" aria-label="Floor plan of the site">{''.join(out)}<g aria-hidden="true">{''.join(inside)}</g>{d}</svg>
    <ol class="guide">{guide}</ol>
  </div>
</section>"""


def build_foyer():
    r = rel(0)
    recent = [BY[s] for s in ("static-fire-chamber", "tec-cooler", "attitude-control")]
    shelf = "".join(work(dict(e, span=4, drop=d), r) for e, d in zip(recent, (0, 48, 16)))
    q = BY["best-paper"]
    main = f"""
<section class="hero">
  <a class="hung" href="{r}exhibits/{BY["pcm-storage"]["slug"]}/" aria-label="Newest object: {e_(BY["pcm-storage"]["title"])}">
    <svg class="wire" viewBox="0 0 300 72" preserveAspectRatio="none" aria-hidden="true"><path d="M150 2L18 72M150 2L282 72"/><circle cx="150" cy="3" r="3"/></svg>
    {frame(BY["pcm-storage"])}
    <span class="hung-label">Newest object: {e_(BY["pcm-storage"]["title"])}</span>
  </a>
  <h1 class="wall"><span>A museum of failure</span> <span>and a gallery of trying.</span></h1>
  <div class="hero-foot">
    <p class="lede">I'm Swastik, a mechanical engineering student at VIT Vellore. This is my work, hung on walls: the projects that worked, the ones that didn't, and what each one taught me.</p>
    <a class="enter" href="{r}trying/">Enter the gallery</a>
  </div>
</section>
{floor_plan(r)}
<section class="room-section" aria-labelledby="now-h">
  <div class="sec-head"><h2 id="now-h">On the wall now</h2><a href="{r}trying/">All {len(TRYING)} objects</a></div>
  <div class="hang">{shelf}</div>
</section>
<section class="excerpt" aria-labelledby="ex-h">
  <p class="ex-from" id="ex-h">From the Museum of Failure</p>
  <blockquote><p>{e_(q["kept"])}</p></blockquote>
  <a href="{r}exhibits/{q["slug"]}/">{e_(q["title"])}, {q["year"]}</a>
</section>"""
    return page("foyer", 0, "Swastik D. Patnaik: a museum of failure and a gallery of trying",
                "The work of Swastik D. Patnaik, mechanical engineering student at VIT Vellore: propulsion, thermal systems and space science.",
                main, "foyer-page")


def build_trying():
    r = rel(1)
    kinds = ["All"] + sorted({e["kind"] for e in TRYING})
    chips = "".join(f'<button type="button" class="chip" aria-pressed="{str(k == "All").lower()}" data-kind="{e_(k)}">{e_(k)}</button>' for k in kinds)
    walls = "".join(work(e, r) for e in TRYING)
    main = f"""
<section class="room-head">
  <h1 class="room-title">Gallery of Trying</h1>
  <p class="lede">Everything here was an attempt. Some are finished, some are still on the bench, and a few changed shape halfway. Each label says what I tried and where it stands.</p>
</section>
<div class="filters" role="group" aria-label="Show objects by field">{chips}</div>
<section class="hang wide" aria-label="Objects">{walls}</section>
<p class="room-exit">Next room: <a href="{r}failure/">Museum of Failure</a></p>"""
    return page("trying", 1, "Gallery of Trying · Swastik D. Patnaik",
                "Projects in propulsion, thermal systems, space science, robotics and software.", main)


def build_failure():
    r = rel(1)
    walls = "".join(work(e, r) for e in FAILURE)
    main = f"""
<section class="room-head">
  <h1 class="room-title">Museum of Failure</h1>
  <p class="lede">Most portfolios leave failure out. This room keeps it in. Each object here went wrong in some way, and each label says what broke and what I kept.</p>
</section>
<section class="hang wide cases" aria-label="Objects">{walls}</section>
<p class="room-exit">Next room: <a href="{r}reading-room/">Reading Room</a></p>"""
    return page("failure", 1, "Museum of Failure · Swastik D. Patnaik",
                "Work that went wrong, and what Swastik kept from it.", main)


def build_reading():
    r = rel(1)
    rows = "".join(
        f'<li class="paper"><p class="p-venue">{e_(v)}</p><h2 class="p-title"><a href="{r}exhibits/{s}/">{e_(t)}</a></h2>'
        f'<p class="p-auth">{a}</p><p class="p-state">{e_(st)}</p></li>'
        for t, a, v, st, s in PAPERS)
    main = f"""
<section class="room-head">
  <h1 class="room-title">Reading Room</h1>
  <p class="lede">Papers and reviews, from control theory to star formation. Most are under review, so copies are on request: write to <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
</section>
<ol class="papers">{rows}</ol>
<section class="notes" aria-labelledby="notes-h">
  <h2 id="notes-h">Notes and essays</h2>
  {notes_html(r)}
</section>
<p class="room-exit">Next room: <a href="{r}visitor-desk/">Visitor desk</a></p>"""
    return page("reading", 1, "Reading Room · Swastik D. Patnaik",
                "Papers and reviews by Swastik D. Patnaik.", main)


def notes_html(r):
    if not POSTS:
        ig = f' Short engineering notes also go on <a href="{INSTAGRAM}">Instagram</a>.' if INSTAGRAM else ""
        return f'<p class="empty">The first notes are being written: what broke, what I measured, what I would do differently.{ig}</p>'
    return '<ol class="note-list">' + "".join(
        f'<li><a href="{r}notes/{p["slug"]}/"><span class="n-date">{e_(p["date"])}</span>'
        f'<span class="n-title">{e_(p["title"])}</span><span class="n-sum">{e_(p["summary"])}</span></a></li>' for p in POSTS) + '</ol>'


def build_post(p):
    r = rel(2)
    main = f"""
<p class="crumb"><a href="{r}reading-room/">Reading Room</a><span>{e_(p['date'])}</span></p>
<article class="post">
  <h1 class="room-title post-title">{e_(p['title'])}</h1>
  <div class="post-body">{p['body']}</div>
</article>"""
    return page("reading", 2, f"{p['title']} · Swastik D. Patnaik", p.get("summary", ""), main)


def build_desk():
    r = rel(1)
    prov = "".join(
        f'<li><p class="when">{e_(w)}</p><div><h3>{e_(role)}</h3><p class="where">{e_(org)}</p>'
        f'{f"<p>{e_(d)}</p>" if d else ""}</div></li>' for w, role, org, d in PROVENANCE)
    sk = "".join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in SKILLS)
    main = f"""
<section class="room-head">
  <h1 class="room-title">Visitor desk</h1>
  <p class="lede">Mechanical engineer by degree, space person by choice.</p>
</section>
<section class="desk-grid">
  <div class="about">
    <p>I study mechanical engineering at VIT Vellore. A summer at the Physical Research Laboratory in Ahmedabad, cooling scientific cameras for astronomy, settled what I want: to work where engineering meets space science.</p>
    <p>Since then I have split my time between propulsion hardware, thermal systems, spacecraft control and papers with friends and faculty at VIT. I coordinate projects across 15+ student chapters for SEDS India, and I build tools for myself, including this site.</p>
    <p>I made this site a museum because the failures taught me as much as the things that worked, and most portfolios hide them.</p>
  </div>
  <aside class="contact-card">
    <h2>Write to me</h2>
    <p>I'm looking for summer 2027 research and internships in propulsion, thermal systems and space instrumentation.</p>
    <a class="mail" href="mailto:{EMAIL}">{EMAIL}</a>
    <ul><li><a href="https://github.com/SwastikVoiD">GitHub</a></li><li><a href="https://www.linkedin.com/in/swastik813/">LinkedIn</a></li></ul>
  </aside>
</section>
<section class="prov" aria-labelledby="prov-h">
  <h2 id="prov-h">Provenance</h2>
  <p class="sub">Where I have worked and studied, newest first.</p>
  <ol>{prov}</ol>
</section>
<section class="skills" aria-labelledby="sk-h">
  <h2 id="sk-h">Tools I use</h2>
  <dl>{sk}</dl>
</section>"""
    return page("desk", 1, "Visitor desk · Swastik D. Patnaik",
                "About Swastik D. Patnaik and how to reach him.", main)


def build_exhibit(e):
    r = rel(2)
    group = TRYING if e["room"] == "trying" else FAILURE
    i = group.index(e)
    prev, nxt = group[i - 1], group[(i + 1) % len(group)]
    roomname = ROOM[e["room"]][2]
    sections = []
    if e.get("quiet"):
        sections.append(f'<section><p>{e_(e["tried"])}</p></section>')
    elif e["room"] == "failure":
        for h, k in (("What I tried", "tried"), ("Where it broke", "broke"), ("What I kept", "kept")):
            if e.get(k):
                sections.append(f'<section><h2>{h}</h2><p>{e_(e[k])}</p></section>')
    else:
        sections.append(f'<section><h2>What I tried</h2><p>{e_(e["tried"])}</p></section>')
        if e.get("notes"):
            sections.append('<section><h2>From the bench</h2><ul>' + "".join(f"<li>{e_(n)}</li>" for n in e["notes"]) + '</ul></section>')
        if e.get("stands"):
            sections.append(f'<section><h2>Where it stands</h2><p>{e_(e["stands"])}</p></section>')
    if e.get("url"):
        sections.append(f'<p class="ext"><a href="{e["url"]}">Visit the live build</a></p>')
    if e.get("link"):
        L = BY[e["link"]]
        sections.append(f'<p class="ext">See it now: <a href="{r}exhibits/{L["slug"]}/">{e_(L["title"])}</a></p>')
    main = f"""
<p class="crumb"><a href="{r}{ROOM[e['room']][1]}">{roomname}</a><span>Object {i + 1} of {len(group)}</span></p>
<article class="exhibit">
  <div class="ex-object">{frame(e, big=True)}</div>
  <div class="ex-text">
    {placard(e, r, link=False, heading="h1")}
    {''.join(sections)}
  </div>
</article>
<nav class="ex-nav" aria-label="More objects in this room">
  <a href="{r}exhibits/{prev['slug']}/" rel="prev" data-key="ArrowLeft"><small>Previous object</small><span>{e_(prev['title'])}</span></a>
  <a href="{r}exhibits/{nxt['slug']}/" rel="next" data-key="ArrowRight"><small>Next object</small><span>{e_(nxt['title'])}</span></a>
</nav>"""
    desc = e.get("tried", "")
    return page(e["room"], 2, f"{e['title']} · {roomname} · Swastik D. Patnaik", desc, main, "exhibit-page")


def build_404():
    main = """
<section class="room-head">
  <h1 class="room-title">This room is closed</h1>
  <p class="lede">There is nothing at this address. The <a href="/">foyer</a> has a floor plan of every room that is open.</p>
</section>"""
    # absolute root links because 404 can be served at any depth
    return page("none", 0, "Room closed · Swastik D. Patnaik", "Page not found.", main).replace('href="assets/', 'href="/assets/').replace('src="assets/', 'src="/assets/').replace('href=""', 'href="/"').replace('href="trying/', 'href="/trying/').replace('href="failure/', 'href="/failure/').replace('href="reading-room/', 'href="/reading-room/').replace('href="visitor-desk/', 'href="/visitor-desk/')


def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(text)


if __name__ == "__main__":
    write("index.html", build_foyer())
    write("trying/index.html", build_trying())
    write("failure/index.html", build_failure())
    write("reading-room/index.html", build_reading())
    write("visitor-desk/index.html", build_desk())
    write("404.html", build_404())
    for ex in EXHIBITS:
        write(f"exhibits/{ex['slug']}/index.html", build_exhibit(ex))
    for po in POSTS:
        write(f"notes/{po['slug']}/index.html", build_post(po))
    print("built", 6 + len(EXHIBITS), "pages")
