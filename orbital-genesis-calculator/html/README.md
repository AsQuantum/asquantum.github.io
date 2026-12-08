# HTML source modules

The generated static entry is index.html. Edit html/index.html and its included fragments, then run:

    node tools/build-html.cjs
    node tools/build-html.cjs --check

The builder expands local includes at build time; no runtime HTML fetch is required.

- html/layout: document head, navigation, footer, script loading order.
- html/views: page shells; orbital, supernova and simulation subfolders contain the production, research/description, automation, replay and formula reference fragments.
- scripts/models: numerical mechanics and observed catalogs; no browser UI control.
- scripts/formulas: I–IV named equation catalogs; current selections remain independent of visual selection.
- scripts/simulation: session adapter gateway, initial settings, automation preferences and timeline utilities; I–III still use the existing simulation engine, route playback uses its own registered adapter.
- scripts/ui: navigation, reset, formula/control workspace, automation rendering, IV panel rendering and localization.
- scripts/features: page controllers; IV consumes the shared frame and never advances an independent clock or edits its state.
- scripts/i18n: zh-cn.js, en-us.js and jp.js are the three translation dictionaries.
- styles/control-workspace.css: shared popup, mobile tabs and dropdown navigation. styles/math.css: equation rendering.

IV's complete settlement and reset integration is intentionally deferred. Its state is projected from frame.blackhole when present; controls are read-only until the shared engine implements them. Existing hidden compatibility controls still support I–III legacy inputs. Do not treat fitted IV coefficients as validated physics.

New feature modules must follow [the integration contract](../doc/MODULE-INTEGRATION.md).

Formula components: [API and integration guide](../doc/FORMULA-API.md). Edit html/layout/formula-templates.html and styles/formula-tree.css only for shared component changes; new formulas use the registry and schema.
