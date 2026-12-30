# Convex Quickstart (Blood + Convex)

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> This is an **unofficial, experimental community guide and demo**. It is **not** an official Convex or Blood integration.
> Blood (`anomalyco/blood`) is early pre-alpha with no backward compatibility before 1.0, and Blood's cryptography and TLS implementation (`pkg/tls`, `pkg/http`) are unaudited. **Do not use this in production.**

Learn how to connect a [Blood](https://github.com/anomalyco/blood) application to a [Convex](https://www.convex.dev/) backend using the [Convex HTTP API](https://docs.convex.dev/http-api.md) and Blood's first-party `http` package (`pkg/http`) with `@derive(std.Json)`.

This quickstart was verified with **Blood 0.0.23**, **Clang 19.1.7**, and the **Convex HTTP API** (`/api/query`, `/api/mutation`).

## Prerequisites

- **Node.js 18+** (for the Convex CLI and backend functions)
- **Blood toolchain** (`0.0.23+`) and platform compiler requirements:
  - macOS 15+ on Apple Silicon: Xcode Command Line Tools
  - Linux x86-64 / arm64: glibc 2.27+, Clang 16+ (`lld` / `wasm-ld` if targeting WebAssembly)
- A Convex account (or use the included local HTTP API harness in `app/scripts/local-convex-http.mjs` to test offline first)

## 1. Install Blood

Run the official Blood installer:

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh &&
  sh install.sh
export PATH="$HOME/.blood/bin:$PATH"
blood --version
```

## 2. Create the Convex backend

In a new project folder (or inside `app/`):

```sh
mkdir blood-convex-demo && cd blood-convex-demo
npm init -y
npm install convex
```

Define your schema in `convex/schema.ts`:

```ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_completed", ["isCompleted"]),
});
```

Add query and mutation functions in `convex/tasks.ts`:

```ts
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_createdAt")
      .order("desc")
      .take(args.limit ?? 50);
  },
});

export const add = mutation({
  args: { text: v.string() },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("tasks", {
      text: args.text,
      isCompleted: false,
      createdAt: Date.now(),
    });
    return { id };
  },
});
```

Start your Convex dev deployment:

```sh
npx convex dev
```

Note the deployment URL printed by Convex (for example, `https://<your-deployment>.convex.cloud`).

## 3. Create the Blood client package

Scaffold a Blood package and add the first-party `http` dependency:

```sh
blood new blood-client
cd blood-client
```

Update `package.blood` with the `http` dependency and its required capability grants (as reported by `blood pkg add http`):

```blood
Package {
    name: "blood_client"
    version: "0.1.0"
    entry: "blood_client.main"
    deps: [
        Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    ]
    grants: [
        Grant { via: ["http", "schedule"], caps: [.Clock] }
        Grant { via: ["http", "tls"], caps: [.Fs] }
        Grant { via: ["http", "tls.io"], caps: [.Fs, .Net] }
    ]
}
```

Lock and verify dependencies:

```sh
blood pkg lock
```

## 4. Call Convex from Blood

In `blood-client/main.blood`, derive `std.Json` on your Convex request/response structs and call `POST /api/mutation` and `POST /api/query`:

```blood
namespace blood_client

@derive(std.Json)
struct AddArgs { text: str }

@derive(std.Json)
struct AddMutationReq { path: str, args: AddArgs, format: str }

@derive(std.Json)
pub struct AddResult { pub id: str }

@derive(std.Json)
struct AddResponse { status: str, value: AddResult }

pub fn add_task(base_url: str, text: str) -> AddResult
    needs { http.Client }
    fails { http.ClientError }
{
    let payload = AddMutationReq {
        path: "tasks:add",
        args: AddArgs { text: text.clone() },
        format: "json",
    }
    let req = http.ClientRequest.post("${base_url}/api/mutation").with_json(payload)
    let resp = http.Client.execute(req)?.filter_status_ok()?.json<AddResponse>()?
    resp.value
}
```

See the complete runnable client, offline `http.Client.Stub` unit tests, and nanosecond benchmark harness in [`app/blood-client/main.blood`](https://github.com/waynesutton/blood-convex-quickstart-demo/blob/main/app/blood-client/main.blood).

## 5. Test, build, and run

Run offline unit tests, type-check, lint, and compile a native binary:

```sh
cd blood-client
blood test
blood check
blood lint
blood build -o blood-convex-demo
```

Run against your Convex dev deployment:

```sh
CONVEX_URL="https://<your-deployment>.convex.cloud" ./blood-convex-demo demo
CONVEX_URL="https://<your-deployment>.convex.cloud" ./blood-convex-demo bench 50
```

Or run locally against the included Convex HTTP API test harness:

```sh
# Terminal 1
cd app
npm run local-api

# Terminal 2
CONVEX_URL="http://127.0.0.1:3210" ./blood-client/blood-convex-demo demo
CONVEX_URL="http://127.0.0.1:3210" ./blood-client/blood-convex-demo bench 100
```

## 6. Optional: Realtime WebSocket Subscriptions (`convex-rs` FFI)

> **ALPHA / UNOFFICIAL:** The C FFI wrapper in `app/convex-ffi/` and `app/blood-realtime/` is experimental and not for production use. It depends only on the published `convex` crate (`0.11.1`) from crates.io and never modifies any Convex repositories.

For realtime WebSocket `.subscribe()` updates in Blood, build the Rust C ABI bridge and Blood FFI client:

```sh
cd app/convex-ffi
cargo test && cargo build --release
cp target/release/libconvex_ffi.a ../blood-realtime/vendor/lib/libconvex_ffi.a

cd ../blood-realtime
blood test && blood check && blood lint
blood build -o blood-convex-realtime

# Verify the FFI bridge offline
./blood-convex-realtime version

# Subscribe to live Convex query updates over WebSocket
CONVEX_URL="https://<your-deployment>.convex.cloud" \
  ./blood-convex-realtime subscribe tasks:list '{"limit":10}' 5
```

## 7. Monitor Performance with `npx convex insights`

After running benchmarks or live traffic against a Convex cloud deployment, inspect deployment health over the last 72 hours with [`npx convex insights`](https://docs.convex.dev/cli/reference/insights.md) (available for Convex cloud deployments when logged in as a user):

```sh
# Show 72-hour health insights (OCC conflicts and resource limit issues)
npx convex insights

# Include recent events for each insight
npx convex insights --details

# Check production or export as JSON
npx convex insights --prod --json
```

## Docs & Resources

- Full Blood + Convex technical docs: [Docs & FFI](#docs)
- Complete curated links & references: [Resources](#resources)
- Convex docs index for AI agents & latest updates: [`https://docs.convex.dev/llms.txt`](https://docs.convex.dev/llms.txt)
- Convex HTTP API: [`https://docs.convex.dev/http-api.md`](https://docs.convex.dev/http-api.md)
- Convex Quickstarts: [`https://docs.convex.dev/quickstart/overview.md`](https://docs.convex.dev/quickstart/overview.md)
- Blood official repository: [`https://github.com/anomalyco/blood`](https://github.com/anomalyco/blood)
