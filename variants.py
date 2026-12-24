"""Alternative designs of the same site, built from the same content as build.py.
Run: python3 variants.py  (writes versions/notebook, versions/trajectory, versions/index, versions/)"""
import html
import os
import build as A
from drawings import svg

e_ = html.escape
ROOT = A.ROOT
EX = A.EXHIBITS
TRY = A.TRYING
FAIL = [e for e in A.FAILURE if not e.get("quiet")]
EMAIL = A.EMAIL


def ff(name, file, weight="400", style="normal", extra=""):
    return (f"@font-face{{font-family:'{name}';src:url(/assets/fonts/{file}.woff2) format('woff2');"
            f"font-weight:{weight};font-style:{style};font-display:swap;{extra}}}")


def shell(v, title, desc, body, body_class="", head=""):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)}</title>
<meta name="description" content="{e_(desc)}">
<link rel="icon" href="{A.FAVICON}">
<link rel="stylesheet" href="/versions/{v}/style.css">
{head}
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="{body_class}">
<a class="skip" href="#main">Skip to content</a>
{body}
<script src="/versions/{v}/site.js" defer></script>
</body>
</html>
"""


def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(text)


def social():
    items = [f'<a href="mailto:{EMAIL}">{EMAIL}</a>', '<a href="https://github.com/SwastikVoiD">GitHub</a>',
             '<a href="https://www.linkedin.com/in/swastik813/">LinkedIn</a>']
    if A.INSTAGRAM:
        items.append(f'<a href="{A.INSTAGRAM}">Instagram</a>')
    return items


def post_list(base, cls):
    if not A.POSTS:
        return f'<p class="{cls}-empty">No notes yet. The first ones are about what broke, what I measured and what I would change.</p>'
    return f'<ol class="{cls}-posts">' + "".join(
        f'<li><a href="{base}notes/{p["slug"]}/"><span>{e_(p["date"])}</span><b>{e_(p["title"])}</b><em>{e_(p["summary"])}</em></a></li>'
        for p in A.POSTS) + "</ol>"


# =====================================================================
# B. Notebook: an engineering computation pad. Given / Find / Solution.
# =====================================================================
NB = "notebook"


def nb_tabs(cur):
    tabs = [("entries", "Entries", f"/versions/{NB}/"), ("crossed", "Crossed out", f"/versions/{NB}/crossed-out/"),
            ("notes", "Notes", f"/versions/{NB}/notes/"), ("me", "About me", f"/versions/{NB}/about/")]
    return '<nav class="tabs" aria-label="Sections">' + "".join(
        f'<a class="tab tab-{k}" href="{h}"{" aria-current=page" if k == cur else ""}>{n}</a>' for k, n, h in tabs) + "</nav>"


def nb_header(sheet, subject):
    return f"""<header class="pad-head">
  <div class="cell name"><small>Name</small><a href="/versions/{NB}/">Swastik D. Patnaik</a></div>
  <div class="cell subj"><small>Subject</small><span>{e_(subject)}</span></div>
  <div class="cell sheet"><small>Sheet</small><span>{sheet}</span></div>
</header>"""


def nb_entry(e, n, full=False):
    failed = e["room"] == "failure"
    base = f"/versions/{NB}/entry/{e['slug']}/"
    given = e_(e.get("credit") or "") + (f" &middot; {e_(e['medium'])}" if e.get("medium") else "")
    sol = e.get("broke") if failed else e.get("stands")
    notes = ""
    if full and e.get("notes"):
        notes = '<ol class="steps">' + "".join(f"<li>{e_(x)}</li>" for x in e["notes"]) + "</ol>"
    title = e_(e["title"]) if full else f'<a href="{base}">{e_(e["title"])}</a>'
    margin = (f'<aside class="margin red"><span>What I kept:</span> {e_(e["kept"])}</aside>' if failed
              else f'<aside class="margin"><span>{e_(e["status"])}</span> {e_(e["year"])}</aside>')
    return f"""<article class="entry{' failed' if failed else ''}" id="{e['slug']}">
  <div class="entry-no">{n}</div>
  <div class="entry-body">
    <h{'1' if full else '2'} class="entry-title">{title}</h{'1' if full else '2'}>
    <p class="row"><b>Given</b><span>{given}</span></p>
    <p class="row"><b>Find</b><span>{e_(e['tried'])}</span></p>
    {notes}
    <p class="row sol"><b>Result</b><span class="ans">{e_(sol or '')}</span></p>
  </div>
  <div class="sketch" data-obj="{e['slug']}">{svg(e['slug'], e['title'])}</div>
  {margin}
</article>"""


def nb_page(cur, sheet, subject, main, title, desc, cls=""):
    body = f"""<div class="pad">
{nb_tabs(cur)}
{nb_header(sheet, subject)}
<main id="main">{main}</main>
<footer class="pad-foot"><span>Write to me: <a href="mailto:{EMAIL}">{EMAIL}</a></span><span>{' · '.join(social()[1:])}</span></footer>
</div>"""
    return shell(NB, title, desc, body, cls)


def build_notebook():
    entries = "".join(nb_entry(e, i + 1) for i, e in enumerate(TRY))
    main = f"""
