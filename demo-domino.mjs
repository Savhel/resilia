// Joue la mission Effet domino avec de vrais clics : échec (attendre) ou victoire (docs/presentation.md).
import { chromium } from "playwright";
const [kind, dir] = process.argv.slice(2);
const plan = {
  4: [["Gare", "Collecter"], ["Marché", "Collecter"]],
  5: [["Marché", "Évacuer → École"], ["Centre", "Collecter"]],
  6: [["Marché", "Pomper"], ["Bas-fond", "Pomper"]],
  7: [["Rive", "Pomper"]],
  9: [["Plateau", "Livrer"], ["Marché", "Évacuer → École"]],
  10: [["Marché", "Pomper"], ["Centre", "Collecter"]],
  11: [["Marché", "Collecter"]],
  12: [["Bas-fond", "Pomper"], ["Rive", "Pomper"]],
  13: [["Bas-fond", "Livrer"]],
  16: [["Marché", "Secourir"], ["Marché", "Évacuer → École"]],
};
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan"] });
const size = { width: 1280, height: 800 }, context = await browser.newContext({ offline: true, viewport: size, recordVideo: { dir, size } }), page = await context.newPage();
page.setDefaultTimeout(6000);
const metrics = async () => (await page.innerText("#metrics")).replace(/\s+/g, " ");
try {
  await page.goto(new URL("RESILIA.html", import.meta.url).href);
  await page.click("#demo");
  await page.waitForTimeout(1500);
  for (let t = 4; t < 48; t++) {
    for (const [place, order] of (kind === "victoire" && plan[t]) || []) {
      await page.evaluate((name) => [...document.querySelectorAll("#labels button")].find((b) => b.querySelector("span").textContent === name).click(), place);
      await page.locator("#orders button").filter({ hasText: order }).first().click();
      await page.waitForTimeout(350);
    }
    await page.click("#go");
    await page.waitForTimeout(t < 20 ? 700 : 330);
    if (t % 6 === 0) console.log(kind, await metrics());
    if (t === 23) await page.screenshot({ path: `results/domino-${kind}-12h.png` });
  }
  await page.waitForSelector("#again");
  await page.waitForTimeout(1500);
  console.log(kind, "BILAN", (await page.innerText("aside")).replace(/\s+/g, " ").slice(0, 500));
  await page.screenshot({ path: `results/domino-${kind}-bilan.png` });
} finally {
  await context.close();
  await browser.close();
}
