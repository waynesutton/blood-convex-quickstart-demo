import { useEffect, useState, FormEvent } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";


const HALF_HOUR_MS = 1_800_000;

function msUntilNextReset(): number {
  return HALF_HOUR_MS - (Date.now() % HALF_HOUR_MS);
}

function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function ResetCountdown() {
  const [remaining, setRemaining] = useState<number>(msUntilNextReset);
  useEffect(() => {
    const id = setInterval(() => setRemaining(msUntilNextReset()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="reset-timer" role="timer" aria-live="off">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
      <span>Tasks auto-clear every 30 min · Next reset in <span className="reset-time">{formatCountdown(remaining)}</span></span>
    </p>
  );
}

interface BenchRow {
  label: string;
  n: number;
  totalMs: number;
  rps: number;
  minMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
}

function percentile(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.floor(((sorted.length - 1) * pct) / 100);
  return sorted[idx];
}

function summarize(label: string, samples: number[], totalMs: number): BenchRow {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  return {
    label,
    n,
    totalMs,
    rps: totalMs > 0 ? Math.round((n * 1000) / totalMs) : 0,
    minMs: sorted[0] ?? 0,
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
    maxMs: sorted[n - 1] ?? 0,
  };
}

export function DemoPanel() {
  const convex = useConvex();
  const tasks = useQuery(api.tasks.list, { limit: 25 });
  const stats = useQuery(api.tasks.stats, {});
  const addTask = useMutation(api.tasks.add);
  const toggleTask = useMutation(api.tasks.toggle);
  const removeTask = useMutation(api.tasks.remove);
  const clearBench = useMutation(api.tasks.clearBench);

  const [newText, setNewText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [iters, setIters] = useState<number>(10);
  const [runningBench, setRunningBench] = useState(false);
  const [benchRows, setBenchRows] = useState<BenchRow[]>([]);
  const [benchNote, setBenchNote] = useState<string>("");

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await addTask({ text: trimmed });
      setNewText("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(id: Id<"tasks">) {
    await toggleTask({ id });
  }

  async function handleRemove(id: Id<"tasks">) {
    await removeTask({ id });
  }

  async function runBrowserBench() {
    if (runningBench) return;
    setRunningBench(true);
    setBenchNote("Running the benchmark…");
    const prefix = `bench-web-${Date.now()}`;
    try {
      // Warmup
      await convex.query(api.tasks.stats, {});

      const addSamples: number[] = [];
      const addStart = performance.now();
      for (let i = 0; i < iters; i++) {
        const t0 = performance.now();
        await addTask({ text: `${prefix} item ${i}` });
        addSamples.push(performance.now() - t0);
      }
      const addTotal = performance.now() - addStart;

      const listSamples: number[] = [];
      const listStart = performance.now();
      for (let i = 0; i < iters; i++) {
        const t0 = performance.now();
        await convex.query(api.tasks.list, { limit: 25 });
        listSamples.push(performance.now() - t0);
      }
      const listTotal = performance.now() - listStart;

      const statsSamples: number[] = [];
      const statsStart = performance.now();
      for (let i = 0; i < iters; i++) {
        const t0 = performance.now();
        await convex.query(api.tasks.stats, {});
        statsSamples.push(performance.now() - t0);
      }
      const statsTotal = performance.now() - statsStart;

      const cleaned = await clearBench({ prefix });

      setBenchRows([
        summarize("mutation tasks:add", addSamples, addTotal),
        summarize("query tasks:list", listSamples, listTotal),
        summarize("query tasks:stats", statsSamples, statsTotal),
      ]);
      setBenchNote(`Completed ${iters * 3} live requests and cleaned up ${cleaned.deleted} benchmark rows.`);
    } catch (err) {
      setBenchNote(`Benchmark error: ${String(err)}`);
    } finally {
      setRunningBench(false);
    }
  }

  return (
    <div className="panel-stack">
      <section className="section-card">
        <h2>Live Convex Tasks Demo</h2>
        <p className="sub">
          Live tasks from this Convex deployment. Edits show up in every open tab.
        </p>
        <ResetCountdown />

        <div className="stats-row">
          <div className="stat-box">
            <div className="stat-label">Total</div>
            <div className="stat-val">{stats ? stats.total : "--"}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Open</div>
            <div className="stat-val">{stats ? stats.open : "--"}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Completed</div>
            <div className="stat-val">{stats ? stats.completed : "--"}</div>
          </div>
        </div>

        <form className="task-form" onSubmit={handleAdd}>
          <input
            className="task-input"
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Add a task"
            aria-label="New task text"
          />
          <button className="btn" type="submit" disabled={submitting || !newText.trim()}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Task
          </button>
        </form>

        {tasks === undefined ? (
          <p className="sub">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="sub">No tasks yet. Add one above or run a benchmark below.</p>
        ) : (
          <ul className="task-list">
            {tasks.map((t) => (
              <li key={t._id} className="task-item">
                <div className="task-left">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleToggle(t._id)}
                    aria-label={t.isCompleted ? "Mark open" : "Mark completed"}
                  >
                    {t.isCompleted ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <polyline points="8 12 11 15 16 9" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                      </svg>
                    )}
                  </button>
                  <span className={t.isCompleted ? "task-text done" : "task-text"}>
                    {t.text}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => handleRemove(t._id)}
                  aria-label="Delete task"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section-card">
        <h2>Live Browser Performance Tester</h2>
        <p className="sub">
          Times tasks:add, tasks:list, and tasks:stats from your browser, then deletes the benchmark rows.
        </p>

        <div className="bench-controls">
          <div className="iter-group" role="group" aria-label="Benchmark iterations">
            {[10, 25, 50].map((n) => (
              <button
                key={n}
                type="button"
                className={iters === n ? "iter-btn active" : "iter-btn"}
                aria-pressed={iters === n}
                onClick={() => setIters(n)}
                disabled={runningBench}
              >
                {n} iters
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn"
            onClick={runBrowserBench}
            disabled={runningBench}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            {runningBench ? "Running..." : "Run Live Benchmark"}
          </button>
        </div>

        {benchNote && <p className="sub" aria-live="polite">{benchNote}</p>}

        {benchRows.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Operation</th>
                  <th className="num">n</th>
                  <th className="num">Total</th>
                  <th className="num">Throughput</th>
                  <th className="num">min</th>
                  <th className="num">p50</th>
                  <th className="num">p95</th>
                  <th className="num">p99</th>
                  <th className="num">max</th>
                </tr>
              </thead>
              <tbody>
                {benchRows.map((r) => (
                  <tr key={r.label}>
                    <td><code>{r.label}</code></td>
                    <td className="num">{r.n}</td>
                    <td className="num">{r.totalMs.toFixed(0)} ms</td>
                    <td className="num">{r.rps} req/s</td>
                    <td className="num">{r.minMs.toFixed(1)} ms</td>
                    <td className="num">{r.p50Ms.toFixed(1)} ms</td>
                    <td className="num">{r.p95Ms.toFixed(1)} ms</td>
                    <td className="num">{r.p99Ms.toFixed(1)} ms</td>
                    <td className="num">{r.maxMs.toFixed(1)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section-card">
        <h2>Verified Blood Native Binary Results</h2>
        <p className="sub">
          Real measurements recorded from the compiled Blood 0.0.23 native binaries (Linux x86-64). Two separate environments are listed below — do not compare WAN + TLS directly against loopback.
        </p>

        <h3>Environment A: Live Convex Cloud (WAN + Blood TLS 1.3, n=25)</h3>
        <p className="sub">
          Measured with <code>blood-convex-demo bench 25</code> against <code>https://quirky-jaguar-837.convex.cloud</code> (75 sequential HTTPS/JSON round-trips; client heap: 5,044 allocs, 3.07 MB cumulative).
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Operation</th>
                <th className="num">n</th>
                <th className="num">Total</th>
                <th className="num">Throughput</th>
                <th className="num">min</th>
                <th className="num">p50</th>
                <th className="num">p95</th>
                <th className="num">p99</th>
                <th className="num">max</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>mutation tasks:add</code></td>
                <td className="num">25</td>
                <td className="num">2,496 ms</td>
                <td className="num">10 req/s</td>
                <td className="num">58.7 ms</td>
                <td className="num">108.1 ms</td>
                <td className="num">115.0 ms</td>
                <td className="num">115.5 ms</td>
                <td className="num">118.5 ms</td>
              </tr>
              <tr>
                <td><code>query tasks:list</code></td>
                <td className="num">25</td>
                <td className="num">2,094 ms</td>
                <td className="num">11 req/s</td>
                <td className="num">34.5 ms</td>
                <td className="num">84.7 ms</td>
                <td className="num">108.4 ms</td>
                <td className="num">117.0 ms</td>
                <td className="num">120.8 ms</td>
              </tr>
              <tr>
                <td><code>query tasks:stats</code></td>
                <td className="num">25</td>
                <td className="num">1,902 ms</td>
                <td className="num">13 req/s</td>
                <td className="num">28.0 ms</td>
                <td className="num">82.8 ms</td>
                <td className="num">90.9 ms</td>
                <td className="num">95.0 ms</td>
                <td className="num">102.4 ms</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 style={{ marginTop: 24 }}>Environment B: Local Loopback Convex HTTP API Harness (n=100)</h3>
        <p className="sub">
          Measured with <code>blood-convex-demo bench 100</code> against <code>http://127.0.0.1:3219</code> (300 sequential HTTP/JSON round-trips; client heap: 7,018 allocs, 3.18 MB cumulative).
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Operation</th>
                <th className="num">n</th>
                <th className="num">Total</th>
                <th className="num">Throughput</th>
                <th className="num">min</th>
                <th className="num">p50</th>
                <th className="num">p95</th>
                <th className="num">p99</th>
                <th className="num">max</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>mutation tasks:add</code></td>
                <td className="num">100</td>
                <td className="num">20 ms</td>
                <td className="num">4,780 req/s</td>
                <td className="num">91.6 us</td>
                <td className="num">158.2 us</td>
                <td className="num">379.5 us</td>
                <td className="num">1,012.8 us</td>
                <td className="num">1,174.7 us</td>
              </tr>
              <tr>
                <td><code>query tasks:list</code></td>
                <td className="num">100</td>
                <td className="num">13 ms</td>
                <td className="num">7,334 req/s</td>
                <td className="num">92.7 us</td>
                <td className="num">108.6 us</td>
                <td className="num">210.6 us</td>
                <td className="num">538.3 us</td>
                <td className="num">726.5 us</td>
              </tr>
              <tr>
                <td><code>query tasks:stats</code></td>
                <td className="num">100</td>
                <td className="num">15 ms</td>
                <td className="num">6,629 req/s</td>
                <td className="num">72.3 us</td>
                <td className="num">85.9 us</td>
                <td className="num">226.3 us</td>
                <td className="num">553.9 us</td>
                <td className="num">3,422.4 us</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 style={{ marginTop: 24 }}>Realtime WebSocket FFI Verification (<code>convex-rs 0.11.1</code>)</h3>
        <p className="sub">
          Verified live against <code>https://quirky-jaguar-837.convex.cloud</code> using <code>blood-convex-realtime</code> (7.6 MB statically linked Blood + Rust binary): <code>query</code>, <code>mutation</code>, and live WebSocket <code>subscribe tasks:list</code> received pushed realtime updates (<code>[event 1]</code> and <code>[event 2]</code>).
        </p>
      </section>

      <section className="section-card">
        <h2>Recent Blood Demos</h2>
        <p className="sub">
          Posts from the Blood community, with the demo or source when the author shared one.
        </p>
        <div className="demo-cards">
          <article className="demo-card">
            <h3>Hemoglobin browser</h3>
            <p>
              A web browser built from scratch in Blood, with no Chromium, WebKit, or Gecko. HTML, CSS, JavaScript, WebAssembly, layout, rendering, and networking are implemented in Blood. Linux for now, and still early.
            </p>
            <div className="demo-links">
              <a href="https://x.com/promptsson/status/2136504620117578214" target="_blank" rel="noopener noreferrer">X post</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>A million zombies in the browser</h3>
            <p>A browser demo of a million zombies, coded with Blood.</p>
            <div className="demo-links">
              <a href="https://x.com/webdevcody/status/2135598897875603802" target="_blank" rel="noopener noreferrer">X post</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>Browser mini-game</h3>
            <p>A mini-game you can play in the browser, written entirely in Blood.</p>
            <div className="demo-links">
              <a href="https://x.com/0x_tino/status/2135621672841433426" target="_blank" rel="noopener noreferrer">X post</a>
              <a href="https://blood-patch-six.tino-works.workers.dev/" target="_blank" rel="noopener noreferrer">Play</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>Fingerbeat heart rate reader</h3>
            <p>Pulse from a fingertip on a phone camera. The beat-finding math is Blood compiled to WebAssembly. The author says it is not for medical use.</p>
            <div className="demo-links">
              <a href="https://x.com/threebdev/status/2135770196275335511" target="_blank" rel="noopener noreferrer">X post</a>
              <a href="https://fingerbeat.threeb.dev" target="_blank" rel="noopener noreferrer">Try it</a>
              <a href="https://github.com/threebdev/fingerbeat" target="_blank" rel="noopener noreferrer">Code</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>Eda file browser</h3>
            <p>A Ranger-like terminal file browser written in Blood.</p>
            <div className="demo-links">
              <a href="https://x.com/aar0naut1/status/2135532239832416527" target="_blank" rel="noopener noreferrer">X post</a>
              <a href="https://github.com/ashaney/eda" target="_blank" rel="noopener noreferrer">Code</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>Siren diagram renderer</h3>
            <p>A Mermaid CLI rewrite in Blood that does not boot Chromium. The author reports a 2.32 MiB single binary.</p>
            <div className="demo-links">
              <a href="https://x.com/bilalbayram/status/2136560882268430788" target="_blank" rel="noopener noreferrer">X post</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>BloodHeroUI</h3>
            <p>Porabuild's HeroUI v3 design system built on Blood. The same 74 components run on macOS, Windows, Linux, and the web, with a live component gallery. Version 0.1.6, Apache-2.0, Blood 0.0.23.</p>
            <div className="demo-links">
              <a href="https://porabuild.com/bloodheroui" target="_blank" rel="noopener noreferrer">Demo</a>
              <a href="https://github.com/Porabuild/BloodHeroUI" target="_blank" rel="noopener noreferrer">GitHub</a>
            </div>
          </article>
          <article className="demo-card">
            <h3>KidOS</h3>
            <p>A read-only Debian OS for old laptops built for a two-year-old, booting into one fullscreen app written in Blood and C with five felt-and-paper games and a 30-minute play timer.</p>
            <div className="demo-links">
              <a href="https://github.com/mstaab16/kidos" target="_blank" rel="noopener noreferrer">GitHub</a>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