<section class="nb-intro">
  <h1>Everything I tried, worked through by hand.</h1>
  <p class="hand">mech. eng., VIT Vellore, class of '28. Propulsion, thermal systems, space instruments.</p>
  <p class="lede">Each entry is set out the way we were taught to solve problems: what was given, what I was trying to find, and the result. The ones that went wrong are <a href="/versions/{NB}/crossed-out/">crossed out in red</a>, not torn out.</p>
</section>
{entries}"""
    write(f"versions/{NB}/index.html", nb_page("entries", f"1 of {len(TRY)}", "Things I tried", main,
                                             "Swastik D. Patnaik: everything I tried, worked through by hand",
                                             "Projects in propulsion, thermal systems and space instruments."))
    crossed = "".join(nb_entry(e, f"X{i + 1}") for i, e in enumerate(FAIL))
    write(f"versions/{NB}/crossed-out/index.html", nb_page("crossed", "X", "Things that went wrong", f"""
<section class="nb-intro"><h1>Crossed out, not torn out.</h1>
<p class="lede">Three attempts that failed, and what each one left me with.</p></section>{crossed}""",
        "Crossed out · Swastik D. Patnaik", "Work that went wrong, and what I kept."))
    write(f"versions/{NB}/notes/index.html", nb_page("notes", "N", "Notes", f"""
<section class="nb-intro"><h1>Notes</h1><p class="lede">Longer write-ups of the work.</p></section>{post_list(f'/versions/{NB}/', 'nb')}""",
        "Notes · Swastik D. Patnaik", "Notes and essays."))
    prov = "".join(f'<li><span class="hand">{e_(w)}</span><b>{e_(r)}</b>, {e_(o)}{(". " + e_(d)) if d else ""}</li>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{NB}/about/index.html", nb_page("me", "A", "About me", f"""
<section class="nb-intro"><h1>Mechanical engineer by degree, space person by choice.</h1>
<p class="lede">I study mechanical engineering at VIT Vellore. A summer at the Physical Research Laboratory in Ahmedabad, cooling scientific cameras for astronomy, settled what I want: to work where engineering meets space science.</p>
<p class="lede">I coordinate projects across 15+ student chapters for SEDS India, and I build tools for myself, including this site.</p>
<p class="hand big">Looking for summer 2027 research in propulsion, thermal systems and space instrumentation: <a href="mailto:{EMAIL}">{EMAIL}</a></p></section>
<section class="worked"><h2>Where I have worked</h2><ol class="prov">{prov}</ol>
<h2>Tools</h2><ul class="tools">{''.join(f'<li><b>{a}</b> {b}</li>' for a, b in A.SKILLS)}</ul></section>""",
        "About · Swastik D. Patnaik", "About Swastik D. Patnaik."))
    allx = TRY + FAIL
    for i, e in enumerate(allx):
        prev, nxt = allx[i - 1], allx[(i + 1) % len(allx)]
        main = nb_entry(e, (TRY.index(e) + 1) if e in TRY else f"X{FAIL.index(e) + 1}", full=True) + f"""
