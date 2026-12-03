# Website architecture

The root index.html is a static, offline-compatible shell: four mutually exclusive views, no external dependencies or build process. Navigation and language preferences are stored locally.

- styles/base.css: original shared styles; styles/calculators.css: existing calculator-specific styles; styles/app.css: new responsive application shell and star map.
- scripts/core.js: arithmetic and safe local storage.
- scripts/models/parameters.js: Genesis calibration and time model.
- scripts/models/star-data.js: 37 frozen node prices (total 8441), 44 graph edges; sourced from test/verified8441/model_costs.py and test/solver8441/round_kernel.py.
- scripts/models/orbital.js: fixed 0.1-game-second production recurrence with no search. Current node effects and previous-collapse snapshot are separate.
- scripts/features/: controllers and renderers for the three calculation views.
- scripts/i18n/{en,zh,ja}.js: keyed language data; index.js provides t(key, params) and placeholder interpolation.
- scripts/app.js and start.js: navigation, startup, input persistence, shared events.

The old optimizer/search code remains untouched. Orbital recurrence comparison with Python trace_segment (jump=False): four scenarios (empty map, Lyra complete, full map, partial Phoenix snapshot). Purchase counts and rewards agree; maximum relative numerical difference 3.03e-13. These are regression cases, not proof of game-source equivalence.

## Numbered chapter workbench (latest)
- I Orbital and II Star Map share one view and one simulation timeline, with separate navigation anchors. III Supernova, IV Black Hole, V Genesis and VI Observation are reserved for future modules; VII Multiverse and VIII Big Freeze are already available. Variables remain a utility view.
- scripts/ui/math.js extracts the existing native MathML renderer, shared by orbital equations and Multiverse; styles/math.css defines formula typography.
- scripts/models/best-route.js stores the historical candidate with 22.5 seconds of manual-operation overhead. The web replay removes this overhead: 597.3913043478262 seconds at time flow 2.53, with instantaneous collapse followed by sequential node purchases. The shared time-flow input rescales the replay; it is not a global optimality proof. Four collapse rewards 9, 313, 3333 and 4869; final 37 nodes, 83 dust. No optimizer is launched.
- Frame snapshots expose orbital counts, prices, upgrades, conjunction charge/active duration, well level and production. Playback updates stable SVG nodes and edges, separate from the yellow inspection state. Previous-collapse nodes use a dashed pale blue border.
- Browser smoke checks: 3 languages x 4 views; 1440, 1024, 768, 390 and 320 widths; orbit/upgrade/node selection, deselection, linked navigation, formula rendering, constellation bonuses, replay and endpoint.

- Orbital formula dock: localized semantic mathematical terms and responsive operator-separated equation chunks. No optimizer or new mathematical approximation is introduced.

## Orbital panel revision (2026-12-03)
- Extra time flow is a user-adjustable reward multiplier (2.53 as the current prefilled value; 1 means no extra reward). The existing in-game node multiplier remains part of the production model, not an input hint.
- Orbital rows put the ten tier cells and current tier adjacent to the purchase control; locked tiers display the required star node. Syzygy and Gravity Well display charge/time, levels, multipliers and cost/condition. Action surfaces inspect simulation formulas, not manual purchases.
- Constellation bonuses remain beside the map; node picker, description, equation, price, and activation controls are grouped below it.

## Unified dark visual system and KaTeX
- styles/app.css owns shared theme tokens, shell, typography, cards, inputs and tab styling. styles/orbital.css replaces the former layered orbital overrides; styles/math.css defines equation surfaces only. No more orbit-list.css.
- vendor/katex contains pinned KaTeX 0.19.1, its original fonts, package metadata and license. No CDN dependency. scripts/ui/math.js uses the official KaTeX API for static and live equations; scripts/ui/orbital-formulas.js retains only localization and responsive equation layout.
- Star state: unreached is muted, reachable is outlined, purchased emits its constellation color, prior-collapse inheritance is dashed, inspection has a separate gold ring. The graph topology and model are unchanged.

- Theme: deep blue-violet cosmic background (#080710) and panels (#10101f); full-viewport navigation background with independently constrained contents. Desktop orbital columns dedicate more room to upgrades and less to unused orbital space. The collapse inspector displays peak-energy readiness (1e12 threshold), actual frame reward, and the model equation; it never changes the simulation clock or triggers an unscheduled collapse.

## Orbital visual telemetry
- Independent I Orbital and II Star Map headings, shared bright cyan-green accent and higher contrast typography. Orbit rows display the upstream product in localized per-second units and energy threshold locks; the simulation purchase policy is unchanged.
- Model snapshots carry visual-only cumulative orbital revolutions (base period, gravity, speed upgrade, constellation speed, active conjunction, and orbit-specific speed factors; no output-only multipliers), plus exact sampled Spark source terms. Replay interpolates revolutions within a collapse round and resets at collapse; pause and seek are deterministic. No production equation or route optimization change.
- Star Map sidebar includes live dust, Polaris progress, and collapse readiness. Simulation summary cards use resource-specific color accents.
