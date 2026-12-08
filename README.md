# Machinist Calc

An offline desktop calculator suite for machinists — thread calculations, tap
drills, speeds & feeds, surface finish, bolt circles, true position, and ISO
tolerances — inspired by [theoreticalmachinist.com](https://theoreticalmachinist.com).
Built with Electron; runs on **Windows, macOS, and Linux**. No telemetry, and
no network access beyond an optional update check against GitHub Releases —
every calculation runs locally in the app.

## Calculators

| Calculator | Standard referenced |
| --- | --- |
| Unit Converter | Exact length/speed unit definitions |
| Tap Drills (Imperial & Metric) | ASME B1.1 / ISO 68-1, ISO 965-1 |
| Thread Calculator (Unified, Metric & ACME, incl. 1A/2A/3A, 1B/2B/3B, 6H/6g/4g6g, and 2G/3G/4G tolerance classes plus 3-wire measurement-over-wires for all three) | ASME B1.1 / ISO 68-1, ISO 965-1 / ANSI-ASME B1.13M, ASME/ANSI B1.5, ASME B1.2 |
| Speeds & Feeds (with recommended SFM by material/tool; a combined milling/turning/drilling speed-feed calculator with material removal rate and estimated machining time from area, volume, or length of material to remove, and a radial/diametric toggle for turning's depth of cut; feed-per-tooth conversion with optional radial chip thinning for side milling (width of cut or stepover %) or axial chip thinning by entry angle for high-feed face mills and turning) | Conventional machining relations |
| Bolt Circle | Analytic geometry |
| Right Triangle Solver | Plain trigonometry (Pythagorean theorem / SOH-CAH-TOA) |
| True Position | ASME Y14.5 |
| Surface Finish | Theoretical cusp height / DOC, Ra and RMS (Rq) from feed, tip/nose radius (0 = sharp) and included angle (default 90°) — round-nose turning and V-tool serrations in one model; reminds the user to verify the roughness parameter/standard on the drawing |
| ISO Tolerance / Limits | ISO 286-1 |
| Reference Charts | ASME B94.11M drill size tables |

Each panel in the app states which standard (if any) its formula is based
on, and every formula in [`src/js/calc-core.js`](src/js/calc-core.js) is
documented with the same citation in its JSDoc comment. Where a calculator
uses a simplification (e.g. the ISO 286-1 tolerance calculator uses the
nominal size directly rather than the official size-range midpoint), that's
called out explicitly rather than silently approximated.

## Settings

The **Settings** panel lets you pick which calculator opens by default the
next time Machinist Calc starts, saved locally (`localStorage`) — nothing
leaves the machine.

## Development

Requires [Node.js](https://nodejs.org) 18+.

```bash
npm install
npm start        # launch the app
npm test          # run the calculation-engine test suite
npm run lint       # lint
```

## Building installers

```bash
npm run dist:win     # Windows (NSIS installer + portable .exe)
npm run dist:mac      # macOS (DMG + .zip) — must run on macOS
npm run dist:linux     # Linux (AppImage + .deb)
```

Each platform also has a no-install-required "portable" option: the
Windows *portable* `.exe` and macOS `.zip` need no installer, and Linux's
`AppImage` is already portable by design.

macOS installers must be built on a macOS host/CI runner, so CI builds each
OS's installer natively on that OS's own runner.

**Download a build without building it yourself:** every PR and push to
`.github/workflows/ci.yml`'s `build` job uploads the Windows/macOS/Linux
installers as workflow artifacts (14-day retention) — open the run under the
PR's checks and grab them from the *Artifacts* section. Pushing a `v*` tag
rebuilds and publishes all three installers to a GitHub Release for that tag,
along with the update metadata the in-app auto-updater checks against.

## Auto-Update

Packaged builds check GitHub Releases for a newer version a few seconds after
launch, and via **Help → Check for Updates...** at any time. This is the only
network call the app makes. If a newer release is found it downloads
automatically and prompts to restart once ready; a failed background check
fails silently, while a manual check always reports the result (up to date,
update found, or error).

The **Windows NSIS installer**, **Linux `AppImage`**, and **Linux `.deb`**
targets can self-update in place. The Windows *portable* `.exe` can't (inherent
to that target type) and needs a manual grab from the releases page.

**macOS currently can't self-update either** — not because of `.dmg` vs.
`.zip` (self-update on macOS works from either once installed, since it's the
same running app bundle checking for updates), but because self-update on
macOS requires the app to be code-signed, and this project's CI builds macOS
unsigned (`CSC_IDENTITY_AUTO_DISCOVERY: false`, no signing certificate). Mac
users need to grab the new installer manually from the
[releases page](https://github.com/i-machine-things/machinist-calc/releases)
until the app is code-signed.

## Feedback and issues

**Help → Issues on GitHub...** opens this repository's issue tracker in your default browser. Posting there needs a
GitHub account; the app itself makes no network request when you click it — your browser does.

## Project structure

```
main.js              Electron main process (window, menu, icon)
preload.js            No-op — the renderer is fully self-contained
src/index.html         App shell (sidebar nav + calculator panels)
src/css/style.css       Dark theme
src/js/calc-core.js      Pure calculation engine (used by the renderer AND tests/run.js)
src/js/app.js           DOM wiring for the calculator panels
tests/run.js           Dependency-free test suite for calc-core.js
scripts/generate_icons.py  One-off script that generated build/icon.{png,ico,icns}
build/                Packaged-app icons
```

## Icons

`build/icon.png` / `.ico` / `.icns` are a placeholder "MC" monogram
generated by `scripts/generate_icons.py` (Python + Pillow). Swap in real
branding by replacing those three files — no code changes needed.