<nav class="turn"><a href="/versions/{NB}/entry/{prev['slug']}/" data-key="ArrowLeft">Previous: {e_(prev['title'])}</a><a href="/versions/{NB}/entry/{nxt['slug']}/" data-key="ArrowRight">Next: {e_(nxt['title'])}</a></nav>"""
        write(f"versions/{NB}/entry/{e['slug']}/index.html",
              nb_page("crossed" if e in FAIL else "entries", e["acc"], e["kind"], main, f"{e['title']} · Swastik D. Patnaik", e["tried"], "entry-page"))
    for p in A.POSTS:
        write(f"versions/{NB}/notes/{p['slug']}/index.html", nb_page("notes", "N", "Notes",
              f'<article class="nb-post"><h1>{e_(p["title"])}</h1><p class="hand">{e_(p["date"])}</p>{p["body"]}</article>', p["title"], p["summary"]))


# =====================================================================
# C. Trajectory: every project plotted by how far it got.
# =====================================================================
TR = "trajectory"
LEVELS = ["Idea", "Design", "Build and test", "Working", "Finished or published"]
STATUS_LEVEL = {"In design": 2, "Done": 5, "Paper": 5, "Presented": 5, "Testing": 3, "Ongoing": 3,
                "In preparation": 2, "Building": 3, "Test build": 4, "Prototype": 3}
FAIL_LEVEL = {"best-paper": 4.6, "nsss": 3.4, "bell-nozzle": 1.8}


BANDS = {"2025": (0.0, 0.31), "2025–26": (0.335, 0.63), "2026": (0.655, 1.0)}
LANES = ["Propulsion", "Thermal", "Space science", "Materials", "Robotics", "Software"]
DONE = {"Done", "Paper", "Presented"}
FAIL_LANE = {"best-paper": "Thermal", "nsss": "Space science", "bell-nozzle": "Propulsion"}


def tr_plot():
    W, L, R, T, ROW, GAP = 1200, 150, 10, 20, 34, 26
    X = lambda x: L + x * (W - L - R)
    allx = TRY + FAIL
    lane_of = lambda e: FAIL_LANE.get(e["slug"]) or e["kind"]
    out, y = [], T
    for lane in LANES:
        cells = {b: [e for e in allx if e["year"] == b and lane_of(e) == lane] for b in BANDS}
        rows = max(1, max(len(v) for v in cells.values()))
        h = rows * ROW
        out.append(f'<rect x="0" y="{y - 10}" width="{W}" height="{h + 20}" class="laneband"/>'
                   f'<text x="0" y="{y + 18}" class="lane">{lane}</text>')
        for b, (lo, hi) in BANDS.items():
            for k, e in enumerate(cells[b]):
                cx, cy = X(lo) + 14, y + k * ROW + 13
                if e in FAIL:
                    cls, mark = "pt fail", f'<path d="M{cx - 6:.0f} {cy - 6:.0f}l12 12m0-12l-12 12" class="x"/>'
                else:
                    cls = "pt done" if e["status"] in DONE else "pt live"
                    mark = f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="6.5"/>'
                out.append(f'<a href="/versions/{TR}/o/{e["slug"]}/" class="{cls}" data-slug="{e["slug"]}" data-t="{e_(e["title"])}" data-s="{e_(e["status"])} · {e_(e["year"])}">'
                           f'<rect x="{cx - 14:.0f}" y="{cy - 15:.0f}" width="{(hi - lo) * (W - L - R) - 10:.0f}" height="30" class="hitr"/>'
                           f'{mark}<text x="{cx + 16:.0f}" y="{cy + 5:.0f}" class="plbl">{e_(e["title"])}</text></a>')
        y += h + GAP
    H = y + 30
    for yr, (lo, hi) in BANDS.items():
        out.insert(0, f'<line x1="{X(lo):.0f}" x2="{X(lo):.0f}" y1="0" y2="{H - 34}" class="grid v"/>'
                      f'<text x="{X(lo) + 4:.0f}" y="{H - 8}" class="ax">{yr}</text>')
    return (f'<svg class="plot" viewBox="0 0 {W} {H}" role="group" aria-label="Every project by field and year">'
            f'{"".join(out)}</svg>')


def tr_lanes_list():
    lane_of = lambda e: FAIL_LANE.get(e["slug"]) or e["kind"]
    out = []
    for lane in LANES:
        items = [e for e in TRY + FAIL if lane_of(e) == lane]
        lis = "".join(f'<li class="{"fail" if e in FAIL else ("done" if e["status"] in DONE else "live")}"><a href="/versions/{TR}/o/{e["slug"]}/">{e_(e["title"])}</a><span>{e_(e["year"])}</span></li>' for e in items)
        out.append(f'<div><h2>{lane}</h2><ul>{lis}</ul></div>')
    return '<div class="lanes-list">' + "".join(out) + "</div>"


def tr_nav(cur):
    items = [("plot", "Missions", f"/versions/{TR}/"), ("tele", "Telemetry", f"/versions/{TR}/telemetry/"),
             ("anom", "Anomaly reports", f"/versions/{TR}/anomalies/"), ("log", "Log", f"/versions/{TR}/log/"),
             ("crew", "Crew file", f"/versions/{TR}/crew/")]
    return (f'<header class="tr-head"><a class="mark" href="/versions/{TR}/">S. D. Patnaik</a><nav>'
            + "".join(f'<a href="{h}"{" aria-current=page" if k == cur else ""}>{n}</a>' for k, n, h in items)
            + '</nav></header>')


def tr_page(cur, main, title, desc, cls=""):
    body = f"""{tr_nav(cur)}<main id="main">{main}</main>
<footer class="tr-foot"><p>Ground contact</p><ul>{''.join(f'<li>{x}</li>' for x in social())}</ul></footer>"""
    return shell(TR, title, desc, body, cls)


def tr_row(e):
    lv = STATUS_LEVEL.get(e["status"]) if e["room"] == "trying" else None
    return (f'<tr data-kind="{e_(e["kind"])}"><td class="id">{e["acc"]}</td><td><a href="/versions/{TR}/o/{e["slug"]}/">{e_(e["title"])}</a></td>'
            f'<td>{e_(e["kind"])}</td><td class="num">{e_(e["year"])}</td><td>{e_(e["status"])}</td>'
            f'<td class="num">{lv if lv else "anomaly"}</td></tr>')


def build_trajectory():
    pts = len(TRY)
    main = f"""
<section class="tr-hero">
  <h1>Every mission so far, by field and year.</h1>
  <p class="lede">Swastik D. Patnaik, mechanical engineering at VIT Vellore. Filled marks are finished, open marks are still flying, and crosses are where things went wrong.</p>
</section>
<section class="plot-wrap">
  <div class="plot-top"><div class="legend"><span><i class="dot"></i>Finished</span><span><i class="dot open"></i>Still flying</span><span><i class="cross"></i>Anomaly</span></div>
  <div class="readout" aria-live="polite"><div class="ro-draw"></div><b>Point at a mark</b><span>{pts} projects, {len(FAIL)} anomalies</span></div></div>
  {tr_plot()}
  {tr_lanes_list()}
  <div hidden>{''.join(f'<template id="d-{e["slug"]}">{svg(e["slug"], e["title"])}</template>' for e in TRY + FAIL)}</div>
</section>
<section class="tr-split">
  <a href="/versions/{TR}/telemetry/"><b>Telemetry</b><span>All {pts} projects in one table, sortable.</span></a>
  <a href="/versions/{TR}/anomalies/"><b>Anomaly reports</b><span>{len(FAIL)} failures, written up properly.</span></a>
  <a href="/versions/{TR}/crew/"><b>Crew file</b><span>Who I am and how to reach me.</span></a>
</section>"""
    write(f"versions/{TR}/index.html", tr_page("plot", main, "Swastik D. Patnaik: mission timeline", "Every project by field and year.", "home"))
    rows = "".join(tr_row(e) for e in TRY)
    write(f"versions/{TR}/telemetry/index.html", tr_page("tele", f"""
