# Blood + Convex Demo App & Performance Benchmark

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> This is an **unofficial, experimental community guide and demo**. It is **not** an official Convex or Blood integration.
> Blood (`anomalyco/blood`) is early pre-alpha with no backward compatibility before 1.0. AWS-LC, used by `tls.awslc`, is audited; Blood's wrapper around it has not been audited separately, and the pure-Blood TLS implementation is unaudited. **Do not use this in production.**

This directory contains a runnable Blood + Convex demo application with a built-in nanosecond performance benchmark harness.

## Structure

- `convex/schema.ts` — Convex `tasks` table with `by_createdAt` and `by_completed` indexes
- `convex/tasks.ts` — Convex queries (`list`, `stats`) and mutations (`add`, `toggle`, `remove`, `clearBench`)
- `convex/http.ts` — Convex HTTP Action (`GET /health`)
- `blood-client/package.blood` — Blood package manifest with `http` dependency and capability grants
- `blood-client/main.blood` — Native Blood HTTP client, offline `http.Client.Stub` unit tests, CLI demo, and latency/throughput benchmark
- `convex-ffi/` — Rust C ABI wrapper (`staticlib` + `cdylib`) around the published `convex = "0.11.1"` crate for realtime WebSocket subscriptions
- `blood-realtime/` — Blood FFI package (`extern service ConvexFfi`) statically linked with `libconvex_ffi.a`
- `scripts/local-convex-http.mjs` — Local Node.js server implementing the Convex HTTP API (`/api/query`, `/api/mutation`, `/health`) for offline testing

## Build & Verify Blood Client

```sh
export PATH="$HOME/.blood/bin:$PATH"
cd blood-client
blood test
blood check
blood lint
blood build -o blood-convex-demo
```

## Run Against a Real Convex Deployment

```sh
# Terminal 1 (from app/)
npm install
npx convex dev

# Terminal 2 (from app/)
CONVEX_URL="https://<your-deployment>.convex.cloud" ./blood-client/blood-convex-demo demo
CONVEX_URL="https://<your-deployment>.convex.cloud" ./blood-client/blood-convex-demo bench 50
```

If your deployment uses user authentication, also set `CONVEX_AUTH_TOKEN="<jwt>"`.

## Run Locally (No Cloud Deployment Required)

```sh
# Terminal 1 (from app/)
npm run local-api

# Terminal 2 (from app/)
CONVEX_URL="http://127.0.0.1:3210" ./blood-client/blood-convex-demo demo
CONVEX_URL="http://127.0.0.1:3210" ./blood-client/blood-convex-demo bench 100
```

## Verified Output (Blood 0.0.23, Linux x86-64, Local Harness, n=100)

```text
[ALPHA / UNOFFICIAL] Experimental Blood + Convex demo — not official, not for production use.
Blood + Convex Performance Benchmark
Target: http://127.0.0.1:3219 | Iterations per operation: 100
mutation tasks:add   | n=100 | total=20ms | throughput=4780 req/s | min=91.6 us | p50=158.2 us | p95=379.5 us | p99=1012.8 us | max=1174.7 us
query    tasks:list  | n=100 | total=13ms | throughput=7334 req/s | min=92.7 us | p50=108.6 us | p95=210.6 us | p99=538.3 us | max=726.5 us
query    tasks:stats | n=100 | total=15ms | throughput=6629 req/s | min=72.3 us | p50=85.9 us | p95=226.3 us | p99=553.9 us | max=3422.4 us
Client heap during bench: allocs=7018, bytes=3183224
Cleaned up 100 benchmark tasks.
```

## Realtime WebSocket FFI Client (`convex-ffi/` + `blood-realtime/`)

> **ALPHA / UNOFFICIAL — NOT FOR PRODUCTION USE.** Wraps the published `convex` (`0.11.1`) crate from crates.io via C FFI without modifying any Convex repos.

```sh
# 1. Build the Rust C ABI static library
cd convex-ffi
cargo test && cargo build --release
cp target/release/libconvex_ffi.a ../blood-realtime/vendor/lib/libconvex_ffi.a

# 2. Verify and build the Blood FFI client
cd ../blood-realtime
blood test && blood check && blood lint
blood build -o blood-convex-realtime

# 3. Verify FFI round-trip offline
./blood-convex-realtime version

# 4. Subscribe to live Convex query updates over WebSocket
CONVEX_URL="https://<your-deployment>.convex.cloud" ./blood-convex-realtime subscribe tasks:list '{"limit":10}' 5
```

Verified offline FFI output:

```text
[ALPHA / UNOFFICIAL] Blood + Convex Realtime FFI (convex-rs) — not official, not for production use.
Bridge: convex-ffi 0.1.0 (convex-rs 0.11.1) [alpha/unofficial]
```
