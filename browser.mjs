import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
let browser = await chromium.launch({
  channel: "chrome",
  // Vue 3D avec la carte graphique, même sans fenêtre visible.
  args: ["--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan"],
});
try {
  let page = await browser.newPage({ offline: true }),
    errors = [];
  page.setDefaultTimeout(10000);
  page.on("console", (m) => {
    if ((m.type() == "warning" || m.type() == "error") && !m.text().includes("GPU stall due to ReadPixels")) errors.push(m.text());
  });

  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  const click = (id) => page.click("#" + id),
    snap = async (name) => {
      for (let width of [1280, 1440]) {
        await page.setViewportSize({ width, height: (width * 5) / 8 });
        await page.waitForTimeout(430);
        await page.screenshot({ path: "results/" + name + width + ".png" });
      }
    };
  await page.goto(new URL("RESILIA.html", import.meta.url).href);
  await snap("accueil");
  await click("start");
  assert.equal(await page.locator("#labels button").count(), 9, "La vue 3D doit être active");
  await page.locator("#labels button").filter({ hasText: "Marché" }).click();
  await snap("commandement");
  let curer = page.locator("#orders button").filter({ hasText: "Curer" });
  await curer.click();
  await click("slot0");
  await curer.click();
  assert(
    await page
      .locator("#blocked button")
      .filter({ hasText: "Curer" })
      .isDisabled(),
  );
  await click("go");
  assert.match(await page.innerText("#metrics"), /1165/);
  await click("speed");
  await click("speed");
  await click("auto");
  await page.waitForTimeout(1400);
  await click("auto");
  await page.reload();
  await click("resume");
  assert.match(await page.innerText("#metrics"), /TOUR 2 \//i);
  await page.waitForSelector('#advice:has-text("Pourquoi")');
  await click("advice");
  await snap("conseil");
  await click("keep");
  for (let i = 2; i < 48; i++) {
    await page.waitForTimeout(200);
    await click("go");
    if (i == 14) await snap("crue");
  }
  await page.waitForSelector("#again");
  await snap("bilan");
  let downloaded = page.waitForEvent("download");
  await click("export");
  let file = await (await downloaded).path();
  let viewer = await browser.newPage({ offline: true });
  await viewer.goto(new URL("Relecture.html", import.meta.url).href);
  await viewer.setInputFiles("#file", file);
  await viewer.waitForSelector("i.active");
  assert.match(await viewer.innerText("#order"), /Curer/);
  await viewer.locator("#cursor").press("End");
  assert.match(await viewer.innerText("#info"), /Tour 48/);
  await viewer.close();
  await click("again");
  await click("home");
  await click("demo");
  await page.waitForSelector('#advice:has-text("Pourquoi")');
  await click("go");
  await click("what");
  await page.waitForSelector("#cursor");
  await click("back");
  await click("home");
  await page.selectOption("#mode", { label: "Démo STI" });
  await click("start");
  assert.match(await page.innerText("dialog"), /SYNTHÉTIQUE/);
  await click("hint");
  await page.locator("dialog button").getByText("5", { exact: true }).click();
  assert.match(await page.innerText("dialog"), /Exercice libre/);
  await click("back");
  await click("home");
  await page.selectOption("#mode", { label: "Académie" });
  await click("start");
  await page.locator("dialog button").getByText("5", { exact: true }).click();
  assert.match(await page.innerText("dialog"), /0.699512/);
  await page.waitForTimeout(200);
  await page.reload();
  await page.selectOption("#mode", { label: "Académie" });
  await click("start");
  await click("skip");
  await click("profile");
  assert.match(await page.innerText("dialog"), /1 essais/);
  await click("back");
  await click("home");
  let measures = [];
  for (let mission of "ABCDEFGHX") {
    await page.selectOption("#mission", mission);
    if ("BG".includes(mission)) await page.check("#variant");
    let start = performance.now();
    await click("start");
    await page.waitForFunction(() =>
      document.getElementById("advice")?.textContent.includes("Pourquoi"),
    );
    let elapsed = performance.now() - start;
    await click("advice");
    let report = await page.innerText("dialog");
    measures.push({ mission, elapsed, report });
    await click("take");
    await page.keyboard.press("Escape");
    assert.match(await page.innerText("#slot0"), /libre/);
    await page.waitForTimeout(250);
    await click("go");
    assert.match(await page.innerText("#metrics"), /TOUR 1 \//i);
    await click("home");
  }
  await page.selectOption("#mode", { label: "Bac à sable" });
  await page.fill("#mix", "AG");
  await page.fill("#money", "333");
  await click("start");
  assert.match(await page.innerText("#metrics"), /333/);
  await click("grid");
  await click("plus");
  await click("reset");
  await page.selectOption("#layer", "Risque");
  await click("home");
  await page.selectOption("#mode", { label: "Défi" });
  await click("start");
  for (let n = 0; n < 48; n++) {
    await page.waitForTimeout(205);
    await click("go");
  }
  assert.match(await page.innerText("aside"), /Glouton/);
  assert.deepEqual(errors, []);
  writeFileSync(
    "results/browser.json",
    JSON.stringify(
      { browser: browser.version(), offline: true, errors, measures },
      null,
      2,
    ),
  );
  console.log(
    "Chrome hors ligne OK · A complète, B–H, X, relecture, Académie, bac à sable, Défi complet",
  );
} finally {
  await browser.close();
}