<section class="tr-pagehead"><h1>Telemetry</h1><p class="lede">Every project, one row each. Click a column to sort.</p></section>
<div class="table-wrap"><table class="tele"><thead><tr><th>ID</th><th>Project</th><th>Field</th><th>Year</th><th>Status</th></tr></thead><tbody>{rows}</tbody></table></div>""",
        "Telemetry · Swastik D. Patnaik", "All projects in one table."))
    reps = "".join(f"""<article class="report">
  <p class="rid">{e['acc']} · {e_(e['year'])} · {e_(e['status'])}</p>
  <h2><a href="/versions/{TR}/o/{e['slug']}/">{e_(e['title'])}</a></h2>
  <dl><div><dt>Objective</dt><dd>{e_(e['tried'])}</dd></div><div><dt>Anomaly</dt><dd>{e_(e['broke'])}</dd></div><div><dt>Corrective action</dt><dd>{e_(e['kept'])}</dd></div></dl>
</article>""" for e in FAIL)
    write(f"versions/{TR}/anomalies/index.html", tr_page("anom", f"""
<section class="tr-pagehead"><h1>Anomaly reports</h1><p class="lede">When a flight goes wrong, engineers write it up: what was planned, what happened, what changes. These are mine.</p></section>{reps}""",
        "Anomaly reports · Swastik D. Patnaik", "Failures, written up."))
    write(f"versions/{TR}/log/index.html", tr_page("log", f"""
<section class="tr-pagehead"><h1>Log</h1><p class="lede">Notes and write-ups.</p></section>{post_list(f'/versions/{TR}/', 'tr')}""",
        "Log · Swastik D. Patnaik", "Notes and essays."))
    prov = "".join(f'<tr><td class="num">{e_(w)}</td><td><b>{e_(r)}</b><br>{e_(o)}</td><td>{e_(d)}</td></tr>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{TR}/crew/index.html", tr_page("crew", f"""
<section class="tr-pagehead"><h1>Crew file</h1><p class="lede">Mechanical engineer by degree, space person by choice. A summer at the Physical Research Laboratory, cooling scientific cameras for astronomy, settled what I want: to work where engineering meets space science.</p>
<p class="lede">Looking for summer 2027 research in propulsion, thermal systems and space instrumentation. <a href="mailto:{EMAIL}">{EMAIL}</a></p></section>
<div class="table-wrap"><table class="tele"><thead><tr><th>When</th><th>Role</th><th>What</th></tr></thead><tbody>{prov}</tbody></table></div>
<dl class="tools">{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in A.SKILLS)}</dl>""",
        "Crew file · Swastik D. Patnaik", "About Swastik D. Patnaik."))
    allx = TRY + FAIL
    for i, e in enumerate(allx):
        prev, nxt = allx[i - 1], allx[(i + 1) % len(allx)]
        failed = e in FAIL
        if failed:
            body = f"<dl class='obj-dl'><div><dt>Objective</dt><dd>{e_(e['tried'])}</dd></div><div><dt>Anomaly</dt><dd>{e_(e['broke'])}</dd></div><div><dt>Corrective action</dt><dd>{e_(e['kept'])}</dd></div></dl>"
        else:
            body = (f"<dl class='obj-dl'><div><dt>Objective</dt><dd>{e_(e['tried'])}</dd></div>"
                    + (f"<div><dt>Log</dt><dd><ol>{''.join(f'<li>{e_(n)}</li>' for n in e.get('notes', []))}</ol></dd></div>" if e.get("notes") else "")
                    + f"<div><dt>Status</dt><dd>{e_(e['stands'])}</dd></div></dl>")
        lv = "anomaly" if failed else e_(e["status"]).lower()
        main = f"""
<article class="obj{' is-fail' if failed else ''}">
  <header><p class="rid">{e['acc']} · {e_(e['kind'])} · {e_(e['year'])} · {lv}</p><h1>{e_(e['title'])}</h1>
  <p class="meta">{e_(e.get('medium', ''))}{' · ' if e.get('medium') and e.get('credit') else ''}{e_(e.get('credit', ''))}</p></header>
  <div class="obj-grid"><div class="obj-draw" data-obj="{e['slug']}">{svg(e['slug'], e['title'])}</div>{body}</div>
</article>
<nav class="tr-turn"><a href="/versions/{TR}/o/{prev['slug']}/" data-key="ArrowLeft"><small>Previous</small>{e_(prev['title'])}</a><a href="/versions/{TR}/o/{nxt['slug']}/" data-key="ArrowRight"><small>Next</small>{e_(nxt['title'])}</a></nav>"""
        write(f"versions/{TR}/o/{e['slug']}/index.html", tr_page("anom" if failed else "tele", main, f"{e['title']} · Swastik D. Patnaik", e["tried"], "obj-page"))
    for p in A.POSTS:
        write(f"versions/{TR}/notes/{p['slug']}/index.html", tr_page("log", f'<article class="tr-post"><p class="rid">{e_(p["date"])}</p><h1>{e_(p["title"])}</h1>{p["body"]}</article>', p["title"], p["summary"]))


# =====================================================================
# D. Index: one big list. Hover a line to see the object.
# =====================================================================
IX = "index"
FIELD = {"Propulsion": "prop", "Thermal": "therm", "Space science": "space", "Robotics": "robo",
         "Software": "soft", "Materials": "mat", "Failure": "fail"}


def ix_page(main, title, desc, cls="", cur=""):
    links = [("work", "Work", f"/versions/{IX}/"), ("notes", "Notes", f"/versions/{IX}/notes/"), ("about", "About", f"/versions/{IX}/about/")]
    body = f"""<header class="ix-head"><a class="ix-name" href="/versions/{IX}/">Swastik D. Patnaik</a>
