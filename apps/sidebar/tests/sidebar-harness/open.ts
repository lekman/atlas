import type { Browser, Page } from "playwright";

/**
 * Opens the page at one width, with no network and every console error and
 * page error collected. The time zone is the example config's home one, so
 * wall-clock meetings read as written.
 */
export async function openTab(
  browser: Browser,
  page: string,
  width: number,
): Promise<{ tab: Page; errors: string[] }> {
  const tab = await browser.newPage({
    viewport: { width, height: 900 },
    timezoneId: "Europe/London",
  });
  // No network at all: any request the page makes fails and is reported.
  await tab.route("**/*", (route) => route.abort());
  const errors: string[] = [];
  tab.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  tab.on("pageerror", (e) => errors.push(e.message));
  await tab.setContent(page, { waitUntil: "load" });
  return { tab, errors };
}
