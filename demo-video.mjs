// Vidéo de secours : suit docs/demo.md dans Chrome hors ligne.
import { chromium } from "playwright";
const [dir] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan"] });
const size = { width: 1280, height: 800 };
const context = await browser.newContext({ offline: true, viewport: size, recordVideo: { dir, size } });
const page = await context.newPage();
page.setDefaultTimeout(10000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const wait = (s) => page.waitForTimeout(s * 1000), click = (id) => page.click("#" + id);
const ready = () => page.waitForFunction(() => document.getElementById("advice")?.textContent.includes("Pourquoi"));
try {
  await page.goto(new URL("RESILIA.html", import.meta.url).href);
  await wait(4);
  await click("chainDemo"); await wait(2);
  await page.mouse.move(560, 560);
  for (let k = 0; k < 7; k++) { await page.mouse.wheel(0, -200); await page.waitForTimeout(160); }
  await wait(3);
  const order = (name) => page.locator("#orders button").filter({ hasText: name }).first();
  await order("Collecter").hover(); await wait(1.5);
  await order("Collecter").click(); await wait(1);
  await order("Éteindre").click(); await wait(1.5);
  for (let k = 0; k < 7; k++) { await click("go"); await wait(1.8); }
  await page.screenshot({ path: "results/demo-3d.png" });
  await click("home"); await wait(1);
  await click("demo"); await ready(); await wait(3);
  await click("advice"); await wait(6);
  await page.screenshot({ path: "results/demo-conseil.png" });
  await page.locator("#keep").click(); await wait(1);
  await click("go"); await wait(3);
  await click("what"); await page.waitForSelector("#cursor"); await wait(3);
  await page.locator("#cursor").press("End"); await wait(5);
  await page.screenshot({ path: "results/demo-et-si.png" });
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await context.close();
  await browser.close();
}
