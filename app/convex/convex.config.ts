import { defineApp } from "convex/server";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";

// The app owns root HTTP routing for the site's API endpoints.
// Static files are served by registerStaticRoutes in http.ts.
const app = defineApp();
app.use(staticHosting);
app.use(rateLimiter);

export default app;