<p class="ix-role">Mechanical engineering, VIT Vellore. Propulsion, thermal systems, space instruments.</p>
<nav>{''.join(f'<a href="{h}"{" aria-current=page" if k == cur else ""}>{n}</a>' for k, n, h in links)}</nav></header>
<main id="main">{main}</main>
<footer class="ix-foot">{''.join(f'<span>{x}</span>' for x in social())}</footer>
<div class="follow" aria-hidden="true"></div>"""
    return shell(IX, title, desc, body, cls)


def build_index():
    allx = TRY + FAIL
    rows = "".join(f"""<li class="ix-row f-{FIELD[e['kind']]}{' is-fail' if e in FAIL else ''}" data-field="{FIELD[e['kind']]}">
  <a href="/versions/{IX}/o/{e['slug']}/" data-obj="{e['slug']}"><span class="ix-n">{i + 1:02d}</span><span class="ix-t">{e_(e['title'])}</span><span class="ix-k">{'Failed' if e in FAIL else e_(e['kind'])}, {e_(e['year'])}</span></a>
  <template>{svg(e['slug'], e['title'])}</template>
</li>""" for i, e in enumerate(allx))
    main = f"""
<section class="ix-lead"><p>{len(allx)} things I have built, studied or broken. The last {len(FAIL)} went wrong; they stay on the list.</p>
<div class="ix-filter" role="group" aria-label="Show"><button type="button" aria-pressed="true" data-f="all">All</button><button type="button" aria-pressed="false" data-f="worked">Worked</button><button type="button" aria-pressed="false" data-f="failed">Failed</button></div></section>
<ol class="ix-list">{rows}</ol>"""
    write(f"versions/{IX}/index.html", ix_page(main, "Swastik D. Patnaik: work", "Everything Swastik D. Patnaik has built, studied or broken.", "home", "work"))
    write(f"versions/{IX}/notes/index.html", ix_page(f'<section class="ix-lead"><p>Notes and write-ups.</p></section>{post_list(f"/versions/{IX}/", "ix")}', "Notes · Swastik D. Patnaik", "Notes.", "", "notes"))
    prov = "".join(f'<li><span>{e_(w)}</span><b>{e_(r)}, {e_(o)}</b></li>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{IX}/about/index.html", ix_page(f"""
<section class="ix-about"><p class="big">Mechanical engineer by degree, space person by choice. I want to work where engineering meets space science.</p>
<p>A summer at the Physical Research Laboratory in Ahmedabad, cooling scientific cameras for astronomy, settled that. I coordinate projects across 15+ student chapters for SEDS India, and I am looking for summer 2027 research in propulsion, thermal systems and space instrumentation.</p>
<p><a href="mailto:{EMAIL}" class="mail">{EMAIL}</a></p>
<ol class="ix-prov">{prov}</ol></section>""", "About · Swastik D. Patnaik", "About.", "", "about"))
    for i, e in enumerate(allx):
        prev, nxt = allx[i - 1], allx[(i + 1) % len(allx)]
        failed = e in FAIL
        parts = [("What I tried", e["tried"])]
        if failed:
            parts += [("What broke", e["broke"]), ("What I kept", e["kept"])]
        else:
            if e.get("notes"):
                parts.append(("Notes", " ".join(e["notes"])))
            parts.append(("Where it stands", e["stands"]))
        main = f"""<article class="ix-obj f-{FIELD[e['kind']]}">
  <p class="ix-k">{i + 1:02d} · {'Failed' if failed else e_(e['kind'])}, {e_(e['year'])} · {e_(e['status'])}</p>
  <h1>{e_(e['title'])}</h1>
  <div class="ix-obj-grid"><div class="ix-draw" data-obj="{e['slug']}">{svg(e['slug'], e['title'])}</div>
  <div class="ix-text">{''.join(f'<h2>{h}</h2><p>{e_(t)}</p>' for h, t in parts)}<p class="ix-meta">{e_(e.get('medium', ''))}<br>{e_(e.get('credit', ''))}</p></div></div>
