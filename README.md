# blood-convex-quickstart-demo

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> Unofficial, experimental community quickstart, docs, and live demo for connecting the [Blood](https://blood-lang.org) programming language ([`anomalyco/blood`](https://github.com/anomalyco/blood)) to [Convex](https://www.convex.dev). Not affiliated with or endorsed by Convex or Blood. Blood is pre-alpha with unaudited TLS/crypto—do not use in production.

![Blood + Convex Quickstart, Docs & Live Demo](app/public/og.png)

**Live Demo & Docs:** [https://quirky-jaguar-837.convex.site](https://quirky-jaguar-837.convex.site)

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

- Live site: [https://quirky-jaguar-837.convex.site](https://quirky-jaguar-837.convex.site)
- Blood language: [blood-lang.org](https://blood-lang.org) · [`anomalyco/blood`](https://github.com/anomalyco/blood)
- Convex docs: [docs.convex.dev](https://docs.convex.dev)
