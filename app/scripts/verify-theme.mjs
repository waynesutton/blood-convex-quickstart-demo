import { chromium } from "playwright-core";

const URL = "https://quirky-jaguar-837.convex.site";
const OUT = new URL("../../screenshots-live", import.meta.url).pathname;
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const consoleErrors = [];
const pageErrors = [];

function watch(page) {
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => pageErrors.push(String(e)));
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page);
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForSelector(".reset-timer");
  const defaultTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const text = await page.evaluate(() => getComputedStyle(document.body).color);
  const timerText = await page.locator(".reset-timer").innerText();
  const first = await page.locator(".reset-time").innerText();
  await page.waitForTimeout(1600);
  const second = await page.locator(".reset-time").innerText();
  const demos = await page.locator("h2", { hasText: "Recent Blood Demos on X" }).count();
  const banner = await page.locator(".alpha-banner").innerText();
  await page.screenshot({ path: OUT + "/blood-desktop.png", fullPage: false });
  await page.screenshot({ path: OUT + "/demo-timer-desktop.png", fullPage: false });

  await page.click("button.theme-toggle");
  await page.waitForTimeout(300);
  const lightTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const lightText = await page.evaluate(() => getComputedStyle(document.body).color);
  const stored = await page.evaluate(() => localStorage.getItem("blood-convex-theme"));
  await page.screenshot({ path: OUT + "/light-desktop.png", fullPage: false });

  await page.reload({ waitUntil: "networkidle" });
  const persisted = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));

  await page.click("button.theme-toggle");
  const backToBlood = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  await ctx.close();

  const m = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await m.newPage();
  watch(mp);
  await mp.goto(URL, { waitUntil: "networkidle" });
  await mp.evaluate(() => localStorage.removeItem("blood-convex-theme"));
  await mp.reload({ waitUntil: "networkidle" });
  await mp.waitForSelector(".reset-timer");
  const mobileTheme = await mp.evaluate(() => document.documentElement.getAttribute("data-theme"));
  await mp.screenshot({ path: OUT + "/blood-mobile.png", fullPage: false });
  await m.close();

  const toSec = (s) => { const [a, b] = s.split(":").map(Number); return a * 60 + b; };
  console.log(JSON.stringify({
    defaultTheme, bg, text, timerText, first, second,
    tickedDown: toSec(second) < toSec(first),
    demosSection: demos,
    banner: banner.replace(/\s+/g, " ").slice(0, 120),
    lightTheme, lightBg, lightText, stored, persisted, backToBlood, mobileTheme,
    consoleErrors, pageErrors,
  }, null, 2));
} finally {
  await browser.close();
}