</article>
<nav class="ix-turn"><a href="/versions/{IX}/o/{prev['slug']}/" data-key="ArrowLeft">{e_(prev['title'])}</a><a href="/versions/{IX}/" class="all">All work</a><a href="/versions/{IX}/o/{nxt['slug']}/" data-key="ArrowRight">{e_(nxt['title'])}</a></nav>"""
        write(f"versions/{IX}/o/{e['slug']}/index.html", ix_page(main, f"{e['title']} · Swastik D. Patnaik", e["tried"], f"obj-page f-{FIELD[e['kind']]}", "work"))
    for p in A.POSTS:
        write(f"versions/{IX}/notes/{p['slug']}/index.html", ix_page(f'<article class="ix-post"><p class="ix-k">{e_(p["date"])}</p><h1>{e_(p["title"])}</h1>{p["body"]}</article>', p["title"], p["summary"], "", "notes"))


# =====================================================================
# E. Assembly drawing: the portfolio as a general-assembly sheet.
# =====================================================================
AS = "assembly"
AS_PARTS = [  # balloon, field, y offset when exploded
    ("Software", "Feed manifold"), ("Robotics", "Injector plate"), ("Materials", "Chamber liner"),
    ("Space science", "Chamber"), ("Thermal", "Cooling jacket"), ("Propulsion", "Nozzle"),
]


def as_exploded():
    # an engine-like stack, drawn part by part; each part is a <g> that moves apart on scroll
    shapes = [
        '<rect x="150" y="0" width="100" height="30"/><path d="M130 15h20M250 15h20M200 -18v18"/>',
        '<rect x="120" y="0" width="160" height="14"/><circle cx="140" cy="7" r="3"/><circle cx="260" cy="7" r="3"/><path d="M160 4h80M160 10h80" class="thin"/>',
        '<rect x="135" y="0" width="130" height="90" class="thin"/><path d="M150 10v70M250 10v70" class="dash"/>',
        '<rect x="125" y="0" width="150" height="100"/><path d="M125 50h150" class="axisl"/>',
        '<rect x="112" y="0" width="176" height="80" class="thin"/><path d="M112 20h176M112 60h176" class="thin"/><path d="M288 30h22v20h-22" class="thin"/>',
        '<path d="M150 0h100L222 40Q200 52 178 40Z"/><path d="M178 40Q200 52 222 40L290 150H110Z"/><path d="M110 150h180" class="dash"/>',
    ]
    gaps = [0, 30, 44, 44, 54, 144]
    out = []
    for i, ((field, part), sh) in enumerate(zip(AS_PARTS, shapes)):
        bx = 340 if i % 2 == 0 else 40
        out.append(f'<g class="part" style="--i:{i}" transform="translate(0 {gaps[i] + 30})"><g class="mv">{sh}'
                   f'<g class="tag"><path d="M{290 if i % 2 == 0 else 110} 20L{bx - (14 if i % 2 == 0 else -14)} 20" class="leader"/>'
                   f'<circle cx="{bx}" cy="20" r="14" class="balloon"/><text x="{bx}" y="25" text-anchor="middle" class="bn">{i + 1}</text>'
                   f'<text x="{bx + (22 if i % 2 == 0 else -22)}" y="25" text-anchor="{"start" if i % 2 == 0 else "end"}" class="pn">{e_(field).upper()}</text></g></g></g>')
    out.append('<path d="M200 -20V600" class="axisl"/>')
    return f'<svg class="exploded" viewBox="-60 -30 560 640" role="img" aria-label="Exploded view of an engine, each part labelled with a field I work in">{"".join(out)}</svg>'


def as_frame(inner, title, sheet, rev="C"):
    zones_x = "".join(f"<span>{n}</span>" for n in range(1, 9))
    zones_y = "".join(f"<span>{c}</span>" for c in "ABCDEF")
    return f"""<div class="sheet">
  <div class="zx top">{zones_x}</div><div class="zy left">{zones_y}</div><div class="zy right">{zones_y}</div><div class="zx bottom">{zones_x}</div>
  <div class="field">{inner}
    <table class="titleblock"><tr><th>Drawn by</th><td>S. D. Patnaik</td><th>Sheet</th><td>{sheet}</td></tr>
    <tr><th>Title</th><td colspan="3" class="tb-title">{e_(title)}</td></tr>
    <tr><th>Institution</th><td>VIT Vellore, Mech. Eng.</td><th>Rev</th><td>{rev}</td></tr></table>
  </div>
</div>"""


def as_nav(cur):
    items = [("ga", "General assembly", f"/versions/{AS}/"), ("rev", "Revisions", f"/versions/{AS}/revisions/"),
             ("notes", "Notes", f"/versions/{AS}/notes/"), ("about", "Drawn by", f"/versions/{AS}/about/")]
    return (f'<header class="as-head"><a class="as-name" href="/versions/{AS}/">Swastik D. Patnaik</a><nav>'
            + "".join(f'<a href="{h}"{" aria-current=page" if k == cur else ""}>{n}</a>' for k, n, h in items) + "</nav></header>")


def as_page(cur, main, title, desc, cls=""):
    body = f"""{as_nav(cur)}<main id="main">{main}</main>
<footer class="as-foot">{' '.join(f'<span>{x}</span>' for x in social())}</footer>"""
    return shell(AS, title, desc, body, cls)


def build_assembly():
    rows = "".join(f"""<tr><td class="bal">{AS_PARTS.index(next(p for p in AS_PARTS if p[0] == e['kind'])) + 1}</td><td>{e['acc']}</td>
<td><a href="/versions/{AS}/d/{e['slug']}/">{e_(e['title'])}</a></td><td>{e_(e.get('medium', ''))}</td><td>{e_(e['year'])}</td><td>{e_(e['status'])}</td></tr>""" for e in sorted(TRY, key=lambda e: [p[0] for p in AS_PARTS].index(e['kind'])))
    revs = "".join(f"""<tr><td class="bal r">{chr(65 + i)}</td><td><a href="/versions/{AS}/d/{e['slug']}/">{e_(e['title'])}</a></td><td>{e_(e['broke'])}</td><td>{e_(e['kept'])}</td><td>{e_(e['year'])}</td></tr>""" for i, e in enumerate(FAIL))
    inner = f"""<div class="ga">
  <div class="ga-text">
    <p class="as-k">General assembly, all parts shown</p>
    <h1>Swastik D. Patnaik, taken apart.</h1>
    <p class="lede">Mechanical engineering student at VIT Vellore, working on propulsion, thermal systems and space instruments. Each part of this drawing is a field I work in. The parts list below says what went into each one, and the revision block records what went wrong.</p>
    <p class="as-k">Scroll to explode the assembly</p>
  </div>
  <div class="ga-draw">{as_exploded()}</div>
