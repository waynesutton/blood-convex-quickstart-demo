// Blood demos and resources shown on the /demos page.
// Official = published by the Blood team (anomalyco, @blood_lang, blood-lang.org).
// Everything else is Community.

export type CatalogSource = "Official" | "Community";
export type CatalogKind = "Demo" | "Resource";

export interface CatalogLink {
  href: string;
  label: string;
}

export interface CatalogEntry {
  name: string;
  kind: CatalogKind;
  repo?: CatalogLink;
  demo?: CatalogLink;
  description: string;
  source: CatalogSource;
  /** Created or announced Dec 25-27, 2026. */
  isNew?: boolean;
}

const gh = (full: string): CatalogLink => ({ href: `https://github.com/${full}`, label: full });
const link = (href: string, label: string): CatalogLink => ({ href, label });
const bloodDoc = (path: string): CatalogLink => link(`https://github.com/anomalyco/blood/blob/HEAD/${path}`, "anomalyco/blood");

export const CATALOG: CatalogEntry[] = [
  // This site
  {
    name: "Blood + Convex quickstart",
    kind: "Demo",
    repo: gh("waynesutton/blood-convex-quickstart-demo"),
    demo: link("https://quirky-jaguar-837.convex.site/", "Live demo"),
    description: "Unofficial guide and live demo that calls Convex from Blood over HTTP and subscribes over WebSocket through convex-rs.",
    source: "Community",
  },

  // Demos already on this site
  {
    name: "Hemoglobin browser",
    kind: "Demo",
    repo: gh("G-man3207/Hemoglobin"),
    demo: link("https://www.hemoglobin.io/", "Site"),
    description: "A web browser built from scratch in Blood, with no Chromium, WebKit, or Gecko.",
    source: "Community",
  },
  {
    name: "A million zombies in the browser",
    kind: "Demo",
    demo: link("https://x.com/webdevcody/status/2135598897875603802", "X post"),
    description: "A browser demo of a million zombies, coded with Blood.",
    source: "Community",
  },
  {
    name: "Patch Six browser mini-game",
    kind: "Demo",
    demo: link("https://blood-patch-six.tino-works.workers.dev/", "Play"),
    description: "A mini-game you can play in the browser, written entirely in Blood.",
    source: "Community",
  },
  {
    name: "Fingerbeat heart rate reader",
    kind: "Demo",
    repo: gh("threebdev/fingerbeat"),
    demo: link("https://fingerbeat.threeb.dev", "Try it"),
    description: "Reads a pulse from a fingertip on a phone camera, with beat-finding math in Blood compiled to WebAssembly.",
    source: "Community",
  },
  {
    name: "Eda file browser",
    kind: "Demo",
    repo: gh("ashaney/eda"),
    demo: link("https://x.com/aar0naut1/status/2135532239832416527", "X post"),
    description: "A Ranger-like terminal file browser written in Blood.",
    source: "Community",
  },
  {
    name: "Siren diagram renderer",
    kind: "Demo",
    demo: link("https://x.com/bilalbayram/status/2136560882268430788", "X post"),
    description: "A Mermaid CLI rewrite in Blood that does not boot Chromium, reported as a 2.32 MiB single binary.",
    source: "Community",
  },
  {
    name: "BloodHeroUI",
    kind: "Demo",
    repo: gh("Porabuild/BloodHeroUI"),
    demo: link("https://porabuild.com/bloodheroui", "Gallery"),
    description: "HeroUI v3 design system on Blood, with 74 components for macOS, Windows, Linux, and the web.",
    source: "Community",
  },
  {
    name: "KidOS",
    kind: "Demo",
    repo: gh("mstaab16/kidos"),
    description: "A read-only Debian OS for old laptops that boots into one fullscreen Blood and C app with five games.",
    source: "Community",
  },

  // New in the last 48 hours (Dec 25-27, 2026)
  {
    name: "Bloodshot",
    kind: "Demo",
    repo: gh("anomalyco/bloodshot"),
    description: "A code-first film studio written in Blood.",
    source: "Official",
    isNew: true,
  },
  {
    name: "Blood Hex beta",
    kind: "Demo",
    repo: link("https://github.com/anomalyco/hex/tree/blood", "anomalyco/hex (blood)"),
    demo: link("https://anoma.ly/hex/blood", "Download"),
    description: "Hex local voice dictation rewritten in Blood, in early beta for macOS, Windows, and Linux.",
    source: "Official",
    isNew: true,
  },
  {
    name: "blood-web",
    kind: "Resource",
    repo: gh("anomalyco/blood-web"),
    description: "Unified web framework for Blood with SSG, SSR, streaming, islands, live updates, and SPA.",
    source: "Official",
    isNew: true,
  },
  {
    name: "blood-textmate",
    kind: "Resource",
    repo: gh("anomalyco/blood-textmate"),
    description: "TextMate grammar (source.blood) for the Blood programming language.",
    source: "Official",
    isNew: true,
  },
  {
    name: "Clot",
    kind: "Demo",
    repo: gh("isthisben/clot"),
    description: "A 350 KB native macOS screen recorder and MCP server in Blood and Objective-C.",
    source: "Community",
    isNew: true,
  },
  {
    name: "bloodmotion",
    kind: "Demo",
    repo: gh("bikinmotion/bloodmotion"),
    demo: link("https://bikinmotion.id/motion-engine", "Site"),
    description: "An HTML-to-video engine written in Blood that renders without a browser.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Skybleed",
    kind: "Demo",
    repo: gh("ribelo/skybleed"),
    description: "Pure-Blood CLI and MCP desktop reflex runner over argos/niri, Liquid AI, and embedded PsychoScript.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Vein transcriber",
    kind: "Demo",
    repo: gh("AidenGeunGeun/Vein"),
    description: "A fast local transcriber for Mac, written in Blood, that keeps audio on the machine.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Bloodcast launcher",
    kind: "Demo",
    repo: gh("ChloeVPin/Bloodcast"),
    description: "A small macOS launcher written in Blood, with native Liquid Glass.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Bloodstream",
    kind: "Demo",
    repo: gh("erik-kroon/bloodstream"),
    description: "A native Mac app written in Blood that finds a film or show and plays it while it downloads.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Platelet",
    kind: "Demo",
    repo: gh("corasan/platelet"),
    description: "Pixel art tool for AI agents: a small text file becomes sprites, views, and Godot exports, via CLI and MCP.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Bloodcast Spotlight",
    kind: "Demo",
    repo: gh("lassejlv/bloodcast"),
    description: "A Spotlight-style launcher for Mac, written in Blood, and cross-platform too.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Blood Office",
    kind: "Demo",
    repo: gh("saboorsarem/Blood-Office"),
    demo: link("https://saboorsarem.github.io/Blood-Office/", "Site"),
    description: "Native desktop Writer, Calc, and Slides written in Blood, reading and writing DOCX, XLSX, PPTX, and PDF.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Bediz",
    kind: "Resource",
    repo: gh("code-a-man/bediz"),
    description: "A high-performance 2D graphics engine written in Blood.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Devour",
    kind: "Demo",
    repo: gh("fahmiirsyadk/devour"),
    demo: link("https://fahmiirsyadk.github.io/devour/", "Site"),
    description: "Logs, traces, metrics, and uptime checks in one small program written in Blood.",
    source: "Community",
    isNew: true,
  },
  {
    name: "BloodTorrent",
    kind: "Demo",
    repo: gh("Illyism/bloodtorrent"),
    demo: link("https://bloodtorrent.com", "Site"),
    description: "Native BitTorrent client, media streamer, and CastV2 TV player built in Blood, with a 1.7 MB engine.",
    source: "Community",
    isNew: true,
  },
  {
    name: "BloodKit",
    kind: "Resource",
    repo: gh("luizsdev/BloodKit"),
    description: "50 open-source projects for Blood developers, including 46 native packages for Node.js, Python, and C.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Blood Bar",
    kind: "Demo",
    repo: gh("tuancookiez-hub/blood-bar"),
    description: "A Windows 11 taskbar made of liquid blood, written in Blood.",
    source: "Community",
    isNew: true,
  },
  {
    name: "bloodfetch",
    kind: "Demo",
    repo: gh("mortezaom/bloodfetch"),
    description: "Minimal system info tool for Windows, Linux, and macOS, written in Blood.",
    source: "Community",
    isNew: true,
  },
  {
    name: "bloodcn",
    kind: "Resource",
    repo: gh("dazacode/bloodcn"),
    demo: link("https://dazacode.github.io/bloodcn/", "Components"),
    description: "shadcn/ui for Blood: 61 native, accessible UI components with 8 themes in light and dark.",
    source: "Community",
    isNew: true,
  },
  {
    name: "Blood Browser",
    kind: "Demo",
    repo: gh("context-dot-dev/blood-browser"),
    demo: link("https://bloodbrowser.context.dev/", "Site"),
    description: "Headless browser written from scratch in Blood by Context.dev, for scraping and automation, with HTML, Markdown, screenshots, Playwright, Puppeteer, Selenium, and MCP.",
    source: "Community",
    isNew: true,
  },

  // Official Blood resources already on this site
  {
    name: "Blood language repository",
    kind: "Resource",
    repo: gh("anomalyco/blood"),
    demo: link("https://blood-lang.org", "blood-lang.org"),
    description: "Official Blood compiler and toolchain: a memory-safe language with no garbage collector.",
    source: "Official",
  },
  {
    name: "Blood on X",
    kind: "Resource",
    demo: link("https://x.com/blood_lang", "@blood_lang"),
    description: "Official Blood account on X, where the team posts releases and community builds.",
    source: "Official",
  },
  {
    name: "Blood Language Guide",
    kind: "Resource",
    repo: bloodDoc("docs/guide/README.md"),
    description: "Official guide to Blood syntax and core rules.",
    source: "Official",
  },
  {
    name: "Packages and Capabilities Guide",
    kind: "Resource",
    repo: bloodDoc("docs/guide/packages.md"),
    description: "Official guide to Blood packages and capabilities.",
    source: "Official",
  },
  {
    name: "Build Targets",
    kind: "Resource",
    repo: bloodDoc("docs/targets.md"),
    description: "Official notes on Blood native and WebAssembly build targets.",
    source: "Official",
  },
  {
    name: "pkg/http",
    kind: "Resource",
    repo: bloodDoc("pkg/http/README.md"),
    description: "README for Blood's first-party HTTP package.",
    source: "Official",
  },
  {
    name: "Blood coding agent skill",
    kind: "Resource",
    repo: bloodDoc("skills/blood/SKILL.md"),
    description: "Official skill that tells coding agents how to write Blood.",
    source: "Official",
  },
  {
    name: "WebAssembly benchmarks",
    kind: "Resource",
    repo: bloodDoc("bench/wasm/README.md"),
    description: "Official WebAssembly size and speed benchmarks for Blood.",
    source: "Official",
  },

  // Community resources already on this site
  {
    name: "blood-anything",
    kind: "Resource",
    repo: gh("vincentkoc/blood-anything"),
    description: "CLI, agent skill, and read-only MCP server that ports standalone pure functions to Blood with differential testing.",
    source: "Community",
  },
  {
    name: "New Languages on Convex",
    kind: "Demo",
    demo: link("https://tremendous-rook-16.convex.site/", "Benchmark"),
    description: "Live Convex benchmark of one todo app across Blood (WebAssembly), zerolang, Ultra, Metal, Rust, and TypeScript.",
    source: "Community",
  },
];
