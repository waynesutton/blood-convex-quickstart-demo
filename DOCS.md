# Blood + Convex Documentation

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> This is an **unofficial, experimental community guide and demo**. It is **not** an official Convex or Blood integration.
> Blood (`anomalyco/blood`) is early pre-alpha with no backward compatibility before 1.0. AWS-LC, used by `tls.awslc`, is audited; Blood's wrapper around it has not been audited separately, and the pure-Blood TLS implementation is unaudited. **Do not use this in production.**

## Overview

[Blood](https://github.com/anomalyco/blood) is a pre-alpha systems programming language from [anomalyco](https://github.com/anomalyco) with compile-time ownership checks (no GC, no lifetime parameters), capability-based services (`needs { ... }` / `provide { ... }`), built-in JSON derives (`@derive(std.Json)`), a first-party HTTP/TLS library (`pkg/http`), and native + WebAssembly compilation targets.

Because Convex does not currently ship a first-party Blood SDK, there are **three practical ways** to combine Blood and Convex today:

1. **Native Blood Client → Convex HTTP API & HTTP Actions (covered by the demo app):**
   A native Blood CLI, service, or desktop app calls Convex's official HTTP endpoints (`POST /api/query`, `POST /api/mutation`, `POST /api/action`, or `POST /api/run/{functionIdentifier}`) and/or custom Convex [HTTP Actions](https://docs.convex.dev/functions/http-actions.md) using Blood's `pkg/http` client and `std.Json`.
2. **Blood C FFI → Published `convex-rs` Crate (Realtime WebSocket Subscriptions, prototyped in `app/convex-ffi/` + `app/blood-realtime/`):**
   A thin Rust C ABI wrapper around the published `convex = "0.11.1"` crate linked into Blood via `extern service`, giving Blood live WebSocket `.subscribe()` alongside queries, mutations, and actions.
3. **Blood WebAssembly inside Convex Functions:**
   Compile pure Blood compute kernels to WebAssembly (`blood build --target wasm32-unknown`, requiring `wasm-ld`) and invoke the `.wasm` module inside Convex queries, mutations, or actions. This pattern is demonstrated in the [New Languages on Convex benchmark](https://tremendous-rook-16.convex.site/), where Blood compiled to WebAssembly with zero imports and zero unsafe code.

## Convex HTTP API Integration

Convex exposes all public queries, mutations, and actions over HTTP at `https://<deployment>.convex.cloud`:

| Endpoint | Purpose | Request Body |
| --- | --- | --- |
| `POST /api/query` | Call a Convex query | `{ "path": "tasks:list", "args": { ... }, "format": "json" }` |
| `POST /api/mutation` | Call a Convex mutation | `{ "path": "tasks:add", "args": { ... }, "format": "json" }` |
| `POST /api/action` | Call a Convex action | `{ "path": "myMod:myAction", "args": { ... }, "format": "json" }` |
| `POST /api/run/{mod}/{fn}` | Call any function by path | `{ "args": { ... }, "format": "json" }` |

Successful responses return:

```json
{
  "status": "success",
  "value": { "...": "..." },
  "logLines": []
}
```

Error responses return:

```json
{
  "status": "error",
  "errorMessage": "...",
  "errorData": {},
  "logLines": []
}
```

Custom HTTP routes defined with `httpRouter()` in `convex/http.ts` are served at `https://<deployment>.convex.site/<route>` (for example, `GET /health`).

## Blood `pkg/http` and Capabilities

Blood enforces explicit host capabilities in `package.blood`. Adding `http` requires:

- Direct caps: `[.Clock, .Fs, .Net, .Process, .Random, .Scheduler]`
- Transitive grants:
  - `Grant { via: ["http", "schedule"], source: .Blood, caps: [.Clock] }`
  - `Grant { via: ["http", "tls"], source: .Blood, caps: [.Fs] }`
  - `Grant { via: ["http", "tls.io"], source: .Blood, caps: [.Fs, .Net] }`
- TLS backend dependency:
  - `Dep { name: "tls.awslc", source: .Blood, caps: [.Fs, .Random], allow_ffi: true }`

Every root `Grant` needs `source`. Since 0.0.27 there is no default TLS backend.

### HTTPS by default vs. local HTTP testing

Blood's `http.Client.Host` bundle (`std.sys.Host`, `std.tasks.PoolTasks`, `http.DnsLookup`, `http.Client.Live`) **fails closed by default**: cleartext `http://` and private/loopback IP addresses are rejected unless explicitly allowed.

- **Against Convex Cloud (`https://<deployment>.convex.cloud`):** Use `provide { tls.awslc.Sys, tls.awslc.Live, http.Client.Host } { ... }`.
- **Against a local HTTP dev/test server (`http://127.0.0.1:...`)**: Explicitly opt in with `ClientFetchConfig`:

```blood
let local_cfg = http.ClientFetchConfig { allow_http: true, allow_private_ips: true }
provide { std.sys.Host, tls.awslc.Sys, tls.awslc.Live, http.DnsLookup, http.ClientFetch(local_cfg) } {
    // local HTTP calls allowed inside this scope only
}
```

## JSON Serialization in Blood

Use `@derive(std.Json)` on request and response structs (and add `Copy` on value-only structs to satisfy `blood lint`):

```blood
@derive(std.Json, Copy)
pub struct TaskStats {
    pub total: f64,
    pub open: f64,
    pub completed: f64,
}
```

Note from Convex's [HTTP API docs](https://docs.convex.dev/http-api.md): Convex serializes `v.number()` fields as IEEE-754 floats (for example `0.0` or `2.0`), so map Convex numeric response fields to `f64` in Blood `@derive(std.Json)` structs rather than `u64`. Also note that `format: "json"` is simple and ergonomic, but does not distinguish every Convex-specific type (such as `Int64` vs `Float64` or `Bytes`). Stick to strings, booleans, numbers, arrays, and plain objects when using `format: "json"`, or handle custom encoding in a Convex HTTP Action.

## Environment Variables & Authentication

- `CONVEX_URL`: Your Convex deployment URL (`https://<deployment>.convex.cloud`), read via `std.sys.Env.var("CONVEX_URL")`.
- `CONVEX_AUTH_TOKEN`: Optional user JWT / OIDC bearer token, attached with `req.with_bearer(token)?` (`Authorization: Bearer <token>`).
- Admin / deploy key access (for streaming export/import or privileged endpoints) uses `Authorization: Convex <deploy_key>` via `.with_header("Authorization", "Convex $key")?`. Never commit deploy keys to source control.

## Offline Unit Testing

Because Blood functions declare `needs { http.Client }`, you can test Convex request/response parsing with zero sockets using `http.Client.Stub`. This test uses the two-argument `add_task` from the [Quickstart](#quickstart). The full client in `app/blood-client/main.blood` takes a third argument, the auth token, so its test passes `.None` as that argument.

```blood
test "add_task parses Convex mutation envelope" {
    provide { http.Client.Stub(.empty()) } {
        http.ClientStubCtrl.on_post("/api/mutation", 200, r#"{"status":"success","value":{"id":"task_1"}}"#)
        let res = add_task("http://local", "hello convex")?
        assert res.id == "task_1"
    }
}
```

## Performance Testing Methodology & Verified Results

The demo app (`app/blood-client/main.blood`) includes a built-in `bench [iterations]` mode that:

1. Sends one warmup query (`tasks:stats`).
2. Times each individual request in nanoseconds using `std.perf.now_ns()` (Linux `CLOCK_MONOTONIC`).
3. Measures three workloads sequentially:
   - `POST /api/mutation` (`tasks:add`)
   - `POST /api/query` (`tasks:list`, limit 25)
   - `POST /api/query` (`tasks:stats`)
4. Sorts latency samples to report `min`, `p50`, `p95`, `p99`, `max` (in microseconds) and throughput (`req/s`).
5. Records Blood client heap allocations and bytes via `std.perf.heap_allocs()` and `std.perf.heap_bytes()`.
6. Cleans up all `bench-blood` records via `tasks:clearBench`.

### Real Verified Baseline (Local Loopback Harness)

Measured on Linux x86-64 with **Blood 0.0.23** (release binary `2.1 MB`, `blood build`) against the local Node.js Convex HTTP API harness (`127.0.0.1:3219`, `n = 100` iterations per operation):

| Operation | n | Total | Throughput | min | p50 | p95 | p99 | max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `mutation tasks:add` | 100 | 20 ms | 4,780 req/s | 91.6 µs | 158.2 µs | 379.5 µs | 1,012.8 µs | 1,174.7 µs |
| `query tasks:list` | 100 | 13 ms | 7,334 req/s | 92.7 µs | 108.6 µs | 210.6 µs | 538.3 µs | 726.5 µs |
| `query tasks:stats` | 100 | 15 ms | 6,629 req/s | 72.3 µs | 85.9 µs | 226.3 µs | 553.9 µs | 3,422.4 µs |

- **Client heap across 300 HTTP/JSON round-trips:** `7,018` allocations, `3,183,224` bytes (~3.04 MiB cumulative, ~10.6 KB/request).
- **Important note:** Loopback numbers measure Blood's HTTP/JSON client overhead plus local Node.js server latency. Against a remote Convex Cloud deployment (`https://<deployment>.convex.cloud`), end-to-end latency will include TLS handshake, WAN RTT, and Convex backend execution time.

## Realtime Subscriptions via `convex-rs` C FFI (Alpha / Unofficial)

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL:** This bridge wraps the published `convex` (`0.11.1`) Rust crate from crates.io without modifying any Convex repositories.

Pure-Blood `pkg/http` calls are request/response only. To get Convex's native WebSocket sync protocol and live `.subscribe()` updates in Blood today, `app/convex-ffi/` exposes a minimal, handle-based C ABI around `convex::ConvexClient`, and `app/blood-realtime/` binds it via Blood's `extern service ConvexFfi`:

- **Zero `std.Unsafe` in Blood:** Blood passes `[u8]` / `mut [u8]` slices directly as `(ptr, len)` pairs. Rust writes UTF-8 JSON envelopes (`{"status":"success","value":...}`) into Blood-owned buffers and tracks clients/subscriptions behind opaque `u64` handles.
- **Exported C ABI symbols (`convex_*`):** `convex_ffi_version`, `convex_last_error`, `convex_client_new`, `convex_client_set_auth`, `convex_client_query`, `convex_client_mutation`, `convex_client_action`, `convex_client_subscribe`, `convex_sub_next`, `convex_sub_free`, `convex_client_free`.
- **Static linking:** `app/blood-realtime/package.blood` links `vendor/lib/libconvex_ffi.a` (`libs: ["convex_ffi", "dl", "m"]`, `ld_flags: ["-pthread"]`), producing a standalone `7.6 MB` native binary (`blood-convex-realtime`) with no `LD_LIBRARY_PATH` needed.
- **Verified checks:** `cargo test` (2/2 passed), `blood check` (`ok`), `blood lint` (`0 lint findings`), `blood test` (2/2 live FFI tests passed), and `./blood-convex-realtime version` prints `Bridge: convex-ffi 0.1.0 (convex-rs 0.11.1) [alpha/unofficial]`.

## Monitoring & Performance with `npx convex insights`

When benchmarking or stress-testing a Convex cloud deployment from Blood, pair client-side latency numbers with server-side health checks using [`npx convex insights`](https://docs.convex.dev/cli/reference/insights.md):

- **What it reports:** Health insights over the **last 72 hours**, specifically highlighting **OCC (Optimistic Concurrency Control) conflicts** and **resource limit issues** that indicate performance bottlenecks.
- **Common commands:**
  - `npx convex insights` — Summary for your default dev deployment
  - `npx convex insights --details` — Include recent events for each insight
  - `npx convex insights --json` — Machine-readable JSON output for CI or benchmark logs
  - `npx convex insights --prod` — Check the project's default production deployment
  - `npx convex insights --deployment <deployment>` — Target a specific deployment name, reference (`dev`, `prod`, `local`, `staging`), or `project-slug:reference`
- **Availability:** Only available for Convex cloud deployments when logged in as a user.

## Current Limitations & Caveats

- **Alpha & Unofficial:** Neither Convex nor Blood endorses or maintains this integration. Do not use in production.
- **TLS & Cryptography:** AWS-LC, used by `tls.awslc`, is audited. Blood's wrapper around it has not been audited separately, and the pure-Blood TLS implementation is unaudited.
- **Pre-1.0 Breaking Changes:** Blood syntax, `std`, and `pkg/http` APIs change frequently before 1.0 (this guide was verified on `v0.0.30`).
- **No Pure-Blood Realtime Subscriptions Yet:** Pure-Blood `pkg/http` calls to `/api/query` are request/response only. Realtime WebSocket `.subscribe()` is currently prototyped via the unofficial `convex-rs` C FFI bridge (`app/blood-realtime/`).
- **JSON Format Limits:** Convex's HTTP API `format: "json"` does not represent all Convex value types losslessly.

## Docs & Resources

See [Resources](#resources) for the full curated list of Convex and Blood documentation links sourced from `https://docs.convex.dev/llms.txt` and `https://github.com/anomalyco/blood`.
