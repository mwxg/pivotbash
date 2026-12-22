# Worksheet selection benchmark

Build with `npm run build`, then run `npm start`. Open a fresh, empty /sandbox
(50 rows by 26 columns) at 1280 × 800, 100% zoom. With A1 focused in
the page, run worksheet-benchmark.mjs as a DevTools snippet. Reload
between comparisons. Keep browser, machine and display settings fixed.

Leave the worksheet empty so Ctrl+A selects the entire sheet on the first
press. With data in A1, it can select just the current region instead.
Each trial starts at A1, selects all for contractions, then sends 20
Shift+Arrow events, one per animation frame. The script checks final
selection counts and reports the median of three trials after a warmup.
Elapsed time includes frame scheduling and excludes the final paint.
It measures synthetic input throughput, not physical key latency.

## Recorded production runs

Production, headless Chrome 159.0.8154.108, device scale 1, Node 24.18.
The anonymous route used local placeholder Supabase settings.

| Median ms | Baseline 61c7e5f | Stage 1 c9b1489 | Stage 2 1d808f1 |
| --- | ---: | ---: | ---: |
| Expand right | 380 | 357 | 317 |
| Expand down | 215 | 209 | 207 |
| Contract left | 308 | 239 | 174 |
| Contract up | 197 | 167 | 169 |

The second Stage 2 run took 44% less time than the baseline for leftward
contraction. The first took 171 ms. Upward contraction changed little
between Stages 1 and 2. Selecting all originally created 148 border spans.

## Final verification

Stage 4 production browser timings are pending. Run the snippet in a
visible browser and save the JSON line from the console. The final Ctrl+A
check expects 1,300 pressed buttons, one outline and two fills around A1.
The earlier commits use the snippet from their own revision. For a direct
timing comparison, repeat the baseline in the same visible browser, since
frame scheduling can differ from the historical headless runs.

The Node geometry regression test uses the same 20 steps per direction
with a simulated table. Sharing corner and origin measurements reduced
rectangle reads from 119 to 79 for either expansion and from 180 to 120
for either contraction compared with Stage 3. These counts measure work
per positioning pass and cannot predict elapsed browser time.

Check that copied and cut ranges keep their dashed outline while scrolling,
and Escape clears it. While editing `=SUM(A1:C5)+SUM(B3:D7)`, verify both
outlines remain visible and the active reference owns the overlap. Repeat
after resizing a column with a long draft and changing browser zoom.

For interactive review, record a Chrome Performance trace while holding
arrows with and without Shift, contracting from Ctrl+A, dragging through
and beyond the viewport, and extending a formula reference. Compare
scripting, layout, painting and missed frames. Separately use React
Profiler in development to compare WorksheetRow renders and commit times.
