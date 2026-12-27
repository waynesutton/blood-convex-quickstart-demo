# Blood + Convex Docs & Resources

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> This is an **unofficial, experimental community guide and demo**. It is **not** an official Convex or Blood integration.
> Blood (`anomalyco/blood`) is early pre-alpha with no backward compatibility before 1.0, and Blood's cryptography and TLS implementation (`pkg/tls`, `pkg/http`) are unaudited. **Do not use this in production.**

Every Blood demo and resource on this site is listed in one table at [Demos & Resources](https://quirky-jaguar-837.convex.site/demos).

**40 total: 12 Official, 28 Community.** 21 of these are new from the last 48 hours (Dec 25–27, 2026).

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
- [Blood Language Guide](https://github.com/anomalyco/blood/blob/HEAD/docs/guide/README.md)
- [Packages & Capabilities Guide](https://github.com/anomalyco/blood/blob/HEAD/docs/guide/packages.md)
- [Build Targets (Native & WebAssembly)](https://github.com/anomalyco/blood/blob/HEAD/docs/targets.md)
- [First-Party `pkg/http` README](https://github.com/anomalyco/blood/blob/HEAD/pkg/http/README.md)
- [Blood Coding Agent Skill (`skills/blood/SKILL.md`)](https://github.com/anomalyco/blood/blob/HEAD/skills/blood/SKILL.md)
- [WebAssembly Size & Speed Benchmarks](https://github.com/anomalyco/blood/blob/HEAD/bench/wasm/README.md)

## Related Community Experiments

- [blood-anything](https://github.com/vincentkoc/blood-anything) by Vincent Koc — CLI, agent skill, and read-only MCP server for porting standalone pure functions (TS/JS, Python, Rust, Go, C, Ruby, Bash) to `.blood` with native differential testing. Unaffiliated community tool.

- [New Languages on Convex: One Todo App, Ten Languages](https://tremendous-rook-16.convex.site/) — Live Convex mutation & action benchmark comparing Blood (compiled to WebAssembly), zerolang, Ultra, Metal, Rust, and TypeScript

## New in the Last 48 Hours (Dec 25–27, 2026)

Also listed in the [Demos & Resources table](https://quirky-jaguar-837.convex.site/demos).

### Official (Blood team)

- [Bloodshot](https://github.com/anomalyco/bloodshot) — A code-first film studio written in Blood.
- [Blood Hex beta](https://anoma.ly/hex/blood) — Hex local voice dictation rewritten in Blood, early beta for macOS, Windows, and Linux. Source: [`anomalyco/hex` branch `blood`](https://github.com/anomalyco/hex/tree/blood).
- [blood-web](https://github.com/anomalyco/blood-web) — Unified web framework for Blood with SSG, SSR, streaming, islands, live updates, and SPA.
- [blood-textmate](https://github.com/anomalyco/blood-textmate) — TextMate grammar (`source.blood`) for the Blood programming language.

### Community

- [Clot](https://github.com/isthisben/clot) — A 350 KB native macOS screen recorder and MCP server in Blood and Objective-C.
- [bloodmotion](https://github.com/bikinmotion/bloodmotion) ([site](https://bikinmotion.id/motion-engine)) — An HTML-to-video engine written in Blood that renders without a browser.
- [Skybleed](https://github.com/ribelo/skybleed) — Pure-Blood CLI and MCP desktop reflex runner over argos/niri, Liquid AI, and embedded PsychoScript.
- [Vein](https://github.com/AidenGeunGeun/Vein) — A fast local transcriber for Mac, written in Blood.
- [Bloodcast launcher](https://github.com/ChloeVPin/Bloodcast) — A small macOS launcher written in Blood, with native Liquid Glass.
- [Bloodstream](https://github.com/erik-kroon/bloodstream) — A native Mac app written in Blood that finds a film or show and plays it while it downloads.
- [Platelet](https://github.com/corasan/platelet) — Pixel art tool for AI agents, with a CLI and MCP server, written in Blood.
- [Bloodcast Spotlight](https://github.com/lassejlv/bloodcast) — A Spotlight-style launcher for Mac, written in Blood.
- [Blood Office](https://github.com/saboorsarem/Blood-Office) ([site](https://saboorsarem.github.io/Blood-Office/)) — Native desktop Writer, Calc, and Slides written in Blood.
- [Bediz](https://github.com/code-a-man/bediz) — A high-performance 2D graphics engine written in Blood.
- [Devour](https://github.com/fahmiirsyadk/devour) ([site](https://fahmiirsyadk.github.io/devour/)) — Logs, traces, metrics, and uptime checks in one small program written in Blood.
- [BloodTorrent](https://github.com/Illyism/bloodtorrent) ([site](https://bloodtorrent.com)) — Native BitTorrent client, media streamer, and CastV2 TV player built in Blood.
- [BloodKit](https://github.com/luizsdev/BloodKit) — 50 open-source projects for Blood developers, including 46 native packages.
- [Blood Bar](https://github.com/tuancookiez-hub/blood-bar) — A Windows 11 taskbar made of liquid blood, written in Blood.
- [bloodfetch](https://github.com/mortezaom/bloodfetch) — Minimal system info tool for Windows, Linux, and macOS, written in Blood.
- [bloodcn](https://github.com/dazacode/bloodcn) ([components](https://dazacode.github.io/bloodcn/)) — shadcn/ui for Blood: 61 native, accessible UI components.
- [Blood Browser](https://github.com/context-dot-dev/blood-browser) ([site](https://bloodbrowser.context.dev/)) by Yahia Bakour (@mynameisyahia) and Context.dev — Headless browser written from scratch in Blood for scraping and automation, with HTML, Markdown, screenshots, Playwright, Puppeteer, Selenium, and MCP.
