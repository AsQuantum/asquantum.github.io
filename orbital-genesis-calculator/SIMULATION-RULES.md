# Simulation and future charts
- Present simulation has priority over forecasts; predictions must never pause playback or reset the playback clock.
- Forecasts are independent snapshots: cancel superseded work and discard stale results.
- On a state change replace only the current instant, preserve earlier history (at most 60 minutes), discard the old future and rebuild incrementally.
- Forecast computation uses worker batches or bounded frame slices; chart sampling and painting use cancellable frame jobs.
- Apply to every simulation view, including stopped playback, manual actions, automation changes and horizon extensions.
- Starless Night reward counts owned star-chart nodes, including Polaris (0–37), not completed constellations or orbital types.

- Keep the previous completed curve visible until the replacement is fully rendered; swap atomically, with the live cursor independent.
- Reuse the forecast worker and scale its batch size with playback speed. Maintain a lookahead buffer; never wait for it in live playback.

- Live custom simulations now advance an independent snapshot with the model 0.1 game-second tick and accumulate elapsed-time debt rather than substituting forecast frames. Committed intervals replace speculative chart samples. Forecast extension is bounded by current time plus the configured window; the worker refill is independent of animation frames.

## Initial automation
Initial automation settings are independent of game automation. Before each corresponding game unlock, the initial switch supplies the operation; after unlock, only the game switch controls it. Challenge automation is a research-only strategy with no corresponding game unlock. Game unlocks use existing node and milestone rules.
