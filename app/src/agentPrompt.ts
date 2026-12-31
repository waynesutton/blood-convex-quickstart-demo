export const AGENT_PROMPT = `Build a Blood app on Convex.

ALPHA — NOT FOR PRODUCTION USE — UNOFFICIAL. Blood is pre-alpha. AWS-LC is audited; Blood's wrapper isn't separately audited, and pure-Blood TLS is unaudited. Do not present this as production-ready.

References (read these before writing Blood or Convex code):
- Working reference repo: https://github.com/waynesutton/blood-convex-quickstart-demo
  Use QUICKSTART.md, DOCS.md, app/blood-client, app/convex-ffi, and app/blood-realtime.
- Live Convex Quickstart docs and demo: https://bloodbath.sh/convex (bloodbath home: https://bloodbath.sh/)
- Blood language: https://github.com/anomalyco/blood
- Current Convex docs index: https://docs.convex.dev/llms.txt
- Optional, only when migrating existing standalone pure TS/JS/Python/Rust/Go/C/Ruby/Bash helpers into \`.blood\`: https://github.com/vincentkoc/blood-anything (\`@vincentkoc/blood-anything\`) with native differential testing. It targets Blood \`0.0.19\`, runs code unsandboxed (trusted repos only), and does not port async I/O, \`ctx.db\` Convex functions, or HTTP/WebSocket FFI clients.

Start:
1. Check the local toolchain: blood --version, node -v, npx convex --version.
2. Ask what Blood + Convex app to build, and whether to use the pure Blood HTTP API or realtime WebSocket subscriptions through the convex-rs C FFI.
3. Do not invent Blood syntax. Copy patterns from the reference repo. Never clone or modify official Convex repositories.

Path A — pure Blood HTTP API:
- POST <CONVEX_URL>/api/query and <CONVEX_URL>/api/mutation.
- JSON body: { "path": "module:fn", "args": { ... }, "format": "json" }.
- Success body: { "status": "success", "value": ... }.
- Convex v.number() is JSON floats. Decode returned numbers as f64, never i64.
- Blood 0.0.29 has no default TLS backend. Add Dep { name: "tls.awslc", source: .Blood, caps: [.Fs, .Random], allow_ffi: true } and provide tls.awslc.Sys, tls.awslc.Live before the HTTP layers in main.
- Every root Grant needs a source field, for example source: .Blood.
- The default Blood HTTP client rejects cleartext HTTP and private IPs. Local or private targets need http.ClientFetchConfig { allow_http, allow_private_ips } and CONVEX_ALLOW_PRIVATE_IPS=1.

Path B — realtime WebSocket via Rust C FFI:
- Wrap the published convex crate (convex-rs) as a small C ABI static library, libconvex_ffi.a.
- Bind that library from Blood with extern service. Keep Blood free of std.Unsafe.
- Follow app/convex-ffi and app/blood-realtime in the reference repo.

Convex rules:
- Keep secrets in Convex environment variables, not in client code.
- Validate every public query and mutation argument with v.* validators.
- Use internal functions for crons and cleanup.
- Do not modify official Convex repos.

Before finishing:
- Run npx tsc --noEmit on the Convex and frontend code.
- Run blood check, blood test, and blood build on the Blood code.
- Test at least one live query or mutation round-trip against the Convex deployment.
`;
