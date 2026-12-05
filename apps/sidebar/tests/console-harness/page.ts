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

/** Whether a locator shows within `timeout` milliseconds. */
export const shows = (target: Locator, timeout = 5000): Promise<boolean> =>
  target
    .waitFor({ timeout })
    .then(() => true)
    .catch(() => false);

/** Clicks the back button a single pane shows, when there is one. */
export const backIfSingle = async (tab: Page): Promise<void> => {
  const back = tab.locator(".console-back");
  if (await back.isVisible().catch(() => false)) await back.click();
};

/** Opens a menu section by the start of its button's name. */
export const openSection = (tab: Page, name: string): Promise<void> =>
  tab
    .getByRole("button", { name: new RegExp(`^${name}`) })
    .first()
    .click();
