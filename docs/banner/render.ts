// Draws banner.html and saves it as the README's banner.
// Run from the repository root: bun docs/banner/render.ts
import { chromium } from "playwright";

const folder = import.meta.dir;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 740 } });
await page.goto(new URL("banner.html", import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({
  path: `${folder}/../images/atlas-banner.jpg`,
  type: "jpeg",
  quality: 80,
});
await browser.close();
