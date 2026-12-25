# TRANSITX API contract — demo journey

This is the agreed contract between the TRANSITX frontend and the API teammate. The included `server.js` implements it so the frontend can be demoed end-to-end while the real API is being built.

## Endpoint

```http
GET /journeys/demo-journey
```

Local demo base URL: `http://localhost:3000`

### Optional query parameters

| Parameter | Values | Purpose |
| --- | --- | --- |
| `from`, `to` | `howrah`, `sealdah`, `esplanade`, `park-street`, `saltlake`, `airport` | Request a prepared corridor by pair. Any two different places work (all 30 ordered pairs are prepared). If omitted, defaults to `howrah` → `park-street` (corridor `howrah-park-street`). |
| `corridor` | Any canonical corridor id `<from>-<to>`, e.g. `howrah-park-street`, `park-street-sealdah`, `saltlake-airport` | Request a prepared corridor by id instead of a pair. The legacy alias `howrah-park` resolves to `howrah-park-street`. |
| `fail` | `1` | Development/demo hook: returns HTTP 503 so the error state can be previewed. |

### Locations

| Place id | Display name | Area |
| --- | --- | --- |
| `howrah` | Howrah Junction | Howrah West Bank |
| `sealdah` | Sealdah Station | Central Kolkata |
| `esplanade` | Esplanade | Central Kolkata |
| `park-street` | Park Street | Central Kolkata |
| `saltlake` | Salt Lake Sector V | Bidhannagar |
| `airport` | Airport | Dum Dum |

### Prepared journeys (30 directed corridors)

Every ordered pair of the six locations resolves to a demo journey with its own route summary, legs, alternatives, comparison, alerts and map. Canonical corridor ids are `${from}-${to}`.

| `from` | `to` | `corridorId` |
| --- | --- | --- |
| `howrah` | `sealdah` | `howrah-sealdah` |
| `howrah` | `esplanade` | `howrah-esplanade` |
| `howrah` | `park-street` | `howrah-park-street` |
| `howrah` | `saltlake` | `howrah-saltlake` |
| `howrah` | `airport` | `howrah-airport` |
| `sealdah` | `howrah` | `sealdah-howrah` |
| `sealdah` | `esplanade` | `sealdah-esplanade` |
| `sealdah` | `park-street` | `sealdah-park-street` |
| `sealdah` | `saltlake` | `sealdah-saltlake` |
| `sealdah` | `airport` | `sealdah-airport` |
| `esplanade` | `howrah` | `esplanade-howrah` |
| `esplanade` | `sealdah` | `esplanade-sealdah` |
| `esplanade` | `park-street` | `esplanade-park-street` |
| `esplanade` | `saltlake` | `esplanade-saltlake` |
| `esplanade` | `airport` | `esplanade-airport` |
| `park-street` | `howrah` | `park-street-howrah` |
| `park-street` | `sealdah` | `park-street-sealdah` |
| `park-street` | `esplanade` | `park-street-esplanade` |
| `park-street` | `saltlake` | `park-street-saltlake` |
| `park-street` | `airport` | `park-street-airport` |
| `saltlake` | `howrah` | `saltlake-howrah` |
| `saltlake` | `sealdah` | `saltlake-sealdah` |
| `saltlake` | `esplanade` | `saltlake-esplanade` |
| `saltlake` | `park-street` | `saltlake-park-street` |
| `saltlake` | `airport` | `saltlake-airport` |
| `airport` | `howrah` | `airport-howrah` |
| `airport` | `sealdah` | `airport-sealdah` |
| `airport` | `esplanade` | `airport-esplanade` |
| `airport` | `park-street` | `airport-park-street` |
| `airport` | `saltlake` | `airport-saltlake` |

Each unordered pair shares a route blueprint: the reverse corridor reverses the leg order, swaps the from/to names and details, mirrors the alternatives, and swaps the map start/end markers. Totals always equal the sum of the leg durations and costs.

## Success response — `200 OK`

