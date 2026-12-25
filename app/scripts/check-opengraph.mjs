import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
await page.goto("https://www.opengraph.to/u/quirky-jaguar-837.convex.site", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(4000);
const rescan = page.locator("button", { hasText: "Rescan" });
if (await rescan.count()) {
  await rescan.first().click();
  await page.waitForTimeout(10000);
}
const text = await page.locator("body").innerText();
const score = text.match(/(\d+)\s*\/100/);
console.log("score", score ? score[1] : "not found");
const analysisStart = text.indexOf("Analysis");
console.log(text.slice(analysisStart, analysisStart + 1800));
await page.screenshot({ path: new URL("../../screenshots-live/opengraph-to-score.png", import.meta.url).pathname, fullPage: false });

const site = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleErrors = [];
const pageErrors = [];
site.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
site.on("pageerror", (e) => pageErrors.push(String(e)));
await site.goto("https://quirky-jaguar-837.convex.site/", { waitUntil: "networkidle" });
await site.waitForSelector("h1");
const h1s = await site.locator("h1").allInnerTexts();
console.log("live h1s", JSON.stringify(h1s));
console.log("consoleErrors", consoleErrors.length, consoleErrors);
console.log("pageErrors", pageErrors.length, pageErrors);
await browser.close();
