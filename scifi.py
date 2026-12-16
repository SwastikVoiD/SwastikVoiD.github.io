"""Sci-fi versions of the site, built from the same content as build.py.
Run: python3 scifi.py  (writes versions/console, versions/orrery, versions/receiver)"""
import html
import json
import build as A
from drawings import svg
from variants import shell, write, social, TRY, FAIL, EMAIL

e_ = html.escape
ALL = TRY + FAIL


def notes_of(e):
    if e in FAIL:
        return [("Objective", e["tried"]), ("Failure", e["broke"]), ("Lesson", e["kept"])]
    out = [("Objective", e["tried"])]
    if e.get("notes"):
        out.append(("Log", e["notes"]))
    out.append(("Status", e["stands"]))
    return out


# =====================================================================
# F. Console: the ship's computer. Amber CRT, boot sequence, commands.
# =====================================================================
CO = "console"


def co_page(main, title, desc, cls="", boot=False):
    links = json.dumps({"1": f"/versions/{CO}/log/", "2": f"/versions/{CO}/incidents/", "3": f"/versions/{CO}/transmissions/",
                        "4": f"/versions/{CO}/dossier/", "home": f"/versions/{CO}/",
                        "records": {str(i + 1): f"/versions/{CO}/r/{e['slug']}/" for i, e in enumerate(ALL)},
                        "ids": {e["acc"].lower(): f"/versions/{CO}/r/{e['slug']}/" for e in ALL}, "mail": f"mailto:{EMAIL}"})
    body = f"""<div class="crt"><div class="screen">
<header class="bar"><a href="/versions/{CO}/">SDP-1 ONBOARD COMPUTER</a><span>CREW: S. D. PATNAIK</span><span class="clock" aria-hidden="true"></span></header>
<main id="main" class="out{' boot' if boot else ''}">{main}</main>
<form class="cmd" autocomplete="off"><label for="cmd">&gt;</label><input id="cmd" name="cmd" spellcheck="false" placeholder="type HELP, or a number"><output class="reply" aria-live="polite"></output></form>
</div></div>
<script type="application/json" id="routes">{links}</script>"""
    return shell(CO, title, desc, body, cls)


def co_rows(items, start=1):
    return "".join(
        f'<li class="ln"><a href="/versions/{CO}/r/{e["slug"]}/"><span class="n">[{ALL.index(e) + 1:02d}]</span>'
        f'<span class="t">{e_(e["title"])}</span><span class="m">{e["acc"]}  {e_(e["kind"] if e in TRY else "Incident")}  {e_(e["year"])}  {e_(e["status"]).upper()}</span></a></li>'
        for e in items)


