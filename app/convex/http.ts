import { httpRouter } from "convex/server";
import { registerStaticRoutes } from "@convex-dev/static-hosting";
import { httpAction } from "./_generated/server";
import { components } from "./_generated/api";
import { internal } from "./_generated/api";
import { renderLlmsFullTxt, renderLlmsTxt } from "./llmsText";
import { submitHttp } from "./submissions";

const http = httpRouter();

http.route({
  path: "/api/health",
  method: "GET",
  handler: httpAction(async () => {
    return new Response(
      JSON.stringify({ ok: true, service: "blood-convex-demo" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  }),
});

const textHeaders = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "public, max-age=60",
};

http.route({
  path: "/llms.txt",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const entries = await ctx.runQuery(internal.catalog.allInternal, {});
    return new Response(renderLlmsTxt(entries), { status: 200, headers: textHeaders });
  }),
});

http.route({
  path: "/llms-full.txt",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const entries = await ctx.runQuery(internal.catalog.allInternal, {});
    return new Response(renderLlmsFullTxt(entries), { status: 200, headers: textHeaders });
  }),
});

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=60",
};

http.route({
  path: "/catalog.json",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const catalog = await ctx.runQuery(internal.catalog.publicJson, {});
    const body = { ...catalog, updated_at: new Date(Date.now()).toISOString() };
    return new Response(JSON.stringify(body, null, 2), { status: 200, headers: jsonHeaders });
  }),
});

http.route({
  path: "/catalog.json",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, {
      status: 204,
      headers: {
        ...jsonHeaders,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
      },
    });
  }),
});

http.route({ path: "/api/submit", method: "POST", handler: submitHttp });

// Static site catch-all. Exact routes above take precedence.
registerStaticRoutes(http, components.staticHosting);

export default http;
