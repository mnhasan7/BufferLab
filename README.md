# BufferLab v0.2.0-beta

Explore how machine speeds, downtime and storage affect finished parts per hour.

**[Open BufferLab in your browser](https://mnhasan7.github.io/BufferLab/)**

![BufferLab dashboard showing the machining line, station utilization and throughput trends](preview.png)

To run offline, download and extract the repository, then open `index.html` in a browser. No installation or server is required.

## Get started

1. Choose a scenario and press **Run**. The opening demo is paused after one simulated hour. **Reset** starts empty.
2. Watch the queues. A blocked machine cannot unload. A starved machine is waiting for a part. Tap a running station to simulate a 60-second fault.
3. Edit inputs in **Line setup** or compare changes in **Optimize**. Applying changes resets the run.

## Saving a line

In Line setup, Save line downloads a JSON file with station names, order, graphics, timing, buffers, seed, target and comparison settings. Load line restores those settings after confirmation. Run history and analysis results are excluded.

## How it works

Enter cycles in seconds, variation in percent, MTBF in operating hours, MTTR in minutes and buffer capacity in pieces. Set MTBF to zero to disable failures. Gold parts show up to five queued pieces. The count is exact. Travel adds no simulated time.

Unlimited raw feed and discharge, one part per station, FIFO storage, instantaneous transfer, blocking after processing. Exponential failure clocks advance only during production. Exponential repairs resume interrupted work. Manual faults preserve remaining failure life. Throughput includes startup. Seeded runs use one shared random stream.

Shift trends retain 480 completed minutes. Each minute's output is multiplied by 60 for an hourly rate. Average queued parts is the time-weighted sum across buffers, excluding parts held by machines. After five minutes the chart overlays a trailing five-minute average in black. The dashed line marks the target. The headline rate covers the whole run.

## Sizing buffers
Choose a scenario or edit the station settings. Enter finished parts per hour and a maximum number of storage slots per gap. Select Size buffers, review the results, then apply to reset the line with those capacities. The limit applies to proposed layouts. The current layout is always included for comparison.

Each eight-hour trial starts empty without manual faults. The search uses 12 shifts then screens shortlisted layouts with 30 more. Selection stops at the first shortlisted layout in slot-count order whose lower estimate reaches the target, or falls back to the highest screening mean if none qualifies. The chosen layout and baseline are evaluated on 100 fresh shifts. Apply requires the tested mean minus two standard errors to reach the target. This approximate range addresses sampling variation in the average only. The observed hit count describes individual shifts. Neither metric guarantees future output.

The heuristic tests equal spacing and trims individual gaps in forward and reverse order from a qualifying layout. It assumes increasing storage generally helps. Random variation can break this assumption. A failed search does not prove infeasibility. All slots have equal cost. The illustrative examples use synthetic values and approximate tool stops and jams with exponential operating and repair times.

## Bottleneck analysis
Compare gains screens cycle reductions, extra storage and shorter repairs separately over 30 shifts. Defaults are 10%, 10 slots and 20% respectively. Stations with automatic failures disabled skip repair trials. The leading clear change is compared with baseline on 100 additional shifts. Both use matching seeds, though a shared random stream means event sequences may diverge. Each trial starts empty and excludes manual faults.

A clear gain exceeds twice the standard error of paired differences. Screening many options can produce false positives. Apply requires a clear gain in the separate check. Small differences between options may reverse with another seed. Buffer trials ignore the sizing limit and costs are excluded.


## Checking results

Run `node test.js` for the numerical tests. Run `node viewport-test.js` and open the generated mobile-test.html for seven browser layout checks. On narrow screens the line runs top to bottom. On desktop, longer lines can scroll horizontally.

For fixed cycles without downtime, the first part takes the sum of all cycles. Each following part takes the longest cycle. Tests use integer milliseconds for six lines over one and eight hours. The 14.4-second two-station case produces 249 parts in one hour. Events within one nanosecond of completion count as complete.

The reliability checks keep a feeder continuously busy with a faster downstream station. Expected long-run parts/h equals 3600 divided by cycle seconds, multiplied by MTBF / (MTBF + MTTR) in common units. Each estimate pools 40 runs of 80 hours. This formula applies to the test setup. Blocking and starvation complicate general lines.

| Cycle (s) | MTBF (min) | MTTR (min) | Expected parts/h | Simulated parts/h |
|---|---|---|---|---|
| 30 | 120 | 5 | 115.20 | 115.00 |
| 6 | 10 | 1 | 545.45 | 545.20 |
| 20 | 30 | 3 | 163.64 | 163.60 |

These are synthetic benchmarks. Validate assumptions and compare with actual shift records before using a proposed layout for purchasing decisions. Very short cycles can make long jumps slow.
In Line setup, type a station name or use the arrows to reorder machines. Names, graphics and timing settings follow the machine. Buffer capacities stay with the gaps. Renaming preserves elapsed time. Moving a station resets the run. Reloading the page or selecting a new scenario discards edits.
