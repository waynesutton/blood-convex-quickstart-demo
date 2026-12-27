# Blood + Convex Docs & Resources

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> This is an **unofficial, experimental community guide and demo**. It is **not** an official Convex or Blood integration.
> Blood (`anomalyco/blood`) is early pre-alpha with no backward compatibility before 1.0, and Blood's cryptography and TLS implementation (`pkg/tls`, `pkg/http`) are unaudited. **Do not use this in production.**

All Convex links below are verified against [`https://docs.convex.dev/llms.txt`](https://docs.convex.dev/llms.txt). All Blood links are verified against [`https://github.com/anomalyco/blood`](https://github.com/anomalyco/blood).

## Convex Documentation (from `docs.convex.dev/llms.txt`)

### Indexes & Quickstarts
- [Convex LLM Documentation Index (`llms.txt`)](https://docs.convex.dev/llms.txt) — Complete markdown documentation index (append `.md` to any docs URL)
- [Convex Quickstarts Overview](https://docs.convex.dev/quickstart/overview.md)
- [Rust Quickstart](https://docs.convex.dev/quickstart/rust.md), [Rust Client](https://docs.convex.dev/client/rust.md), & [`convex` Crate on crates.io (`0.11.1`)](https://crates.io/crates/convex)
- [Python Quickstart](https://docs.convex.dev/quickstart/python.md) & [Python Client](https://docs.convex.dev/client/python.md)
- [iOS & macOS Swift Quickstart](https://docs.convex.dev/quickstart/swift.md) & [Swift Client](https://docs.convex.dev/client/swift/overview.md)
- [Android Kotlin Quickstart](https://docs.convex.dev/quickstart/android.md) & [Android Kotlin Client](https://docs.convex.dev/client/android/overview.md)
- [OpenAPI & Other Languages](https://docs.convex.dev/client/open-api.md)

### HTTP API & Functions
- [Convex HTTP API](https://docs.convex.dev/http-api.md) — `/api/query`, `/api/mutation`, `/api/action`, `/api/run/{functionIdentifier}`
- [HTTP Actions](https://docs.convex.dev/functions/http-actions.md) — Build custom HTTP endpoints directly in Convex (`convex/http.ts`)
- [Queries](https://docs.convex.dev/functions/query-functions.md)
- [Mutations](https://docs.convex.dev/functions/mutation-functions.md)
- [Actions](https://docs.convex.dev/functions/actions.md)
- [Runtimes](https://docs.convex.dev/functions/runtimes.md) — Convex default runtime vs. Node.js runtime
- [Argument and Return Value Validation](https://docs.convex.dev/functions/validation.md)

### Database, Auth & CLI
- [Schemas](https://docs.convex.dev/database/schemas.md)
- [Data Types](https://docs.convex.dev/database/types.md)
- [Indexes](https://docs.convex.dev/database/reading-data/indexes.md) & [Indexes and Query Performance](https://docs.convex.dev/database/reading-data/indexes/indexes-and-query-perf.md)
- [Authentication Overview](https://docs.convex.dev/auth/overview.md) & [Auth in Functions](https://docs.convex.dev/auth/functions-auth.md)
- [Convex CLI Overview](https://docs.convex.dev/cli/overview.md), [`npx convex dev`](https://docs.convex.dev/cli/reference/dev.md), [`npx convex insights`](https://docs.convex.dev/cli/reference/insights.md), [Local Deployments](https://docs.convex.dev/cli/local-deployments.md), [Deploy Keys](https://docs.convex.dev/cli/deploy-key-types.md)

## Blood Official Resources

- [Official Blood GitHub Repository](https://github.com/anomalyco/blood) (`anomalyco/blood`)
- [Blood Website](https://blood-lang.org)
- [Blood on X (`@blood_lang`)](https://x.com/blood_lang)
- [Blood Language Guide](https://github.com/anomalyco/blood/blob/main/docs/guide/README.md)
- [Packages & Capabilities Guide](https://github.com/anomalyco/blood/blob/main/docs/guide/packages.md)
- [Build Targets (Native & WebAssembly)](https://github.com/anomalyco/blood/blob/main/docs/targets.md)
- [First-Party `pkg/http` README](https://github.com/anomalyco/blood/blob/main/pkg/http/README.md)
- [Blood Coding Agent Skill (`skills/blood/SKILL.md`)](https://github.com/anomalyco/blood/blob/main/skills/blood/SKILL.md)
- [WebAssembly Size & Speed Benchmarks](https://github.com/anomalyco/blood/blob/main/bench/wasm/README.md)

## Related Community Experiments

- [blood-anything](https://github.com/vincentkoc/blood-anything) by Vincent Koc — CLI, agent skill, and read-only MCP server for porting standalone pure functions (TS/JS, Python, Rust, Go, C, Ruby, Bash) to `.blood` with native differential testing. Unaffiliated community tool.

- [New Languages on Convex: One Todo App, Ten Languages](https://tremendous-rook-16.convex.site/) — Live Convex mutation & action benchmark comparing Blood (compiled to WebAssembly), zerolang, Ultra, Metal, Rust, and TypeScript