</div>"""
    main = as_frame(inner, "Portfolio, general assembly", "1 of 2") + f"""
<section class="bom" aria-labelledby="bom-h"><h2 id="bom-h">Parts list</h2>
<div class="tbl"><table><thead><tr><th>Item</th><th>Part no.</th><th>Description</th><th>Material and process</th><th>Year</th><th>Status</th></tr></thead><tbody>{rows}</tbody></table></div></section>
<section class="bom" aria-labelledby="rev-h"><h2 id="rev-h">Revisions</h2><p class="sub">Every drawing has a revision block. This one records the failures: what changed, and why.</p>
<div class="tbl"><table class="revtab"><thead><tr><th>Rev</th><th>Item</th><th>What went wrong</th><th>What changed</th><th>Year</th></tr></thead><tbody>{revs}</tbody></table></div></section>"""
    write(f"versions/{AS}/index.html", as_page("ga", main, "Swastik D. Patnaik: general assembly", "The portfolio of Swastik D. Patnaik as an assembly drawing.", "home"))
    write(f"versions/{AS}/revisions/index.html", as_page("rev", f"""<section class="bom first"><h1 class="pg">Revisions</h1><p class="sub">The failures, recorded the way drawings record changes.</p>
<div class="tbl"><table class="revtab"><thead><tr><th>Rev</th><th>Item</th><th>What went wrong</th><th>What changed</th><th>Year</th></tr></thead><tbody>{revs}</tbody></table></div></section>""",
        "Revisions · Swastik D. Patnaik", "Failures and what changed."))
    write(f"versions/{AS}/notes/index.html", as_page("notes", f'<section class="bom first"><h1 class="pg">Notes</h1>{post_list(f"/versions/{AS}/", "as")}</section>', "Notes · Swastik D. Patnaik", "Notes."))
    prov = "".join(f'<tr><td>{e_(w)}</td><td>{e_(r)}</td><td>{e_(o)}</td></tr>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{AS}/about/index.html", as_page("about", f"""<section class="bom first"><h1 class="pg">Drawn by</h1>
<p class="lede">Mechanical engineer by degree, space person by choice. A summer at the Physical Research Laboratory in Ahmedabad, cooling scientific cameras for astronomy, settled what I want: to work where engineering meets space science. I coordinate projects across 15+ student chapters for SEDS India.</p>
<p class="lede">Looking for summer 2027 research in propulsion, thermal systems and space instrumentation: <a href="mailto:{EMAIL}">{EMAIL}</a></p>
<div class="tbl"><table><thead><tr><th>When</th><th>Role</th><th>Where</th></tr></thead><tbody>{prov}</tbody></table></div>
<div class="tbl"><table><thead><tr><th>Tools</th><th>Detail</th></tr></thead><tbody>{''.join(f'<tr><td>{a}</td><td>{b}</td></tr>' for a, b in A.SKILLS)}</tbody></table></div></section>""",
        "Drawn by · Swastik D. Patnaik", "About."))
    allx = TRY + FAIL
    for i, e in enumerate(allx):
        prev, nxt = allx[i - 1], allx[(i + 1) % len(allx)]
        failed = e in FAIL
        notes = [e["tried"]] + (e.get("notes") or []) + ([e["broke"], e["kept"]] if failed else [e["stands"]])
        inner = f"""<div class="det">
  <div class="det-draw" data-obj="{e['slug']}"><p class="as-k">Detail {e['acc']}{' · revised' if failed else ''}</p>{svg(e['slug'], e['title'])}</div>
  <div class="det-notes"><h1>{e_(e['title'])}</h1><p class="as-k">Notes</p><ol>{''.join(f'<li>{e_(n)}</li>' for n in notes if n)}</ol>
  <p class="as-k">Material and process</p><p>{e_(e.get('medium', ''))}</p><p class="as-k">Credit</p><p>{e_(e.get('credit', ''))}</p></div>
</div>"""
        main = as_frame(inner, e["title"], f"{e['acc']}", "A" if not failed else "B") + f"""
