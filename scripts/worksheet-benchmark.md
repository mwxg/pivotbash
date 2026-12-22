# Worksheet selection benchmark

Build with `npm run build`, then run `npm start`. Open a fresh /sandbox
(50 rows by 26 columns) at 1280 × 800, 100% zoom. With A1 focused in
the page, run worksheet-benchmark.mjs as a DevTools snippet. Reload
between comparisons. Keep browser, machine and display settings fixed.

Each trial starts at A1, selects all for contractions, then sends 20
Shift+Arrow events, one per animation frame. The script checks final
selection counts and reports the median of three trials after a warmup.
Elapsed time includes frame scheduling and excludes the final paint.
It measures synthetic input throughput, not physical key latency.

## Baseline at 61c7e5f

Production, headless Chrome 159.0.8154.108, device scale 1, Node 24.18.
The anonymous route used local placeholder Supabase settings.

| Operation | Median ms |
| --- | ---: |
| Expand right | 380 |
| Expand down | 215 |
| Contract left | 308 |
| Contract up | 197 |

Selecting all created 148 selection border spans.

For interactive review, record a Chrome Performance trace while holding
arrows with and without Shift, contracting from Ctrl+A, dragging through
and beyond the viewport, and extending a formula reference. Compare
scripting, layout, painting and missed frames. Separately use React
Profiler in development to compare WorksheetRow renders and commit times.
