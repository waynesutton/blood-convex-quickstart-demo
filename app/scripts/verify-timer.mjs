import { chromium } from "playwright-core";

const URL = "https://quirky-jaguar-837.convex.site";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const consoleErrors = [];
const pageErrors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForSelector(".reset-timer");
  const timerText = await page.locator(".reset-timer").innerText();
  const first = await page.locator(".reset-time").innerText();
  await page.waitForTimeout(1600);
  const second = await page.locator(".reset-time").innerText();
  const toSec = (s) => { const [m, x] = s.split(":").map(Number); return m * 60 + x; };
  const expected = Math.ceil((3_600_000 - (Date.now() % 3_600_000)) / 1000);
  await page.screenshot({ path: new URL("../../screenshots-live/demo-timer-desktop.png", import.meta.url).pathname });
  const body = await page.locator("body").innerText();
  const emoji = /\p{Extended_Pictographic}/u.test(body);
  console.log(JSON.stringify({ timerText, first, second, tickedDown: toSec(second) < toSec(first) || (toSec(first) === 0), expectedRemainingSec: expected, emojiInBody: emoji, consoleErrors, pageErrors }, null, 2));
} finally {
  await browser.close();
}
