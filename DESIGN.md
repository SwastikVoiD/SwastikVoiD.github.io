# Design notes

The site is a small museum: a gallery of trying and a museum of failure.
Each page is a room with its own wall colour, the way real galleries paint rooms.

## Rooms

| Room | Path | Wall |
| --- | --- | --- |
| Foyer | `/` | plaster `#E9EAE6` |
| Gallery of Trying | `/trying/` | gallery green `#22372E` |
| Museum of Failure | `/failure/` | oxblood `#4A1B1E` |
| Reading Room | `/reading-room/` | reading blue `#1C2A3F` |
| Visitor desk | `/visitor-desk/` | plaster |
| One object | `/exhibits/<slug>/` | its room's wall |

Brass `#C49B5A` is the only accent: frames, placard rules, drawings.
Placards are paper `#F2F1EC` with graphite ink `#1C1F23`.

## Type

- Gloock: room names, object titles, wall text.
- Hanken Grotesk: everything else. Sentence case, no all-caps labels.

## Objects

There are no photos yet, so every object is a line drawing in brass:
a section, a plot or a plan of the real thing. Replace or add photos per object later
(`photo` field in `build.py`).

## Motion

- Moving between rooms: the new room opens as a circle from where you clicked
  (cross-document View Transitions; Chrome and Edge, plain navigation elsewhere).
- An object's frame flies from the wall into its own page.
- Dark rooms have a soft spotlight that follows the pointer (mouse only).
- Frames on the gallery wall light up as they come into view.
- All of it is off with reduced motion.

## Editing

All content lives in `build.py`. Run `python3 build.py` to regenerate every page.
