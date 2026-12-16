/**
 * Pictures of the car drawing, for checking it by eye: the whole car, every close-up, and the
 * blueprint parts zoomed in far enough to see whether lines meet.
 *
 * Run in frontend/: `node scripts/car-shots.mjs [folder]`
 * In a Claude chat, set CHROME to the browser there, for example CHROME=/usr/bin/google-chrome.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const out = resolve(process.argv[2] ?? "car-shots");
mkdirSync(out, { recursive: true });
const page = join(out, "page.html");
execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/car-preview.ts", page], { stdio: "inherit" });

// name: view, then the area to show in millimetres (x, y, width, height)
const ZOOMS = {
  "zoom-engine-cover": ["carSide", "1470 -1010 1640 1050"],
  "zoom-battery-motor": ["carSide", "1480 -410 840 450"],
  "zoom-engine": ["carSide", "2190 -540 660 550"],
  "zoom-turbo-exhaust": ["carSide", "2620 -520 480 400"],
  "zoom-tank-duct": ["carSide", "1800 -1000 1060 680"],
  "zoom-radiator": ["carSide", "1500 -600 560 560"],
  "zoom-cooler": ["carSide", "1940 -860 920 480"],
  "zoom-gearbox": ["carSide", "2640 -620 540 620"],
  "zoom-rear-wing": ["carSide", "3500 -960 700 760"],
  "zoom-rear-actuator": ["carSide", "3560 -950 500 260"],
  "zoom-front-wing": ["carSide", "-1080 -400 740 340"],
};

const browser = await chromium.launch({ executablePath: process.env.CHROME, args: process.env.CHROME ? ["--no-sandbox"] : [] });
try {
  const tab = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  tab.on("pageerror", (e) => console.log("page error:", e.message));
  await tab.goto(pathToFileURL(page).href);
  for (const state of ["see-through", "grey"]) {
    if (state === "grey") { await tab.click("#see"); await tab.waitForTimeout(400); }
    for (const [i, figure] of (await tab.$$("figure")).entries()) await figure.screenshot({ path: join(out, `${state}-${i}.png`) });
  }
  for (const [name, [view, box]] of Object.entries(ZOOMS)) {
    await tab.evaluate(([view, box]) => {
      document.querySelector("#zoom")?.remove();
      const d = document.createElement("div");
      d.id = "zoom"; d.className = "car see close";
      d.style.cssText = "position:fixed;inset:0;background:#14171d;z-index:99";
      d.innerHTML = `<svg viewBox="${box}" style="width:100%;height:100%"><use href="#${view}"/></svg>`;
      document.body.append(d);
    }, [view, box]);
    await tab.screenshot({ path: join(out, `${name}.png`) });
  }
  // Straight mode: the flaps and their levers must stay inside the windows too.
  for (const [name, box] of [["straight-rear", ZOOMS["zoom-rear-actuator"][1]], ["straight-front", ZOOMS["zoom-front-wing"][1]]]) {
    await tab.evaluate((box) => { document.getElementById("straight").click(); document.querySelector("#zoom svg").setAttribute("viewBox", box); }, box);
    await tab.waitForTimeout(700);
    await tab.screenshot({ path: join(out, `${name}.png`) });
  }
  const phone = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  await phone.goto(pathToFileURL(page).href);
  console.log("sideways scroll on a phone (should be 0):", await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await phone.screenshot({ path: join(out, "phone.png"), fullPage: true });
} finally {
  await browser.close();
}
console.log(out);
