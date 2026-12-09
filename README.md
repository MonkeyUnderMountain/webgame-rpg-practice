# Tianle Yang · The Study

An illustrated pixel-art academic homepage for Tianle Yang, built on a single **640×360** layered Aseprite room and exported at **3× / 1920×1080**.

The room is the site's only scene. Six hotspots connect the furniture to the homepage:

| Section | Object |
| --- | --- |
| **News** | cork noticeboard |
| **Research** | chalkboard |
| **About** | desk + chair workspace |
| **Notes** | bookcase |
| **Side quests** | supply box beside the desk |
| **Look outside** | wooden door |

The three pinned notes on the noticeboard are still individually readable; clicking the cork board itself opens **News**.

## Run locally

Open PowerShell in this directory. Install dependencies on the first run, then start Vite:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local address Vite prints. In the study:

- Hover or click any of the six objects, or navigate with **Tab** and **Enter** / **Space**.
- Click a pinned note to read its short text; click the surrounding board for **News**.
- Press **Esc** or click outside a panel to close it.
- Append `?debug=hotspots` to the URL to inspect the 640×360 pixel hit mask and Marching Squares contours.

## Edit the room

The editable master is [`artwork/study/room/study-master.aseprite`](artwork/study/room/study-master.aseprite). It is rebuilt from [`room-base.png`](artwork/study/room/room-base.png), the native-size [props](artwork/study/room/props/), and the [furnished reference](artwork/study/references/reference.jpg) by [`scripts/init-study-master.lua`](scripts/init-study-master.lua).

Layer groups (strictly separating **pure materials**, **atmosphere/AO**, and **directional light**):

- `00_room_base` — stone wall (`y=0..291`), dressed stone plinth (`y=292..301`), and one-point perspective stone floor (`y=302..359`).
- `02_floor_decor` — one-point perspective worn burgundy tapestry rug (`prop_rug`), placed beneath floor shadows and warm lantern glow so lighting falls naturally onto the fabric.
- `05_atmosphere` — dark gothic cool room ambient and furniture contact AO (`prop_room_ambient`, `prop_floor_shade`), cleanly separated from directional lights.
- `08_back_light` — brick-aware lantern wall glow + pure smooth floor glow (`prop_wall_lamp_glow`), sunlit window wall bounce (`prop_window_bounce`), and perspective window sunlight (`prop_window_light`), beneath the furniture.
- `10_beyond` / `20_furniture` — mountain-valley & floating-citadel window view, plus pure-material window frame, door, raised chalkboard, static iron wall lantern housing, Mea Culpa from *Blasphemous* with two thorns anchoring it in the stone joints, upright glintstone astrolabe staff in iron floor stand, desk, computer, open book, inkwell & quill, chair, gothic bookcase (crown, scrolls, tetrahedron on shelf 3 stack, and static crystal chalice stand), noticeboard, and supply box.
- `30_chalkboard` — the chalk diagram (`prop_chalkboard_d1`, ready for multi-diagram cycling in Step 2.4).
- `35_notice_papers` — three pinned notes; layer name is the title, **User Data** is the text.
- `40_lights_and_screens` — three independent four-frame animated overlays: lantern flame (`prop_wall_lamp_flame`, `280ms`), floating glintstone octahedron crystal in bookcase shelf 3 (`prop_crystal_float`, `520ms`), and monitor pulse (`prop_monitor_pulse`, `900ms`).
- `45_front_light` / `50_atmosphere_fg` — Z-buffered directional rim light & glintstone alcove glow over furniture (`prop_lamp_rim`, `prop_window_rim`, `prop_crystal_glow`) and corner foreground mood shade (`prop_mood_shade`), kept independent from furniture materials for easy atmosphere switching.
- `99_hotspot_mask` — fallback colour mask; `art:export` automatically derives `hotspots.png` from live furniture layer alphas so moving furniture in Aseprite moves its hit mask automatically.

After editing layers in Aseprite, run:

```powershell
npm.cmd run art:export
```

This invokes Aseprite CLI ([`scripts/export-study.mjs`](scripts/export-study.mjs)) to export the 3× room base, trim and export all static/animated props to `public/art/study/props/`, export 3× extension tiles (`tiles/`) and pixel UI frames (`ui/`), keep `hotspots.png` at 640×360, and regenerate [`src/study-scene.json`](src/study-scene.json).

To sync hand-edited pixels and moved coordinates from `study-master.aseprite` back into [`artwork/study/room/props/`](artwork/study/room/props/) and [`artwork/study/room/layout.json`](artwork/study/room/layout.json), run:

```powershell
npm.cmd run art:sync
```

`npm.cmd run art:repave` re-paves `room-base.png` and the continuous perspective extension bands (`side-left.png`, `side-right.png`, `floor-bottom-tile.png`) from [`artwork/study/room/tiles/`](artwork/study/room/tiles/) and updates **only** `00_room_base` inside `study-master.aseprite` without touching any hand-edited furniture or light layers. `npm.cmd run art:init` rebuilds the master from `props/` + `layout.json` and exports.

To rearrange the bookcase, expand `20_furniture/prop_bookcase`. Each of its four shelves has a board and movable book groups built from the same [upright, leaning and stacked books](artwork/study/room/props/bookcase/). The whole cabinet exports as one `props/bookcase.png`; the brass tetrahedron lives in `shelf_3`.

