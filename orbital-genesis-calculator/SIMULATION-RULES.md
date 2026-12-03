# Simulation and future charts
- Present simulation has priority over forecasts; predictions must never pause playback or reset the playback clock.
- Forecasts are independent snapshots: cancel superseded work and discard stale results.
- On a state change replace only the current instant, preserve earlier history (at most 60 minutes), discard the old future and rebuild incrementally.
- Forecast computation uses worker batches or bounded frame slices; chart sampling and painting use cancellable frame jobs.
- Apply to every simulation view, including stopped playback, manual actions, automation changes and horizon extensions.
- Starless Night reward counts owned star-chart nodes, including Polaris (0–37), not completed constellations or orbital types.
