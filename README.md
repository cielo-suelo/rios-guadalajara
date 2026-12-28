# Ríos de Guadalajara

Interactive satellite map of the Lerma–Chapala–Santiago system around Guadalajara, opening on Jalisco state: the named rivers of Mexico and state borders (Natural Earth), rivers to the Pacific, CONAGUA watersheds and aquifers, INEGI municipal limits, pollution (SEMARNAT RETC industry, CONAGUA/CEA water quality, discharges, hotspots), SIAPA water infrastructure, Lake Chapala levels and the Barranca de Huentitán.

- View: `node .claude/serve.js`, then open http://localhost:8766
- Rebuild map data from the research files: `node source/build.mjs`
- Spanish text: the research files are in English; `source/es.txt` holds the translations the build applies. It lists any text it finds still in English.
- `source/rios-data/` holds the compiled research (sources and caveats are inside each JSON's `meta`/`caveats`).

## Features
- **Ríos de México**: rivers ranked from most polluted to cleanest with CONAGUA station data (method in `source/ranking.mjs`, output `data/ranking.json`).
- **Why polluted**: six story stops, then **Key facts**: 20 facts, each flies the map to where it happened (map views set in `source/build.mjs`, `FACTVIEW`).
- **Topography**: relief shading (on) and 3D terrain (Layers → Base map), from AWS Terrain Tiles. The pad under the zoom buttons tilts, rotates and moves the camera.
- Clicking a feature opens a docked details card (top right); click empty map, press Esc or × to close.

## Rebuilding needs three Natural Earth files (not in the repo)
Download into `source/rios-data/` from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson (public domain), then run `node source/build.mjs`:
`ne_10m_rivers_lake_centerlines.geojson`, `ne_10m_rivers_north_america.geojson`, `ne_10m_admin_1_states_provinces.geojson`.

Live site: https://cielo-suelo.github.io/rios-guadalajara/
