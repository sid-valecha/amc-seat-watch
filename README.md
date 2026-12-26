# AMC Seat Watch

Check the next seven days at AMC Metreon 16 for Dune Part Three in IMAX 70mm using AMC's catalog API.

Use Node.js 24 or newer. Copy `.env.example` to `.env` if missing and fill in `AMC_VENDOR_KEY`. Run from the project directory.

- `node watch.mjs` checks once and prints current matches and new openings in Pacific time.
- `node --test` runs offline tests.

The local .open.json file tracks previous matches. A showtime marked as not sold out does not guarantee an available seat. Seat maps, bookings and scheduling are outside this script.
