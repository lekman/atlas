import type { Locator, Page } from "playwright";

/** The tool calls the stand-in `window.claude` recorded, in order. */
export type Calls = Array<{
  server: string;
  tool: string;
  args: Record<string, unknown>;
}>;

/** One size's run: the page, its name in a problem, and the list problems go to. */
export interface Check {
  tab: Page;
  at: string;
  problems: string[];
}

/** The tool calls the page has made so far. */
export const callsOf = async (tab: Page): Promise<Calls> =>
  (await tab.evaluate(
    () => (window as unknown as { __calls?: Calls }).__calls ?? [],
  )) as Calls;

/** Whether the page makes a call that matches within `timeout` milliseconds. */
export const callArrives = async (
  tab: Page,
  match: (call: Calls[number]) => boolean,
  timeout = 3000,
): Promise<boolean> => {
  const end = Date.now() + timeout;
  for (;;) {
    if ((await callsOf(tab)).some(match)) return true;
    if (Date.now() >= end) return false;
    await tab.waitForTimeout(100);
  }
};

/** Whether a locator shows within `timeout` milliseconds. */
export const shows = (target: Locator, timeout = 5000): Promise<boolean> =>
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
  target
    .waitFor({ timeout })
    .then(() => true)
    .catch(() => false);

/** Clicks the back button a single pane shows, when there is one. */
export const backIfSingle = async (tab: Page): Promise<void> => {
  const back = tab.locator(".console-back");
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
  if (await back.isVisible().catch(() => false)) await back.click();
};

/** Opens a menu section by the start of its button's name. */
export const openSection = (tab: Page, name: string): Promise<void> =>
  tab
    .getByRole("button", { name: new RegExp(`^${name}`) })
    .first()
    .click();
