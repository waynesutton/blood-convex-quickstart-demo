// Renders the bloodbath Open Graph image and icons with Playwright.
// Usage (from app/): node scripts/render-og.mjs
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const catalog = readFileSync(here("../src/catalog.ts"), "utf8");
const entries = catalog.split(/\n  \{\n/).slice(1);
const total = (catalog.match(/^    name: /gm) ?? []).length;
const official = (catalog.match(/^    source: "Official"/gm) ?? []).length;
const fresh = (catalog.match(/^    isNew: true/gm) ?? []).length;
void entries;

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto("file://" + here("./og-source.html"));
await page.evaluate(([t, o, f]) => {
  document.getElementById("total").textContent = String(t);
  document.getElementById("official").textContent = String(o);
  document.getElementById("community").textContent = String(t - o);
  document.getElementById("fresh").textContent = String(f);
}, [total, official, fresh]);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const boxes = await page.evaluate(() =>
  [...document.querySelectorAll(".wordmark, .tagline, .counts, .foot")].map((el) => {
    const b = el.getBoundingClientRect();
    return [el.className, Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)].join(" ");
  }),
);
console.log(boxes.join("\n"));
await page.screenshot({ path: here("../public/og.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });

// Icons: the blood drop emoji on matte black, matching the site logo.
const iconSvg = readFileSync(here("../public/favicon.svg"), "utf8");
for (const [size, file] of [[32, "favicon-32.png"], [180, "apple-touch-icon.png"], [192, "icon-192.png"], [512, "icon-512.png"]]) {
  const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(iconSvg).toString("base64")}" width="${size}" height="${size}"></body></html>`);
  await p.screenshot({ path: here("../public/" + file), omitBackground: true });
  await p.close();
}
await browser.close();

// favicon.ico with the 32px PNG embedded.
const png = readFileSync(here("../public/favicon-32.png"));
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt8(0, 8); header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
writeFileSync(here("../public/favicon.ico"), Buffer.concat([header, png]));
console.log("counts", { total, official, community: total - official, fresh });