def build_console():
    boot = [f"Power on. Memory check", "Loading crew record: Swastik D. Patnaik, mechanical engineering, VIT Vellore",
            f"Loading {len(TRY)} mission logs", f"Loading {len(FAIL)} incident reports",
            "Primary interests: propulsion, thermal systems, space instruments", "All systems nominal. Awaiting input."]
    menu = [("1", "Mission logs", f"{len(TRY)} records", f"/versions/{CO}/log/"),
            ("2", "Incident reports", f"{len(FAIL)} records", f"/versions/{CO}/incidents/"),
            ("3", "Transmissions", f"{len(A.POSTS)} notes" if A.POSTS else "notes, first ones pending", f"/versions/{CO}/transmissions/"),
            ("4", "Crew dossier", "who is aboard", f"/versions/{CO}/dossier/"),
            ("5", "Open channel", EMAIL, f"mailto:{EMAIL}")]
    main = (f'<ol class="bootlog" aria-label="Start-up log">' + "".join(f'<li class="ln">{e_(b)}<span class="ok">OK</span></li>' for b in boot) + "</ol>"
            + '<h1 class="ln big">Ship computer of S. D. Patnaik</h1>'
            + '<p class="ln dim">Every project I have worked on is kept here as a mission log. The ones that went wrong are kept as incident reports, because they taught me just as much.</p>'
            + '<ol class="menu">' + "".join(f'<li class="ln"><a href="{h}"><span class="n">[{k}]</span><span class="t">{n}</span><span class="m">{e_(d)}</span></a></li>' for k, n, d, h in menu) + "</ol>")
    write(f"versions/{CO}/index.html", co_page(main, "SDP-1 onboard computer · Swastik D. Patnaik", "The work of Swastik D. Patnaik, kept on a ship's computer.", "home", boot=True))
    write(f"versions/{CO}/log/index.html", co_page(
        f'<h1 class="ln big">[1] Mission logs</h1><p class="ln dim">Choose a record, or type OPEN and its number.</p><ol class="menu recs">{co_rows(TRY)}</ol>',
        "Mission logs · SDP-1", "Projects."))
    write(f"versions/{CO}/incidents/index.html", co_page(
        f'<h1 class="ln big warn">[2] Incident reports</h1><p class="ln dim">Missions that failed, and what the crew learned.</p><ol class="menu recs warn">{co_rows(FAIL)}</ol>',
        "Incident reports · SDP-1", "Failures."))
    tx = ("".join(f'<li class="ln"><a href="/versions/{CO}/transmissions/{p["slug"]}/"><span class="n">{e_(p["date"])}</span><span class="t">{e_(p["title"])}</span></a></li>' for p in A.POSTS)
          if A.POSTS else '<li class="ln dim">No transmissions yet. The first ones will be write-ups of what broke and what I measured.</li>')
    write(f"versions/{CO}/transmissions/index.html", co_page(f'<h1 class="ln big">[3] Transmissions</h1><ol class="menu">{tx}</ol>', "Transmissions · SDP-1", "Notes."))
    prov = "".join(f'<li class="ln"><span class="n">{e_(w)}</span><span class="t">{e_(r)}</span><span class="m">{e_(o)}</span></li>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{CO}/dossier/index.html", co_page(f"""<h1 class="ln big">[4] Crew dossier</h1>
<dl class="kv"><div class="ln"><dt>Name</dt><dd>Swastik D. Patnaik</dd></div><div class="ln"><dt>Training</dt><dd>B.Tech mechanical engineering, VIT Vellore, 2024 to 2028</dd></div>
<div class="ln"><dt>Assignment</dt><dd>Project Manager, SEDS India: coordinates projects across 15+ student chapters</dd></div>
<div class="ln"><dt>Objective</dt><dd>To work where engineering meets space science. Seeking summer 2027 research in propulsion, thermal systems and space instrumentation.</dd></div>
<div class="ln"><dt>Channel</dt><dd><a href="mailto:{EMAIL}">{EMAIL}</a></dd></div></dl>
<h2 class="ln">Service record</h2><ol class="menu flat">{prov}</ol>
<h2 class="ln">Systems</h2><dl class="kv">{''.join(f'<div class="ln"><dt>{a}</dt><dd>{b}</dd></div>' for a, b in A.SKILLS)}</dl>""",
        "Crew dossier · SDP-1", "About."))
    for i, e in enumerate(ALL):
        prev, nxt = ALL[i - 1], ALL[(i + 1) % len(ALL)]
        bad = e in FAIL
        rows = ""
        for k, v in notes_of(e):
            val = "<ul>" + "".join(f"<li>{e_(x)}</li>" for x in v) + "</ul>" if isinstance(v, list) else e_(v)
            rows += f'<div class="ln"><dt>{k}</dt><dd>{val}</dd></div>'
        main = f"""<p class="ln dim">Record [{i + 1:02d}] {e['acc']} · {e_(e['kind'] if not bad else 'Incident')} · {e_(e['year'])} · {e_(e['status']).upper()}</p>
<h1 class="ln big{' warn' if bad else ''}">{e_(e['title'])}</h1>
<div class="rec"><figure class="ln scope{' warn' if bad else ''}" data-obj="{e['slug']}">{svg(e['slug'], e['title'])}<figcaption>Schematic {e['acc']}</figcaption></figure>
<dl class="kv">{rows}<div class="ln"><dt>Equipment</dt><dd>{e_(e.get('medium', ''))}</dd></div><div class="ln"><dt>Crew</dt><dd>{e_(e.get('credit', ''))}</dd></div></dl></div>
<nav class="ln turn"><a href="/versions/{CO}/r/{prev['slug']}/" data-key="ArrowLeft">&lt; [{ALL.index(prev) + 1:02d}] {e_(prev['title'])}</a><a href="/versions/{CO}/{'incidents' if bad else 'log'}/">Back to list</a><a href="/versions/{CO}/r/{nxt['slug']}/" data-key="ArrowRight">[{ALL.index(nxt) + 1:02d}] {e_(nxt['title'])} &gt;</a></nav>"""
        write(f"versions/{CO}/r/{e['slug']}/index.html", co_page(main, f"{e['title']} · SDP-1", e["tried"], "rec-page"))
    for p in A.POSTS:
        write(f"versions/{CO}/transmissions/{p['slug']}/index.html", co_page(f'<p class="ln dim">{e_(p["date"])}</p><h1 class="ln big">{e_(p["title"])}</h1><div class="ln post">{p["body"]}</div>', p["title"], p["summary"]))


# =====================================================================
# G. Orrery: the work as a star system you can turn and fly into.
# =====================================================================
OR = "orrery"
FIELDS = ["Thermal", "Space science", "Propulsion", "Materials", "Robotics", "Software"]
DONE = {"Done", "Paper", "Presented"}


def or_nav(cur):
    items = [("sys", "System", f"/versions/{OR}/"), ("about", "Pilot", f"/versions/{OR}/pilot/"), ("notes", "Logbook", f"/versions/{OR}/logbook/")]
    return (f'<header class="hud-top"><a class="callsign" href="/versions/{OR}/">S.D. PATNAIK<small>Mechanical engineering · VIT Vellore</small></a><nav>'
            + "".join(f'<a href="{h}"{" aria-current=page" if k == cur else ""}>{n}</a>' for k, n, h in items) + "</nav></header>")


def or_page(cur, main, title, desc, cls=""):
    body = f"""<div class="stars" aria-hidden="true"></div>{or_nav(cur)}<main id="main">{main}</main>
<footer class="hud-foot">{''.join(f'<span>{x}</span>' for x in social())}</footer>"""
    return shell(OR, title, desc, body, cls)


def build_orrery():
    data = []
    for e in ALL:
        data.append(dict(slug=e["slug"], t=e["title"], s=e["status"], y=e["year"], acc=e["acc"],
                         orbit=-1 if e in FAIL else FIELDS.index(e["kind"]), done=e["status"] in DONE, fail=e in FAIL,
                         url=f"/versions/{OR}/b/{e['slug']}/"))
    systems = "".join(
        f'<li><h2>{f}</h2><ul>' + "".join(f'<li><a href="/versions/{OR}/b/{e["slug"]}/" data-slug="{e["slug"]}">{e_(e["title"])}</a></li>' for e in TRY if e["kind"] == f) + '</ul></li>'
        for f in FIELDS) + '<li><h2 class="debris">Debris field</h2><ul>' + "".join(
        f'<li><a href="/versions/{OR}/b/{e["slug"]}/" data-slug="{e["slug"]}">{e_(e["title"])}</a></li>' for e in FAIL) + "</ul></li>"
    main = f"""
<section class="sys">
  <canvas class="orrery" aria-hidden="true"></canvas>
  <div class="intro"><p class="tag">System map</p><h1>Every project, in orbit.</h1>
  <p>Each ring is a field I work in. Bright bodies are finished; hollow ones are still under way. The red fragments in the outer belt are the projects that failed. Drag to tilt the system; choose a body to fly in.</p></div>
  <div class="probe" aria-hidden="true"><b></b><span></span></div>
  <nav class="index" aria-label="All projects by field"><ol>{systems}</ol></nav>
</section>
<script type="application/json" id="bodies">{json.dumps(dict(fields=FIELDS, bodies=data))}</script>"""
    write(f"versions/{OR}/index.html", or_page("sys", main, "Swastik D. Patnaik: system map", "Every project by Swastik D. Patnaik, as a star system.", "home"))
    prov = "".join(f'<li><span>{e_(w)}</span><b>{e_(r)}</b><em>{e_(o)}</em></li>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{OR}/pilot/index.html", or_page("about", f"""<section class="panel wide"><p class="tag">Pilot</p><h1>Mechanical engineer by degree, space person by choice.</h1>
<p class="lede">A summer at the Physical Research Laboratory in Ahmedabad, cooling scientific cameras for astronomy, settled what I want: to work where engineering meets space science. I coordinate projects across 15+ student chapters for SEDS India.</p>
<p class="lede">Seeking summer 2027 research in propulsion, thermal systems and space instrumentation. <a href="mailto:{EMAIL}">{EMAIL}</a></p>
<ol class="prov">{prov}</ol></section>""", "Pilot · Swastik D. Patnaik", "About."))
    logs = ("".join(f'<li><a href="/versions/{OR}/logbook/{p["slug"]}/"><span>{e_(p["date"])}</span><b>{e_(p["title"])}</b></a></li>' for p in A.POSTS)
            if A.POSTS else "<li class='empty'>No entries yet. The first ones are write-ups of what broke and what I measured.</li>")
    write(f"versions/{OR}/logbook/index.html", or_page("notes", f'<section class="panel wide"><p class="tag">Logbook</p><h1>Notes</h1><ol class="logs">{logs}</ol></section>', "Logbook · Swastik D. Patnaik", "Notes."))
    for i, e in enumerate(ALL):
        prev, nxt = ALL[i - 1], ALL[(i + 1) % len(ALL)]
        bad = e in FAIL
        rows = ""
        for k, v in notes_of(e):
            val = "<ul>" + "".join(f"<li>{e_(x)}</li>" for x in v) + "</ul>" if isinstance(v, list) else e_(v)
            rows += f"<div><dt>{k}</dt><dd>{val}</dd></div>"
        orbit = "Debris field" if bad else f"{e['kind']} ring"
        main = f"""<article class="body-page{' bad' if bad else ''}">
  <div class="panel scan" data-obj="{e['slug']}"><span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>
    <p class="tag">Scan · {e['acc']}</p>{svg(e['slug'], e['title'])}</div>
  <div class="panel data"><p class="tag">{e_(orbit)} · {e_(e['year'])} · {e_(e['status'])}</p><h1>{e_(e['title'])}</h1>
    <dl>{rows}<div><dt>Instruments</dt><dd>{e_(e.get('medium', ''))}</dd></div><div><dt>Crew</dt><dd>{e_(e.get('credit', ''))}</dd></div></dl></div>
</article>
<nav class="jump"><a href="/versions/{OR}/b/{prev['slug']}/" data-key="ArrowLeft"><small>Previous body</small>{e_(prev['title'])}</a><a href="/versions/{OR}/" class="home">Back to the system</a><a href="/versions/{OR}/b/{nxt['slug']}/" data-key="ArrowRight"><small>Next body</small>{e_(nxt['title'])}</a></nav>"""
        write(f"versions/{OR}/b/{e['slug']}/index.html", or_page("sys", main, f"{e['title']} · Swastik D. Patnaik", e["tried"], "body"))
    for p in A.POSTS:
        write(f"versions/{OR}/logbook/{p['slug']}/index.html", or_page("notes", f'<article class="panel wide"><p class="tag">{e_(p["date"])}</p><h1>{e_(p["title"])}</h1>{p["body"]}</article>', p["title"], p["summary"]))


# =====================================================================
# H. Receiver: a deep-space station picking up transmissions.
# =====================================================================
RX = "receiver"


def rx_page(main, title, desc, cls="", cur=""):
    items = [("rx", "Signals", f"/versions/{RX}/"), ("about", "Source", f"/versions/{RX}/source/"), ("notes", "Notes", f"/versions/{RX}/notes/")]
    body = f"""<header class="rx-head"><a class="rx-name" href="/versions/{RX}/">Swastik D. Patnaik<span>receiving</span></a><nav>
{''.join(f'<a href="{h}"{" aria-current=page" if k == cur else ""}>{n}</a>' for k, n, h in items)}</nav></header>
<main id="main">{main}</main><footer class="rx-foot">{''.join(f'<span>{x}</span>' for x in social())}</footer>"""
    return shell(RX, title, desc, body, cls)


def build_receiver():
    rows = "".join(f"""<li class="sig{' lost' if e in FAIL else ''}" data-ch="{i}">
<a href="/versions/{RX}/s/{e['slug']}/"><span class="ch">CH {i + 1:02d}</span><span class="tt" data-text="{e_(e['title'])}">{e_(e['title'])}</span>
<span class="meta">{e_('Signal lost' if e in FAIL else e['kind'])} · {e_(e['year'])}</span><span class="bar" aria-hidden="true"><i style="--q:{30 if e in FAIL else (100 if e['status'] in DONE else 66)}%"></i></span></a></li>""" for i, e in enumerate(ALL))
    main = f"""<section class="rx-hero">
  <canvas class="waterfall" aria-hidden="true" data-n="{len(ALL)}" data-lost="{','.join(str(ALL.index(e)) for e in FAIL)}"></canvas>
  <div class="rx-copy"><p class="rx-k">Deep-space receiver · {len(ALL)} channels open</p>
  <h1>Signals from one engineer.</h1>
  <p>Each bright line in the waterfall above is a project I have worked on: propulsion, thermal systems, space instruments, robots and code. The strong ones are finished; the faint ones are still coming in. Three were lost, and I kept them on the list.</p></div>
</section>
<ol class="sigs">{rows}</ol>"""
    write(f"versions/{RX}/index.html", rx_page(main, "Swastik D. Patnaik: signals", "Every project by Swastik D. Patnaik, received as a signal.", "home", "rx"))
    prov = "".join(f'<li><span>{e_(w)}</span><b>{e_(r)}</b>, {e_(o)}</li>' for w, r, o, d in A.PROVENANCE)
    write(f"versions/{RX}/source/index.html", rx_page(f"""<section class="rx-text"><p class="rx-k">Source identified</p><h1 class="decode" data-text="Mechanical engineer by degree, space person by choice.">Mechanical engineer by degree, space person by choice.</h1>
<p>A summer at the Physical Research Laboratory in Ahmedabad, cooling scientific cameras for astronomy, settled what I want: to work where engineering meets space science. I coordinate projects across 15+ student chapters for SEDS India.</p>
<p>Seeking summer 2027 research in propulsion, thermal systems and space instrumentation: <a href="mailto:{EMAIL}">{EMAIL}</a></p><ol class="prov">{prov}</ol></section>""",
        "Source · Swastik D. Patnaik", "About.", "", "about"))
    nl = ("".join(f'<li><a href="/versions/{RX}/notes/{p["slug"]}/"><span>{e_(p["date"])}</span><b>{e_(p["title"])}</b></a></li>' for p in A.POSTS)
          if A.POSTS else '<li class="empty">Nothing received yet. The first notes are write-ups of what broke and what I measured.</li>')
    write(f"versions/{RX}/notes/index.html", rx_page(f'<section class="rx-text"><p class="rx-k">Notes</p><h1>Longer transmissions</h1><ol class="notes">{nl}</ol></section>', "Notes · Swastik D. Patnaik", "Notes.", "", "notes"))
    for i, e in enumerate(ALL):
        prev, nxt = ALL[i - 1], ALL[(i + 1) % len(ALL)]
        bad = e in FAIL
        rows = ""
        for k, v in notes_of(e):
            val = "<ul>" + "".join(f"<li>{e_(x)}</li>" for x in v) + "</ul>" if isinstance(v, list) else f"<p>{e_(v)}</p>"
            rows += f"<section><h2>{k}</h2>{val}</section>"
        main = f"""<article class="tx{' lost' if bad else ''}">
<p class="rx-k">CH {i + 1:02d} · {e['acc']} · {e_('Signal lost' if bad else e['kind'])} · {e_(e['year'])} · {e_(e['status'])}</p>
<h1 class="decode" data-text="{e_(e['title'])}">{e_(e['title'])}</h1>
<div class="tx-grid"><figure class="recon" data-obj="{e['slug']}">{svg(e['slug'], e['title'])}<figcaption>Reconstructed from signal</figcaption></figure>
<div class="tx-body">{rows}<p class="tx-meta">{e_(e.get('medium', ''))}<br>{e_(e.get('credit', ''))}</p></div></div></article>
<nav class="rx-turn"><a href="/versions/{RX}/s/{prev['slug']}/" data-key="ArrowLeft"><small>CH {ALL.index(prev) + 1:02d}</small>{e_(prev['title'])}</a><a href="/versions/{RX}/s/{nxt['slug']}/" data-key="ArrowRight"><small>CH {ALL.index(nxt) + 1:02d}</small>{e_(nxt['title'])}</a></nav>"""
        write(f"versions/{RX}/s/{e['slug']}/index.html", rx_page(main, f"{e['title']} · Swastik D. Patnaik", e["tried"], "tx-page", "rx"))
    for p in A.POSTS:
        write(f"versions/{RX}/notes/{p['slug']}/index.html", rx_page(f'<article class="rx-text"><p class="rx-k">{e_(p["date"])}</p><h1>{e_(p["title"])}</h1>{p["body"]}</article>', p["title"], p["summary"], "", "notes"))


if __name__ == "__main__":
    build_console()
    build_orrery()
    build_receiver()
    print("sci-fi versions built")
