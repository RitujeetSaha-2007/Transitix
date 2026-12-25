# TRANSITX · pathpilot

A mobile-friendly journey planner demo for Kolkata. Pick any two of six locations (`howrah`, `sealdah`, `esplanade`, `park-street`, `saltlake`, `airport`), or a prepared quick corridor, and see the route summary, each travel leg in order, estimated time and cost, a disruption alert section, mode comparison, route map, and stop-by-stop journey details. All 30 directed journeys between the six locations are prepared.

The UI uses a minimalist card layout with a Claude-amber palette: warm cream background, clay/amber accents (`#D97757`), dark warm header, and cream warning cards.

## Run the app

Requires Node.js 18 or newer (tested on Node 24).

```powershell
npm start
```

Then open:

```text
http://localhost:3000
```

`npm start` runs the included zero-dependency Node server. It serves the static frontend and the demo API at `GET /journeys/demo-journey`.

You can also open `index.html` directly in a browser. If the local API is running, the page calls it on `http://localhost:3000`; otherwise it falls back to `demo-data.js` with the same response shape.

## Demo flow

1. The app opens on the **Howrah Junction → Park Street** demo journey (`howrah-park-street`) and briefly shows **“Loading your journey…”** while the API responds.
2. On success, the route results show:
   - total estimated journey time (22 min) and estimated cost (₹25);
   - start and destination names;
   - each leg in order with a mode icon, label, duration, and cost;
   - stop names and transfer point in the Journey details tab and under the map;
   - a schematic route map;
   - sample disruption alerts (waterlogging and potholes) with `Sample data` badges and severity.
3. Use the planner to:
   - press **Show my route** to load the selected pair — any two different locations work;
   - pick one of the six **Quick corridors** — `Howrah → Park Street`, `Park Street → Sealdah`, `Sealdah → Salt Lake Sec V`, `Salt Lake → Airport`, `Airport → Esplanade`, `Esplanade → Howrah`;
   - press the swap button to reverse the selected locations (the reverse journey is prepared for every pair);
   - choose the same place as start and destination to see the helpful error state;
   - use **Journey details** to see the ordered step-by-step timeline and transfer notes;
   - tap a mode card under **Mode cost & road rating comparison** to see its insight.
4. Use the **Preview error state** link in the footer to force the API error flow. **Try again** retries and succeeds; **Load demo journey** resets to Howrah → Park Street.
5. Press the red **Report a problem** button beside **Disruption alerts** to report a road issue (see below).

## Reporting a road problem

The red **Report a problem** button sits beside the **Disruption alerts** heading on every loaded journey.

1. Press **Report a problem** to open the **Report a road problem** dialog.
2. Choose a problem type — `Waterlogging`, `Potholes`, `Traffic jam`, `Roadwork / diversion`, or `Other` — then add a **Location or landmark** (required, e.g. “Near Esplanade crossing”), a severity (`Low`, `Medium`, `High`), and optional **Details**.
3. Press **Post report**. The dialog closes and a red-tinted **Your report** card appears below the sample alerts in the Disruption alerts grid, showing the type, location, details (or a sensible default message), severity pill, a `Reported by you · just now` timestamp, and a **Remove report** button. Focus moves to the new card and screen readers hear a confirmation.
4. The alerts count pill updates, for example `3 alerts · 2 sample, 1 reported`.

Details:

- Reports are stored in the browser's `localStorage` under `transitx-pathpilot-reports-v1`, keyed by corridor id, so they survive reloads and stay scoped to the route they were reported on. Up to 20 reports are kept per corridor.
- **Remove report** deletes that report from the list and from storage.
- All report text is HTML-escaped before rendering.
- Reporting is demo-only: nothing is sent to the server, and the form shows an inline error if the location is missing. If storage is unavailable (private mode), the report is kept in memory for the current session.

## States

| State | Behaviour |
| --- | --- |
| Loading | Spinner + `Loading your journey…`, skeleton lines, planner disabled, `aria-busy="true"`. On narrow screens the loading card scrolls into view. |
| Success | Populated route summary, alerts, comparison, map, details, alternatives, and weather. |
| Error | Explains that the journey could not be loaded and why; shows **Try again** and **Load demo journey**. Focus moves to **Try again** for keyboard/screen-reader users. |

Error cases to demo:

- Same start and destination, e.g. Sealdah → Sealdah (API 400 `SAME_PLACE`).
- Preview error link in the footer, or open `http://localhost:3000/?fail=1` (API 503).
- Unknown place or corridor via URL, e.g. `?from=howrah&to=atlantis` or `?corridor=nope` (API 404).
- Only one of `from` / `to` supplied directly to the API (400 `INVALID_REQUEST`).

All 30 ordered pairs of the six locations resolve to a prepared demo journey, so a pair of two valid, different places never hits the error state.

## API

- Endpoint: `GET /journeys/demo-journey`
- Optional demo parameters: `from`, `to`, `corridor`, `fail=1`
- Locations: `howrah`, `sealdah`, `esplanade`, `park-street`, `saltlake`, `airport` — 30 ordered corridors with canonical ids `${from}-${to}` (e.g. `howrah-park-street`). The legacy alias `howrah-park` resolves to `howrah-park-street`.
- Full contract, exact field names, the full pair table, error shapes, and sample-alert labelling rules: [API.md](API.md)
- Commuter road reports added from the red **Report a problem** button are frontend-only demo data (browser `localStorage`), not part of the API contract.
- Implementation: `server.js` + `demo-data.js`
- Frontend call: `script.js` → `requestJourney()`; static fallback shape is built by `buildFallbackResponse()`.

When the real API is ready, keep the response field names identical and change `API_ENDPOINT` in `script.js`. Sample alerts should keep `sample: true` and a `Sample ` title prefix; real alerts should set `sample: false` and omit the prefix.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Semantic page structure: banner, planner, results, map SVG, alerts, report dialog, tabs, footer. |
| `style.css` | Claude-amber design tokens, responsive layout, cards, states, alert and report-dialog styling, map and timeline styling. |
| `script.js` | API fetch with fallback, three UI states, rendering, tabs, quick corridors, comparison interaction, commuter report dialog and local report store. |
| `demo-data.js` | Shared demo response data for the server and the offline fallback. |
| `server.js` | Static server + `GET /journeys/demo-journey` demo API. |
| `API.md` | Agreed API contract and frontend integration notes. |

## Accessibility and mobile notes

- Responsive breakpoints: two-column dashboard above 1000 px, single-column ordered flow below; checked at 390 px with no horizontal overflow.
- The mobile order is: planner → route summary → alerts → map/details → comparison → alternatives → weather.
- Semantic labels, `aria-live` status announcements, tab roles with arrow-key navigation, visible focus styles, and a skip link are included.
- The map is a labelled schematic SVG (no external tile requests) so the demo works offline. It is not a navigation-grade map; it can be swapped for the team’s map component later while keeping the same `map` response object.
- Motion is reduced automatically when `prefers-reduced-motion` is set.

## Design notes

- Accent: Claude amber / clay (`#D97757`, `#C15F3C`) on warm cream (`#F5F1EA`) and white cards.
- Header: dark warm gradient banner with product name, `pathpilot` pill, tagline, and prototype pills.
- Travel modes are colour-coded with both icons and text labels, so meaning does not depend on colour alone.
- Alert cards keep the warning amber family and carry explicit type, location, sample, severity, message, and impact fields.
