# Convex Quickstart: Blood + Convex Docs & Resources

> **ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL**
>
> This is an **unofficial, experimental community guide and demo**. It is **not** an official Convex or Blood integration.
> Blood (`anomalyco/blood`) is early pre-alpha with no backward compatibility before 1.0. AWS-LC, used by `tls.awslc`, is audited; Blood's wrapper around it has not been audited separately, and the pure-Blood TLS implementation is unaudited. **Do not use this in production.**

Every Blood demo and resource on bloodbath is listed in one table on the [bloodbath homepage](https://bloodbath.sh/), where you can filter by category, source, and type, search, and sort. This page is part of the [Convex Quickstart](https://bloodbath.sh/convex).

Categories: Apps & Desktop (14), Web & Browser (7), Dev Tools & CLI (14), UI & Graphics (4), Games & Media (11), AI & Agents (6), Libraries & Packages (4), Docs & News (6), Directories (4).

**70 total: 14 Official, 56 Community.** 26 of these are marked New as of Dec 30, 2026.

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

## Blood Official Website

- [Blood Website](https://blood-lang.org)

## Blood Demos and Resources by Category

Official means published by the Blood team. Everything else is Community.

### Apps & Desktop (14)

- [Switchblade](https://github.com/anomalyco/switchblade) ([Try it](https://anoma.ly/switchblade/)) — Native keyboard launcher written in Blood for opening apps, finding files, and searching the clipboard on macOS, Windows, and Linux. · Official · New
- [BloodLust](https://github.com/yappologistic/BloodLust) — Native download manager for Linux, Windows, and macOS, with parallel downloads, resume support, and queues. · Community · New
- [BloodVault](https://github.com/DevModee/BloodVault) — Native Windows app written in Blood for Markdown notes, opening Obsidian vaults with backlinks, tags, and search. · Community · New
- [bloodrawr](https://github.com/Ennyw/bloodrawr) — Windows archive manager written in Blood that opens RAR, 7z, ZIP, and TAR files. · Community · New
- [pdfblood](https://github.com/ohernandezdev/pdfblood) ([Site](https://ohernandezdev.github.io/pdfblood/)) — PDF tool written in Blood for reading, editing, merging, splitting, and converting PDFs and filling forms. · Community · New
- [Bloodnote](https://github.com/ahmed-dev25/bloodnote) ([X post](https://x.com/AhmedDev25/status/2137547876830158876)) — Local-first, Obsidian-compatible Markdown notes app for Windows, written in pure Blood. · Community · New
- [Bloodstone](https://github.com/TPAteeq/bloodstone) ([Site](https://tpateeq.github.io/bloodstone/)) — Native Mac app written in Blood that opens Obsidian vaults as plain Markdown. · Community · New
- [Blood Trail](https://github.com/YAN-XBT/bloodtrail) — System cleaner and monitor for Windows and Mac, written in Blood, showing memory, CPU, and app activity. · Community · New
- [Blood Hex beta](https://anoma.ly/hex/blood) — Hex local voice dictation rewritten in Blood, early beta for macOS, Windows, and Linux. Source: [`anomalyco/hex` branch `blood`](https://github.com/anomalyco/hex/tree/blood). · Official
- [Vein](https://github.com/AidenGeunGeun/Vein) — A fast local transcriber for Mac, written in Blood. · Community
- [Bloodcast launcher](https://github.com/ChloeVPin/Bloodcast) — A small macOS launcher written in Blood, with native Liquid Glass. · Community
- [Bloodcast Spotlight](https://github.com/lassejlv/bloodcast) — A Spotlight-style launcher for Mac, written in Blood. · Community
- [Blood Office](https://github.com/saboorsarem/Blood-Office) ([site](https://saboorsarem.github.io/Blood-Office/)) — Native desktop Writer, Calc, and Slides written in Blood. · Community
- [Blood Bar](https://github.com/tuancookiez-hub/blood-bar) — A Windows 11 taskbar made of liquid blood, written in Blood. · Community

### Web & Browser (7)

- [Bleed](https://github.com/R44VC0RP/bleed) ([Site](https://bleed.build/)) — Free browser design tool written in Blood by Ryan Vogel, with layout, photo editing, live shaders, and code on one canvas. · Community · New
- [3Bloodicom](https://github.com/threebdev/3Bloodicom) ([Try it](https://3bloodicom.threeb.dev)) — DICOM library and browser viewer written in Blood for X-ray, CT, and MRI scans; not for diagnosis. · Community · New
- [Hemoglobin browser](https://github.com/G-man3207/Hemoglobin) ([Site](https://www.hemoglobin.io/)) — A web browser built from scratch in Blood, with no Chromium, WebKit, or Gecko. · Community
- [Fingerbeat heart rate reader](https://github.com/threebdev/fingerbeat) ([Try it](https://fingerbeat.threeb.dev)) — Reads a pulse from a fingertip on a phone camera, with beat-finding math in Blood compiled to WebAssembly. · Community
- [blood-web](https://github.com/anomalyco/blood-web) — Unified web framework for Blood with SSG, SSR, streaming, islands, live updates, and SPA. · Official
- [Blood Browser](https://github.com/context-dot-dev/blood-browser) ([site](https://bloodbrowser.context.dev/)) by Yahia Bakour (@mynameisyahia) and Context.dev — Headless browser written from scratch in Blood for scraping and automation, with HTML, Markdown, screenshots, Playwright, Puppeteer, Selenium, and MCP. · Community
- [New Languages on Convex: One Todo App, Ten Languages](https://tremendous-rook-16.convex.site/) — Live Convex mutation & action benchmark comparing Blood (compiled to WebAssembly), zerolang, Ultra, Metal, Rust, and TypeScript · Community

### Dev Tools & CLI (14)

- [Blood Native](https://github.com/erkamyaman/blood-native) ([Site](https://blood-native.org/)) — Framework for building native iOS and Android apps in Blood, running on Expo or the experimental Blood Native Plasma runtime. · Community · New
- [smear](https://github.com/alecharmon/smear) ([X post](https://x.com/alecharmon/status/2138082357391638889)) — FFmpeg-compatible command-line tool written in Blood for converting, trimming, and processing audio and video on Linux and macOS. · Community · New
- [Transfuse](https://github.com/s-kris/transfuse) ([X post](https://x.com/_skris/status/2137915490198814955)) — A 1.8 MB API client written in Blood for Mac, Windows, and Linux that imports Postman and Bruno collections. · Community · New
- [Aorta](https://github.com/aarushvan/Aorta) ([Site](https://aarush.tech/Aorta/)) — Native code editor written in Blood for Windows and Apple silicon, with VS Code shortcuts, themes, and settings. · Community · New
- [Ichr](https://github.com/Robby56962354/ichr) — A small editor for Blood, written in Blood, for Windows and Linux. · Community · New
- [vkblood](https://github.com/obselate/vkblood) — Linux Vulkan loader, runtime validator, and C/C++ header generator written in Blood. · Community · New
- [Blood Client](https://github.com/blood-client/blood-client) ([Site](https://bloodclient.app)) — Solana client written in Blood and Rust that reads every block without an RPC and checks every signature. · Community · New
- [Eda file browser](https://github.com/ashaney/eda) ([X post](https://x.com/aar0naut1/status/2135532239832416527)) — A Ranger-like terminal file browser written in Blood. · Community
- [Siren diagram renderer](https://x.com/bilalbayram/status/2136560882268430788) — A Mermaid CLI rewrite in Blood that does not boot Chromium, reported as a 2.32 MiB single binary. · Community
- [blood-textmate](https://github.com/anomalyco/blood-textmate) — TextMate grammar (`source.blood`) for the Blood programming language. · Official
- [Devour](https://github.com/fahmiirsyadk/devour) ([site](https://fahmiirsyadk.github.io/devour/)) — Logs, traces, metrics, and uptime checks in one small program written in Blood. · Community
- [bloodfetch](https://github.com/mortezaom/bloodfetch) — Minimal system info tool for Windows, Linux, and macOS, written in Blood. · Community
- [Official Blood GitHub Repository](https://github.com/anomalyco/blood) (`anomalyco/blood`) · Official
- [blood-anything](https://github.com/vincentkoc/blood-anything) by Vincent Koc — CLI, agent skill, and read-only MCP server for porting standalone pure functions (TS/JS, Python, Rust, Go, C, Ruby, Bash) to `.blood` with native differential testing. Unaffiliated community tool. · Community

### UI & Graphics (4)

- [zrowui](https://github.com/StringNick/zrowui) ([Site](https://ui.zrow.dev)) — GPU-rendered UI engine written in Blood for macOS, Windows, Linux, iOS, Android, and the web. · Community · New
- [BloodHeroUI](https://github.com/Porabuild/BloodHeroUI) ([Gallery](https://porabuild.com/bloodheroui)) — HeroUI v3 design system on Blood, with 74 components for macOS, Windows, Linux, and the web. · Community
- [Bediz](https://github.com/code-a-man/bediz) — A high-performance 2D graphics engine written in Blood. · Community
- [bloodcn](https://github.com/dazacode/bloodcn) ([components](https://dazacode.github.io/bloodcn/)) — shadcn/ui for Blood: 61 native, accessible UI components. · Community

### Games & Media (11)

- [Bloodify](https://github.com/agnogad/bloodify) — Native Android music streaming app written in Blood and compiled with Blood Native Plasma, distributed as a 1.05 MB APK. · Community · New
- [Blood Tank](https://github.com/CyrisXD/blood-tank) ([X post](https://x.com/sudo_overflow/status/2137707090655535448)) — Homebrew PS5 demo in which tilting the controller sloshes blood, with physics, graphics, and sound written in Blood. · Community · New
- [Earbleed](https://github.com/vkpdeveloper/earbleed) ([Web](https://earbleed-web.vercel.app)) — Native YouTube Music player written in Blood for macOS, Windows, and Linux. · Community · New
- [A million zombies in the browser](https://x.com/webdevcody/status/2135598897875603802) — A browser demo of a million zombies, coded with Blood. · Community
- [Patch Six browser mini-game](https://blood-patch-six.tino-works.workers.dev/) — A mini-game you can play in the browser, written entirely in Blood. · Community
- [KidOS](https://github.com/mstaab16/kidos) — A read-only Debian OS for old laptops that boots into one fullscreen Blood and C app with five games. · Community
- [Bloodshot](https://github.com/anomalyco/bloodshot) — A code-first film studio written in Blood. · Official
- [Clot](https://github.com/isthisben/clot) — A 350 KB native macOS screen recorder and MCP server in Blood and Objective-C. · Community
- [bloodmotion](https://github.com/bikinmotion/bloodmotion) ([site](https://bikinmotion.id/motion-engine)) — An HTML-to-video engine written in Blood that renders without a browser. · Community
- [Bloodstream](https://github.com/erik-kroon/bloodstream) — A native Mac app written in Blood that finds a film or show and plays it while it downloads. · Community
- [BloodTorrent](https://github.com/Illyism/bloodtorrent) ([site](https://bloodtorrent.com)) — Native BitTorrent client, media streamer, and CastV2 TV player built in Blood. · Community

### AI & Agents (6)

- [blood-discord-bot](https://github.com/anomalyco/blood-discord-bot) — Zero-dependency Discord REST API v10 MCP server written in Blood. · Official · New
- [Hermes Blood plugins](https://github.com/SamueleBassoli/hermes-blood-plugins) — Local Blood Browser plugins that let Hermes Agent read web pages and control a browser. · Community · New
- [BloodBot](https://github.com/rakazobot/bloodbot) — Experimental native macOS AI assistant built in Blood with Metal, connecting to the self-hosted Rakazo assistant. · Community · New
- [Skybleed](https://github.com/ribelo/skybleed) — Pure-Blood CLI and MCP desktop reflex runner over argos/niri, Liquid AI, and embedded PsychoScript. · Community
- [Platelet](https://github.com/corasan/platelet) — Pixel art tool for AI agents, with a CLI and MCP server, written in Blood. · Community
- [Blood Coding Agent Skill (`skills/blood/SKILL.md`)](https://github.com/anomalyco/blood/blob/HEAD/skills/blood/SKILL.md) · Official

### Libraries & Packages (4)

- [bloodpdf](https://github.com/ilyasakin/bloodpdf) ([Site](https://ilyasakin.dev/bloodpdf/)) — Pure-Blood engine that converts HTML5 and CSS3 into PDF 1.7, including in WebAssembly. · Community · New
- [BloodSpark](https://github.com/gl00mt1t4n/bloodspark) — A tensor, autograd, and neural network library written in Blood. · Community · New
- [BloodKit](https://github.com/luizsdev/BloodKit) — 50 open-source projects for Blood developers, including 46 native packages. · Community
- [First-Party `pkg/http` README](https://github.com/anomalyco/blood/blob/HEAD/pkg/http/README.md) · Official

### Docs & News (6)

- [Convex Quickstart (Blood + Convex)](https://github.com/waynesutton/blood-convex-quickstart-demo) ([Live demo](https://bloodbath.sh/convex)) — Unofficial guide and live demo that calls Convex from Blood over HTTP and subscribes over WebSocket through convex-rs. · Community
- [Blood on X (`@blood_lang`)](https://x.com/blood_lang) · Official
- [Blood Language Guide](https://github.com/anomalyco/blood/blob/HEAD/docs/guide/README.md) · Official
- [Packages & Capabilities Guide](https://github.com/anomalyco/blood/blob/HEAD/docs/guide/packages.md) · Official
- [Build Targets (Native & WebAssembly)](https://github.com/anomalyco/blood/blob/HEAD/docs/targets.md) · Official
- [WebAssembly Size & Speed Benchmarks](https://github.com/anomalyco/blood/blob/HEAD/bench/wasm/README.md) · Official

### Directories (4)

- [Built with Blood](https://buildwithblood.com/) — Community directory of projects written or rewritten in Blood, with reported benchmarks and links to builders' X posts. · Community
- [Built with Blood (areai51)](https://github.com/areai51/built-with-blood) ([Directory](https://areai51.github.io/built-with-blood/)) — Community directory of Blood apps grouped by category and the software each one replaces. · Community
- [Awesome Blood (hashgraph-online)](https://github.com/hashgraph-online/awesome-blood) — Curated list of guides, packages, tools, and examples for the Blood programming language. · Community
- [Awesome Blood (techdev009)](https://github.com/techdev009/awesome-blood) ([Directory](https://techdev009.github.io/awesome-blood/)) — Searchable community index of Blood repositories, with curated picks and ecosystem statistics. · Community