All field names below are exact.

```json
{
  "sampleData": true,
  "generatedAt": "2026-12-23T23:00:00.000Z",
  "corridorId": "howrah-park-street",
  "journey": {
    "from": { "id": "howrah", "name": "Howrah Junction", "area": "Howrah West Bank" },
    "to": { "id": "park-street", "name": "Park Street", "area": "Central Kolkata" },
    "totalMinutes": 22,
    "estimatedCostInr": 25,
    "rating": 4.7,
    "mode": "Metro",
    "routeName": "Green + Blue Line",
    "category": "Rail / Dedicated",
    "tags": ["Fastest", "Avoids waterlogging"],
    "description": "Walk ₹0 + Green Line ₹15 + Blue Line ₹10 · Underground Metro track + clean station walkways (4.7/5)",
    "footnote": "Trains every 4–6 min · clean station walkways · best choice on monsoon days",
    "stopsText": "Howrah Junction → Howrah Metro Station → Esplanade (change) → Park Street Metro → Park Street",
    "legs": [
      {
        "id": "howrah-park-street-leg-1",
        "mode": "walk",
        "modeLabel": "Walk",
        "line": "",
        "from": "Howrah Junction",
        "to": "Howrah Metro Station",
        "fromDetail": "Station forecourt",
        "toDetail": "Green Line entrance",
        "durationMinutes": 4,
        "costInr": 0,
        "instruction": "Follow the covered walkway from the railway station forecourt to the Green Line entrance.",
        "transferAfter": ""
      },
      {
        "id": "howrah-park-street-leg-2",
        "mode": "metro",
        "modeLabel": "Metro · Green Line",
        "line": "Green Line",
        "from": "Howrah Metro Station",
        "to": "Esplanade",
        "fromDetail": "Sector V-bound platform",
        "toDetail": "Paid concourse",
        "durationMinutes": 8,
        "costInr": 15,
        "instruction": "Board toward Sector V. The line crosses under the Hooghly River.",
        "transferAfter": "Change at Esplanade — follow signs for Blue Line."
      }
    ]
  },
  "alternatives": [
    {
      "id": "howrah-park-street-option-1",
      "name": "Metro (Green + Blue Line)",
      "minutes": 22,
      "costInr": 25,
      "rating": 4.7,
      "tone": "amber",
      "tags": ["Fastest", "Avoids waterlogging"],
      "featured": true,
      "legs": [
        { "mode": "walk", "label": "Walk", "durationMinutes": 4, "costInr": 0 },
        { "mode": "metro", "label": "Metro · Green Line", "durationMinutes": 8, "costInr": 15 }
      ],
      "walkCost": "Walk ₹0 + Green Line ₹15 + Blue Line ₹10",
      "note": "Underground river crossing & Esplanade interchange bypass surface waterlogging",
      "noteType": "positive"
    }
  ],
  "comparison": [
    {
      "id": "combined",
      "name": "Combined",
      "costInr": 25,
      "minutes": 22,
      "rating": 4.7,
      "icon": "layers",
      "subtitle": "Metro (Green + Blue Line)",
      "insight": "Dedicated track, clean stations and a direct river crossing — best balance of time and cost."
    }
  ],
  "alerts": [
    {
      "id": "howrah-park-street-alert-1",
      "type": "waterlogging",
      "title": "Sample waterlogging alert",
      "location": "Near Esplanade Crossing",
      "message": "Slow road traffic and shallow surface water near Esplanade approach. Metro routes bypass this delay.",
      "severity": "medium",
      "severityLabel": "Medium",
      "sample": true,
      "impact": "Your metro route bypasses this delay"
    }
  ],
  "weather": {
    "city": "Kolkata",
    "condition": "Light Monsoon Showers",
    "temperatureC": 29,
    "feelsLikeC": 33,
    "humidityPercent": 84,
    "note": "Passing showers expected along central corridor",
    "sample": true
  },
  "map": {
    "routeTitle": "Route map · Metro (Green + Blue Line)",
    "path": "M 250 208 C 290 213 312 222 342 231 S 360 235 368 237 C 368 270 374 304 384 338",
    "markers": [
      { "x": 250, "y": 208, "type": "start", "label": "Howrah Junction", "labelDy": -16 },
      { "x": 368, "y": 237, "type": "via", "label": "Esplanade · change", "labelDy": 26 },
      { "x": 384, "y": 338, "type": "end", "label": "Park Street", "labelDy": 27 }
    ]
  }
}
```

