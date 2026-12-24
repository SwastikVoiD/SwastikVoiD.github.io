# swastikvoid.github.io

The portfolio of Swastik D. Patnaik, built as a small museum: a gallery of trying and a museum of failure.
Served by GitHub Pages at https://swastikvoid.github.io.

- Content and page templates: `build.py`. Line drawings: `drawings.py`.
- Run `python3 build.py` after any change; it writes every page.
- Design notes: `DESIGN.md`.
- Fonts: Gloock and Hanken Grotesk, self-hosted under the SIL Open Font License (`assets/fonts`).

## Uphill (3D version)

Source in `uphill/`: objects in `src/models.js`, places in `src/world.js`, particles in `src/particles.js`, scroll and camera in `src/main.js`,
words in `site.py`, styles in `uphill.css`. Build with `cd uphill && npm install && python3 site.py`; it writes `versions/uphill/`.
Uses three.js (MIT) and the Special Gothic fonts (SIL Open Font License), both served from this site.

## Versions

`variants.py` builds alternative designs from the same content into `versions/` (notebook, trajectory, index).
Compare them at https://swastikvoid.github.io/versions/. Run `python3 build.py && python3 variants.py` after editing content.
Blog posts go in `posts/` (see `posts/README.md`); building them needs `pip install markdown`.
