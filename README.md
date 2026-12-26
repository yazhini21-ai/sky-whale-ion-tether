# Sky-Whale Ion Tether

A complete, playable 2D stealth game built with **HTML5 Canvas**, **CSS**, and **vanilla JavaScript** (ES modules, zero build step, zero external assets).

Set in sunlit high-altitude **sky-whale cloud docks**, you pilot a mechanical **four-pole winch-tether assembly** to guide drifting luminous ions through winding glass conduit tubes. Alternate between two quadrupole field configurations, extend or shorten your tether poles, activate Field Nodes, outmaneuver your own **3.0-second trailing shadow echo**, and dodge **timed snapping winch cables**.

---

## Playable Levels

### Level 1 — Guided Starter Dock
- Calm cloud dock featuring a single sweeping winding conduit tube and forgiving tube walls.
- Short 4-step on-screen tutorial teaching movement, quadrupole field alternation, tether span control, and Field Node activation.
- The **3.0-second delayed shadow echo** awakens smoothly after you complete the basic controls tutorial.
- **Goal:** Guide **8 ions** into the Collection Dock to unlock Level 2.

### Level 2 — Multi-Node Sky Dock
- Distinct twilight sky dock with a longer S-bend winding conduit tube and **3 interactive Field Nodes** (`West Relay`, `Center Spine`, `East Dock Node`).
- The **3.0-second trailing shadow** stays active from the start.
- **Timed snapping winch cables** cycle through slack → amber warning → red critical flicker → snap whip arc → cooldown.
- **Goal:** Guide **14 ions** into the Collection Dock to win the game.

---

## Controls

| Key / Action | Function |
|---|---|
| `WASD` or `Arrow Keys` | Move the winch-tether assembly |
| `Space` | Alternate field configuration (`α AXIAL` Cyan ↔ `β DEFLECT` Amber) |
| `Q` / `E` | Shorten / Extend the four tether poles (adjusts range & tension) |
| `Mouse` | Aim the field gently and hover Field Nodes |
| `Left Click` | Activate the selected Field Node |
| `P` or `Escape` | Pause / Resume (also closes open modals) |
| `R` | Instantly restart the current level without reloading |
| `M` | Toggle procedural audio mute |

---

## Features
- **Quadrupole Alternate-Driven Physics:** `α AXIAL` (cyan) focuses and accelerates ions along axial conduit lanes; `β DEFLECT` (amber) redirects ions around angled bends and vertical drops.
- **Frame-Rate-Independent 3.0s Shadow Replay:** Timestamped player snapshots keyed by monotonic simulation time guarantee an exact 3-second shadow delay at 30, 60, or 144+ Hz.
- **Original Procedural Canvas Art:** Parallax sky-whales with undulating fins/tails, layered drifting cumulus clouds, riveted floating dock platforms, brass-trimmed glass conduits with animated chevrons, tension-vibrating braided cables, smooth ion trails, field pulses, and hit/snap FX.
- **Procedural Web Audio SFX:** Lightweight synthesized sound effects for field switches, pentatonic ion collection chimes, node activation, cable warnings/snaps, shadow awakening, hits, game over, and victory — plus a persistent mute toggle.
- **Accessibility & Persistence:** Respects `prefers-reduced-motion`, includes an in-game reduced-motion toggle, keyboard focus-visible rings, responsive layout down to smaller screens, and `localStorage` persistence for Level 2 unlock and best stats.

---

## Local Setup

Because this project uses native ES modules (`<script type="module">`) with relative paths, serve the folder over HTTP rather than opening `index.html` via `file://`:

```bash
# Using Node.js (if installed)
npx serve .

# Using Python 3 (if installed)
python -m http.server 4173
```

Then open `http://localhost:4173/` in any modern browser.

On Windows without Node/Python, you can also use VS Code **Live Server**, or PowerShell's `System.Net.HttpListener`.

### Running the Automated Test Suite
With the local server running, open:

```text
http://localhost:4173/tests/verify.html
```

This runs 10 browser-native module tests covering geometry helpers, level integrity, exact 3.0s shadow delay across 30 FPS and 144 FPS, quadrupole force alternation, ion guidance/containment/collection, snapping cable state transitions, damage & invulnerability frames, and `localStorage` unlocking.

---

## Project Structure

```text
sky-whale-ion-tether/
├── index.html             # Semantic shell, HUD, tutorial banner, overlays
├── style.css              # Sky-dock theme, responsive container rules, reduced-motion
├── js/
│   ├── main.js            # Entry point, resize handling, boot
│   ├── game.js            # Game loop, state machine, tutorial & FX controller
│   ├── constants.js       # Shared dimensions, tuning, field metadata, palette
│   ├── utils.js           # Vector, polyline projection, quadrupole pole math
│   ├── storage.js         # Safe localStorage progress & settings helpers
│   ├── levels.js          # Level 1 & Level 2 data definitions
│   ├── input.js           # Keyboard & pointer input controller
│   ├── shadow.js          # Timestamped 3.0s shadow replay engine
│   ├── physics.js         # Winch assembly, field forces, nodes, ion dynamics
│   ├── hazards.js         # Snapping cable state machine & ambient clouds/whales
│   ├── collisions.js      # Tube containment, capture, shadow/cable damage
│   ├── audio.js           # Procedural Web Audio synthesizer
│   ├── renderer.js        # Canvas renderer orchestrator (DPR-aware)
│   ├── render-world.js    # Sky backdrop, sky-whales, clouds, dock platforms
│   ├── render-conduit.js  # Winding glass conduits, emitter, goal dock, nodes
│   ├── render-entities.js # Winch assembly, ions, shadow echo, cables, FX
│   └── hud.js             # HUD updates, screens, focus management
└── tests/
    ├── verify.html        # Browser test runner UI
    └── verify.js          # 10 unit & simulation verification checks
```

---

## GitHub Pages Deployment

All assets and imports use relative paths (`./style.css`, `./js/main.js`, `./tests/verify.html`), so the repository works out of the box on **GitHub Pages**:

1. Push the repository to GitHub (after reviewing commits).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, pick `main` and `/ (root)`.
4. Save — your game will be live at `https://<username>.github.io/<repo-name>/`.
