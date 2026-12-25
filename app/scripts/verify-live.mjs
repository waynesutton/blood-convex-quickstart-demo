import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

// Reuse playwright installed on the box (or local)
const require = createRequire(import.meta.url);
let playwright;
for (const candidate of [
  "playwright-core",
  "playwright",
]) {
  try {
    playwright = require(candidate);
    break;
  } catch {}
}
if (!playwright) {
  throw new Error("Playwright not found");
}

const URL = process.env.SITE_URL || "https://quirky-jaguar-837.convex.site";
const OUT = new URL("../../screenshots-live", import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const browser = await playwright.chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ["--no-sandbox"],
});

const consoleErrors = [];
const pageErrors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));

  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForSelector("h1");
  // Wait for Convex realtime stats to load
  await page.waitForFunction(() => {
    const vals = Array.from(document.querySelectorAll(".stat-val")).map((el) => el.textContent?.trim());
    return vals.length === 3 && vals.every((v) => v !== "--");
  }, { timeout: 15000 });

  await page.screenshot({ path: path.join(OUT, "home-desktop.png"), fullPage: false });

  // Test interactive task add + toggle + remove
  const taskLabel = "Playwright live verification task";
  await page.fill(".task-input", taskLabel);
  await page.click('button[type="submit"]');
  await page.waitForFunction((txt) => document.body.innerText.includes(txt), taskLabel, { timeout: 10000 });
  // Toggle it
  await page.click('button[aria-label="Mark completed"]');
  await page.waitForSelector(".task-text.done", { timeout: 10000 });
  // Delete it
  await page.click('button[aria-label="Delete task"]');
  await page.waitForFunction((txt) => !document.body.innerText.includes(txt), taskLabel, { timeout: 10000 });

  // Run 10-iter live browser benchmark
  await page.click('button:has-text("Run Live Benchmark")');
  await page.waitForFunction(() => document.body.innerText.includes("Completed 30 live requests"), { timeout: 45000 });
  await page.locator('h2:has-text("Live Browser Performance Tester")').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, "demo-desktop.png"), fullPage: false });

  // Test Quickstart, Docs & FFI, Resources tabs
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('button.nav-tab:has-text("Quickstart")');
  await page.waitForSelector(".doc-body h1");
  await page.waitForSelector(".copy-btn");
  await page.screenshot({ path: path.join(OUT, "docs-desktop.png"), fullPage: false });

  await page.click('button.nav-tab:has-text("Docs & FFI")');
  await page.waitForFunction(() => document.body.innerText.includes("npx convex insights"));

  await page.click('button.nav-tab:has-text("Resources")');
  await page.waitForFunction(() => document.body.innerText.includes("docs.convex.dev/llms.txt"));

  await ctx.close();

  // Mobile screenshot
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mCtx.newPage();
  mPage.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  mPage.on("pageerror", (err) => pageErrors.push(String(err)));
  await mPage.goto(URL, { waitUntil: "networkidle" });
  await mPage.waitForFunction(() => {
    const vals = Array.from(document.querySelectorAll(".stat-val")).map((el) => el.textContent?.trim());
    return vals.length === 3 && vals.every((v) => v !== "--");
  }, { timeout: 15000 });
  await mPage.screenshot({ path: path.join(OUT, "home-mobile.png"), fullPage: false });
  await mCtx.close();

  console.log("VERIFICATION_OK");
  console.log("consoleErrors:", consoleErrors.length);
  console.log("pageErrors:", pageErrors.length);
  if (consoleErrors.length) console.log("consoleErrors detail:", consoleErrors);
  if (pageErrors.length) console.log("pageErrors detail:", pageErrors);
  if (consoleErrors.length > 0 || pageErrors.length > 0) process.exit(1);
} finally {
  await browser.close();
}