The wrought-iron lantern housing (`20_furniture/prop_wall_lamp`) and crystal chalice (`20_furniture/prop_crystal_stand`) are single static frames, while their four-frame animations (`40_lights_and_screens/prop_wall_lamp_flame`, `prop_crystal_float`) and the monitor pulse (`prop_monitor_pulse`) export as independent overlays so static frames never jitter under fractional CSS scaling. Per-state `durationMs` in [`scripts/export-study.lua`](scripts/export-study.lua) sets the lantern flame to 280 ms, the floating crystal to 520 ms, and the monitor pulse to 900 ms per frame.

The stone wall, plinth, and perspective floor are generated from 1× source sheets in [`artwork/study/room/tiles/`](artwork/study/room/tiles/) (`wall-tile.png`, `plinth-stones.png`, `floor-pavers.png`) via [`scripts/pave-floor.lua`](scripts/pave-floor.lua). On non-16:9 desktop viewports, four pixel-aligned extension bands fill the extra space around the core 640×360 room without cropping furniture. The [AI mood reference](artwork/study/references/ai-mood.jpg) is a lighting/colour study generated from the room and the furnished reference; it is not loaded by the game.

## Edit the section content

The five written sections are plain HTML in [`content/home/`](content/home/):

| Section | File |
| --- | --- |
| About | [`profile.html`](content/home/profile.html) |
| Notes | [`notes.html`](content/home/notes.html) |
| News | [`news.html`](content/home/news.html) |
| Research | [`research.html`](content/home/research.html) |
| Side quests | [`quests.html`](content/home/quests.html) |

Edit the HTML, then refresh the page and check the matching object, the top navigation, and the `#profile` / `#notes` / `#news` / `#research` / `#quests` URL anchors.

The fullscreen view beyond the door is data-driven via [`src/outsideScenes.ts`](src/outsideScenes.ts) and [`src/outsideView.ts`](src/outsideView.ts) (currently displaying [`public/art/study/outside/sky-islands.jpg`](public/art/study/outside/sky-islands.jpg)). Adding more entries to `OUTSIDE_SCENES` automatically enables a corner scene switcher.

The desk monitor runs a decoupled `58×33` multi-channel pixel screen via [`src/monitorScreens.ts`](src/monitorScreens.ts) and [`src/monitorView.ts`](src/monitorView.ts) (built-in **LaTeX Terminal**, **Hollow Knight**, **Super Mario 1-1**, **Blasphemous**, and **EVA-01 · NERV** loops; click the monitor to switch channels, or drop any `.gif` / `.webp` / `.png` into `public/art/study/screen/` and add one entry).

Six subtle room easter eggs (wall lantern 3-layer light toggle, **Mea Culpa** blade glint & lines, glintstone staff-to-crystal cross-room resonance, 3-hue floating crystal, wiggling quill, and open-book margin notes) live in [`src/roomInteractions.ts`](src/roomInteractions.ts), paired with zero-asset Web Audio feedback sounds in [`src/sfx.ts`](src/sfx.ts) sharing the single footer `Music on / off` switch.

Standalone long-form pages (such as [`Seminars/Fall26/dynamics-on-projective-spaces.html`](Seminars/Fall26/dynamics-on-projective-spaces.html)) are built natively as a Vite multi-page app via [`vite.config.mjs`](vite.config.mjs), sharing the dark stone TUI theme (`src/styles/page.css`, `VT323` + `EB Garamond`) and opt-in local KaTeX math (`src/pages/math.ts`) without adding any bundle weight to the main study homepage.

## Build for production

```powershell
npm.cmd run build
```

This type-checks the TypeScript source and builds the static site into `dist/`.

## Project layout

| Path | Contents |
| --- | --- |
| [`artwork/study/room/`](artwork/study/room/) | Aseprite master, 640×360 base, native props and floor tiles |
| [`artwork/study/references/`](artwork/study/references/) | Furnished stone-room reference and AI lighting study |
| [`artwork/study/archive/`](artwork/study/archive/) | Retained early concepts, pixel tests and the [hand-traced 320×180 project](artwork/study/archive/perspective-tracing/study-v3-trace-320.aseprite) |
| `public/art/study/` | Runtime `study.png`, `preview.png`, `hotspots.png`, `props/*.png`, `tiles/`, `ui/` and `outside/` |
| `scripts/` | Aseprite initialization, floor paving and export scripts |
| `src/` | Scene runtime, hit-mask tracing, panels, outside view, and standalone page shell / KaTeX modules |
| `content/home/` | Editable HTML for the five homepage section panels |
| [`Seminars/`](Seminars/) | Standalone seminar pages auto-discovered by [`vite.config.mjs`](vite.config.mjs) |
| `docs/` | [**Resume & handoff**](docs/HANDOFF.md) & [roadmap](docs/ROADMAP.md); **Guides**: [editing guide](docs/guides/EDITING_GUIDE.md), [Node.js & tooling guide](docs/guides/NODEJS_GUIDE.md); **Design**: [architecture](docs/design/ARCHITECTURE.md), [art direction](docs/design/ART_DIRECTION.md), [tiled & layout plan](docs/design/TILED_AND_LAYOUT_PLAN.md), [outside scene design](docs/design/OUTSIDE_SCENE_DESIGN.md), [interactions & easter eggs](docs/design/INTERACTIONS_AND_EASTER_EGGS.md), [standalone pages design](docs/design/STANDALONE_PAGES_DESIGN.md) |

## Credits

The code is MIT licensed. Music, homepage artwork, and fonts are credited in [CREDITS.md](CREDITS.md).
