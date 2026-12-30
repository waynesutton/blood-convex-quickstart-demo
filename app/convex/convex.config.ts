import { defineApp } from "convex/server";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import mcp from "@convex-dev/mcp/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";

// The app owns root HTTP routing so /mcp can sit beside the static site.
// Static files are served by registerStaticRoutes in http.ts.
const app = defineApp();
app.use(staticHosting);
app.use(mcp);
app.use(rateLimiter);

export default app;