<nav class="as-turn"><a href="/versions/{AS}/d/{prev['slug']}/" data-key="ArrowLeft">&larr; {e_(prev['title'])}</a><a href="/versions/{AS}/d/{nxt['slug']}/" data-key="ArrowRight">{e_(nxt['title'])} &rarr;</a></nav>"""
        write(f"versions/{AS}/d/{e['slug']}/index.html", as_page("rev" if failed else "ga", main, f"{e['title']} · Swastik D. Patnaik", e["tried"], "det-page"))
    for p in A.POSTS:
        write(f"versions/{AS}/notes/{p['slug']}/index.html", as_page("notes", f'<article class="bom first"><h1 class="pg">{e_(p["title"])}</h1><p class="sub">{e_(p["date"])}</p>{p["body"]}</article>', p["title"], p["summary"]))


# =====================================================================
# Picker
# =====================================================================
def build_picker():
    cards = [
        ("Museum", "/", "museum", "Rooms with painted walls; projects hung as framed drawings with museum labels; a Museum of Failure. The version live at the main address now."),
        ("Notebook", f"/versions/{NB}/", "notebook", "An engineering computation pad: green grid paper, Given / Find / Result for every project, failures crossed out in red with a margin note."),
        ("Mission timeline", f"/versions/{TR}/", "trajectory", "Every project on a timeline by field and year, finished or still flying, with failures as anomaly reports. Hover a mark to see its drawing. A sortable telemetry table."),
        ("Assembly drawing", f"/versions/{AS}/", "assembly", "The portfolio as an engineering drawing: an exploded engine whose parts pull apart as you scroll, a parts list for every project, and a revision block for the failures."),
        ("Index", f"/versions/{IX}/", "index", "One big list of everything. Hover a line and its drawing follows the pointer while the page takes the colour of its field."),
    ]
    sci = [
        ("Ship computer", f"/versions/console/", "console", "An amber CRT terminal: it boots up, lists mission logs and incident reports, and takes typed commands (HELP, OPEN 3, MAIL). Schematics draw themselves on screen."),
        ("Orrery", f"/versions/orrery/", "orrery", "Every project as a body orbiting a star, one ring per field, failures drifting in a red debris belt. Drag to tilt the system; click a body to fly to its scan."),
        ("Receiver", f"/versions/receiver/", "receiver", "A deep-space receiver: a live spectrogram where every bright line is a project. Titles decode as you hover, and each drawing is traced back in from the signal."),
    ]
    sci_items = "".join(f'<li><a href="{h}"><img class="pv" src="/versions/shots/{k}.png" alt="" width="720" height="450" loading="lazy"><b>{n}</b><span>{e_(d)}</span></a></li>' for n, h, k, d in sci)
    items = "".join(f'<li><a href="{h}"><img class="pv" src="/versions/shots/{k}.png" alt="" width="720" height="450" loading="lazy"><b>{n}</b><span>{e_(d)}</span></a></li>' for n, h, k, d in cards)
    write("versions/index.html", f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Site versions · Swastik D. Patnaik</title><meta name="robots" content="noindex"><link rel="icon" href="{A.FAVICON}">
<style>
{ff('Hanken Grotesk', 'hanken-grotesk-latin-400-normal')}{ff('Hanken Grotesk', 'hanken-grotesk-latin-600-normal', '600')}
body{{margin:0;background:#EBEBE7;color:#1C1F23;font:17px/1.55 'Hanken Grotesk',system-ui,sans-serif;padding:clamp(24px,5vw,72px)}}
h1{{font-size:clamp(32px,4vw,52px);line-height:1.05;margin:0 0 12px;font-weight:600;letter-spacing:-.01em}}
p{{max-width:60ch;margin:0 0 40px;color:#4A4F55}} h2{{font-size:22px;margin:48px 0 18px;font-weight:600}}
ul{{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px}}
a{{color:inherit;text-decoration:none;display:grid;gap:8px}}
a:focus-visible{{outline:2px solid #1C1F23;outline-offset:4px}}
.big{{grid-template-columns:1fr;max-width:1100px}} .big .pv{{aspect-ratio:16/9}}
b{{font-size:24px}} a span:last-child{{color:#4A4F55;font-size:16px}}
.pv{{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;object-position:top;border:1px solid rgba(0,0,0,.15);transition:transform .25s cubic-bezier(.23,1,.32,1)}}
a:hover .pv{{transform:translateY(-4px)}}
.pv-museum{{background:linear-gradient(90deg,#E9EAE6 0 50%,#22372E 50% 75%,#4A1B1E 75%)}}
.pv-notebook{{background:#E4EBDF;background-image:linear-gradient(#B9CDB3 1px,transparent 1px),linear-gradient(90deg,#B9CDB3 1px,transparent 1px);background-size:14px 14px}}
.pv-trajectory{{background:#F4F5F1 linear-gradient(160deg,transparent 48%,#14213D 48% 50%,transparent 50%)}}
.pv-index{{background:#23306B linear-gradient(#EDEDE9 0 0) 0 30%/100% 2px no-repeat}}
</style></head><body>
<h1>Ten versions of the site</h1>
<p>Same work, ten designs. Open each, click around, then say which one to keep, or which parts of each to combine.</p>
<h2>Cinematic, in 3D</h2>
<ul class="big"><li><a href="/versions/dust/"><img class="pv" src="/versions/shots/dust.jpg" alt="" width="1440" height="810"><b>Dust</b><span>A full site in black and silver, with a little blue. Every object, front page and screen is drawn from the same fine points, and they carry over as you move between pages.</span></a></li><li><a href="/versions/uphill/"><img class="pv" src="/versions/shots/uphill.jpg" alt="" width="1440" height="810"><b>Uphill</b><span>One stone, pushed uphill as you scroll. It breaks into dust and the dust becomes every project as a 3D object, from the ground to a star-forming cloud, then falls back down through the failures.</span></a></li></ul>
<h2>Sci-fi</h2>
<ul>{sci_items}</ul>
<h2>Earlier versions</h2>
<ul>{items}</ul></body></html>""")


if __name__ == "__main__":
    build_notebook()
    build_trajectory()
    build_index()
    build_assembly()
    build_picker()
    print("variants built")
