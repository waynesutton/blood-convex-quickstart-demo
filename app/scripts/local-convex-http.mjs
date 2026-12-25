import http from "node:http";

const PORT = Number(process.env.PORT ?? 3210);
const HOST = process.env.HOST ?? "127.0.0.1";

/** @type {{ _id: string, text: string, isCompleted: boolean, createdAt: number }[]} */
let tasks = [];
let seq = 1;

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function dispatch(kind, path, args = {}) {
  if (kind === "query" && path === "tasks:list") {
    const cap = typeof args.limit === "number" ? args.limit : 50;
    const sorted = [...tasks].sort((a, b) => b.createdAt - a.createdAt).slice(0, cap);
    return { status: "success", value: sorted };
  }
  if (kind === "query" && path === "tasks:stats") {
    let completed = 0;
    for (const t of tasks) if (t.isCompleted) completed += 1;
    return {
      status: "success",
      value: { total: tasks.length, open: tasks.length - completed, completed },
    };
  }
  if (kind === "mutation" && path === "tasks:add") {
    const id = `task_${seq++}`;
    tasks.push({
      _id: id,
      text: String(args.text ?? ""),
      isCompleted: false,
      createdAt: Date.now(),
    });
    return { status: "success", value: { id } };
  }
  if (kind === "mutation" && path === "tasks:toggle") {
    const t = tasks.find((row) => row._id === args.id);
    if (!t) return { status: "error", errorMessage: "Task not found" };
    t.isCompleted = !t.isCompleted;
    return { status: "success", value: { id: t._id, isCompleted: t.isCompleted } };
  }
  if (kind === "mutation" && path === "tasks:remove") {
    tasks = tasks.filter((row) => row._id !== args.id);
    return { status: "success", value: { deleted: true } };
  }
  if (kind === "mutation" && path === "tasks:clearBench") {
    const prefix = String(args.prefix ?? "");
    const before = tasks.length;
    tasks = tasks.filter((row) => !row.text.startsWith(prefix));
    return { status: "success", value: { deleted: before - tasks.length } };
  }
  return { status: "error", errorMessage: `Unknown ${kind}: ${path}` };
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") {
      return json(res, 200, { ok: true, service: "blood-convex-demo-local" });
    }
    if (req.method === "POST" && (req.url === "/api/query" || req.url === "/api/mutation")) {
      const body = await readJson(req);
      const kind = req.url === "/api/query" ? "query" : "mutation";
      const result = dispatch(kind, body.path, body.args);
      return json(res, 200, result);
    }
    return json(res, 404, { status: "error", errorMessage: "Not found" });
  } catch (err) {
    return json(res, 400, { status: "error", errorMessage: String(err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Local Convex HTTP API listening at http://${HOST}:${PORT}`);
});