### Field reference

| Object | Fields |
| --- | --- |
| Root | `sampleData`, `generatedAt`, `corridorId`, `journey`, `alternatives`, `comparison`, `alerts`, `weather`, `map` |
| `journey` | `from`, `to`, `totalMinutes`, `estimatedCostInr`, `rating`, `mode`, `routeName`, `category`, `tags`, `description`, `footnote`, `stopsText`, `legs` |
| `journey.from` / `journey.to` | `id`, `name`, `area` |
| `journey.legs[]` | `id`, `mode`, `modeLabel`, `line`, `from`, `to`, `fromDetail`, `toDetail`, `durationMinutes`, `costInr`, `instruction`, `transferAfter` |
| `alternatives[]` | `id`, `name`, `minutes`, `costInr`, `rating`, `tone`, `tags`, `featured`, `legs`, `walkCost`, `note`, `noteType` |
| `alternatives[].legs[]` | `mode`, `label`, `durationMinutes`, `costInr` |
| `comparison[]` | `id`, `name`, `costInr`, `minutes`, `rating`, `icon`, `subtitle`, `insight` |
| `alerts[]` | `id`, `type`, `title`, `location`, `message`, `severity`, `severityLabel`, `sample`, `impact` |
| `weather` | `city`, `condition`, `temperatureC`, `feelsLikeC`, `humidityPercent`, `note`, `sample` |
| `map` | `routeTitle`, `path`, `markers` |
| `map.markers[]` | `x`, `y`, `type` (`start`, `via`, `end`), `label`, optional `labelDx`, `labelDy` |

Notes:

- `mode` values used by the UI: `walk`, `metro`, `train`, `bus`, `auto`, `ferry`, `car`, `bike`.
- `noteType` is `positive` or `warning`.
- `severity` is one of `high`, `medium`, `low`; `severityLabel` is display text. Severity is optional in the UI.
- `map` coordinates are in a `720 × 430` SVG viewBox. The map is a schematic illustration, not a geographic navigation component.
- Durations are integer minutes; costs are integer rupees.

## Error responses

All errors use the same shape:

```json
{
  "error": {
    "code": "JOURNEY_NOT_FOUND",
    "message": "Unknown location. Choose a start and destination from Howrah, Sealdah, Esplanade, Park Street, Salt Lake Sector V, or Airport."
  }
}
```

| HTTP status | `error.code` | When | Example message |
| --- | --- | --- | --- |
| `400` | `INVALID_REQUEST` | Only one of `from` / `to` was supplied. | `Choose both a starting point and a destination.` |
| `400` | `SAME_PLACE` | `from` and `to` are the same location. | `Your start and destination are the same. Pick two different places to plan a journey.` |
| `404` | `JOURNEY_NOT_FOUND` | An unknown place id was supplied. | `Unknown location. Choose a start and destination from Howrah, Sealdah, Esplanade, Park Street, Salt Lake Sector V, or Airport.` |
| `404` | `JOURNEY_NOT_FOUND` | A `corridor` id (or alias) is not one of the 30 prepared journeys. | `That demo corridor was not found. Choose one of the 30 prepared journeys across the six locations.` |
| `405` | `METHOD_NOT_ALLOWED` | The endpoint was called with a method other than `GET`. | `Use GET /journeys/demo-journey.` |
| `503` | `JOURNEY_UNAVAILABLE` | `fail=1` was supplied to preview the error state. | `The demo journey service is temporarily unavailable. Please try again.` |

