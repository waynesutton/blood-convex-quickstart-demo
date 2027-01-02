# bloodbath

[![written in Blood](app/public/badges/written-in-blood.svg)](https://github.com/build-on-blood)

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> Unofficial, experimental community quickstart, docs, and live demo for connecting the [Blood](https://blood-lang.org) programming language ([`anomalyco/blood`](https://github.com/anomalyco/blood)) to [Convex](https://www.convex.dev). Not affiliated with or endorsed by Convex or Blood. Blood is pre-alpha. AWS-LC, used by `tls.awslc`, is audited; Blood's wrapper around it has not been audited separately, and the pure-Blood TLS implementation is unaudited. Do not use in production.

![bloodbath: Blood apps, tools and resources](app/public/og.png)

**Site:** [https://bloodbath.sh](https://bloodbath.sh)

bloodbath is a community index of apps, tools and resources built with Anomaly's Blood language. The homepage (`/`) is the filterable Blood demos and resources table. The unofficial **Convex Quickstart** (guide, live tasks demo, benchmarks, quickstart steps, docs, resources, and the Copy prompt button) lives at [`/convex`](https://bloodbath.sh/convex). `/demos` redirects to the homepage and keeps its query string.

## What's in this repo

- **[`QUICKSTART.md`](QUICKSTART.md)** — Step-by-step setup for running Convex with Blood over HTTP and realtime WebSocket FFI.
- **[`DOCS.md`](DOCS.md)** — Architecture notes, type mapping (`v.number()` -> `f64`), benchmark harness details, and Convex HTTP API / FFI reference.
- **[`RESOURCES.md`](RESOURCES.md)** — Official Blood & Convex links, community demos, and troubleshooting notes.
- **[`app/`](app/)** — React + Vite + Convex demo app hosted on Convex Static Hosting:
  - `app/convex/` — Convex schema, hardened `tasks` queries/mutations (`add`, `list`, `stats`, `toggle`, `remove`, `clearBench`), `/api/health` HTTP endpoint, and a 30-minute cleanup cron (`crons.ts`).
  - `app/src/` — Interactive realtime todo + latency benchmark UI, Blood dark theme (default) with gothic ASCII canvas atmosphere + Light mode toggle, and bundled docs viewer.
  - `app/blood-client/` — Pure-Blood native CLI talking to the Convex HTTP API (`query`, `mutation`, and `bench`).
  - `app/convex-ffi/` & `app/blood-realtime/` — Rust C ABI wrapper around the published `convex` crate (`convex-rs`) + zero-`Unsafe` Blood client subscribing to live Convex queries over WebSocket.

## Run locally

```bash
cd app
npm install
npx convex dev
```

In a second terminal:

```bash
cd app
npm run dev
```

For building and running the native Blood HTTP client (`app/blood-client`) and realtime WebSocket FFI client (`app/convex-ffi` + `app/blood-realtime`), see [`QUICKSTART.md`](QUICKSTART.md) and [`DOCS.md`](DOCS.md).

## Links

- bloodbath: [https://bloodbath.sh](https://bloodbath.sh)
- Convex Quickstart: [https://bloodbath.sh/convex](https://bloodbath.sh/convex)
- Agent access: [llms.txt](https://bloodbath.sh/llms.txt), [llms-full.txt](https://bloodbath.sh/llms-full.txt), and [catalog.json](https://bloodbath.sh/catalog.json) (full published catalog as JSON, newest entries first)
- Blood language: [blood-lang.org](https://blood-lang.org) · [`anomalyco/blood`](https://github.com/anomalyco/blood)
- Convex docs: [docs.convex.dev](https://docs.convex.dev)

## Badge attribution

The "written in Blood" badge is from the [Build on Blood brand kit](https://github.com/build-on-blood/brand-kit), copyright (c) 2026 build-on-blood contributors, and is used unchanged under the [MIT License](app/public/badges/LICENSE-build-on-blood.txt).