Because all 30 pairs of the six places are prepared, a pair of two valid, different place ids never returns `404`. The frontend mirrors these messages when it falls back to the offline `demo-data.js` data.

## How the frontend reaches the API during the demo

1. Run `npm start` (or `node server.js`) in the project root. The server listens on `http://localhost:3000` and serves both the static app and `/journeys/demo-journey`.
2. Open `http://localhost:3000/`. The frontend calls the same-origin endpoint:

   ```js
   const API_ENDPOINT = `${API_ORIGIN}/journeys/demo-journey`;
   // http://localhost:3000 → /journeys/demo-journey
   ```

3. If `index.html` is opened directly from disk (`file://`), the frontend calls `http://localhost:3000/journeys/demo-journey`. The server sends `Access-Control-Allow-Origin: *` so this works while the local server is running.
4. If the local API cannot be reached, the frontend falls back to `demo-data.js`, whose data has the exact same response shape. This keeps the hackathon demo reliable even without the API server. When the real API is ready, keep the response fields identical and point `API_ENDPOINT` at it (or keep the same `/journeys/demo-journey` path behind the demo proxy).

The server delays API responses by about 450 ms so the loading state is visible. The frontend also keeps the loading state visible for at least 700 ms.

## How sample alerts are labelled

The contract for sample information is:

- The root response sets `"sampleData": true` when the whole response is illustrative.
- Every sample alert must set `"sample": true` and should use a `title` beginning with `"Sample "`, for example `"Sample waterlogging alert"`.
- Each prepared corridor returns two sample alerts (`waterlogging` at medium severity and `potholes` at low severity), both with `sample: true`, so the section label reads `2 sample alerts`. Alert ids follow `<corridorId>-alert-1`, `<corridorId>-alert-2`.
- The frontend:
  - renders a `Sample data` pill on each alert with `sample: true`;
  - also forces a `Sample ` title prefix if `sample: true` but the title lacks one;
  - counts sample alerts in the section label (`2 sample alerts`);
  - renders a severity pill only when severity is provided;
  - renders no sample pill on an alert with `sample: false`.
- Sample weather sets `"sample": true` and gets its own `Sample data` pill.

When the real API returns real (non-sample) alerts, set `sample: false`, remove `Sample ` from the title, and set `sampleData: false` at the root. No frontend changes are needed.

## Commuter road reports (frontend-only)

The red **Report a problem** button beside the Disruption alerts heading opens a dialog where a commuter can post a road problem (type, location, severity, optional details). Reports are a frontend demo feature and are not posted to `GET /journeys/demo-journey`:

- They are stored in `localStorage` (`transitx-pathpilot-reports-v1`) keyed by corridor id and appended after the API's alerts on screen, so they always appear below the sample alerts for that route.
- A report has the same alert field shape as a server alert, with `sample: false`, `userReport: true`, and a `createdAt` ISO timestamp. It renders with a `Your report` pill instead of `Sample data`, plus a `Reported by you · …` impact line and a **Remove report** action.
- The alerts count pill accounts for both sources, e.g. `3 alerts · 2 sample, 1 reported` or `1 reported alert`.
- If the real backend adds report submission later, use a separate endpoint (for example `POST /journeys/reports`) and return the created alert in the same field shape with `sample: false`; the frontend already knows how to render non-sample alerts.

## UI states covered

| State | Trigger | What the user sees |
| --- | --- | --- |
| Loading | Initial load, `Show my route`, quick corridor, retry | Spinner + “Loading your journey…” card, disabled planner controls, `aria-busy="true"`. |
| Success | `200` response | Summary, ordered leg chips, alerts, mode comparison, map, journey details, alternatives, weather. |
| Error | Unknown place or corridor (via URL), network/API error, `fail=1`, same start/destination | Error card explaining the journey could not be loaded, with `Try again` and `Load demo journey`. Focus moves to `Try again`. |
