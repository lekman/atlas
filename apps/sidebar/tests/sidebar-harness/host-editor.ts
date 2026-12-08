import type { Page } from "playwright";

/** Opens the page with `before` run ahead of the stand-in. */
export type Open = (before: string) => Promise<{ tab: Page; errors: string[] }>;

/**
 * VS Code's host, at one width: a task opens in an editor tab and the
 * sidebar stays on the worklist; when the editor refuses, the details open
 * in the sidebar after all.
 */
export async function checkHostEditor(
  open: Open,
  width: number,
  problems: string[],
): Promise<void> {
  const at = `${width}px host`;
  const { tab, errors } = await open("window.__host = {};");
  const task = tab.getByRole("button", {
    name: "Harness task for today",
    exact: true,
  });
  await task.click({ timeout: 5000 });
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
  await tab
    .waitForFunction(
      () => (window as unknown as { __opened?: string[] }).__opened?.length,
      undefined,
      { timeout: 5000 },
    )
    .catch(() => undefined);
  const opened = await tab.evaluate(
    () => (window as unknown as { __opened?: string[] }).__opened ?? [],
  );
  if (
    JSON.stringify(opened) !== JSON.stringify(["db:1"]) ||
    (await tab.getByRole("dialog").count()) !== 0 ||
    (await tab
      .getByRole("tab", { name: "Worklist" })
      .getAttribute("aria-selected")) !== "true"
  ) {
    problems.push(
      `${at}: a task does not open in the editor with the sidebar left on the worklist`,
    );
  }
  await tab.evaluate(() => {
    (window as unknown as { __hostRefuses: boolean }).__hostRefuses = true;
  });
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
  await task.click({ timeout: 5000 }).catch(() => undefined);
  const dialog = tab.getByRole("dialog", { name: "Harness task for today" });
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
    !(await dialog
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false))
  ) {
    problems.push(
      `${at}: a refused editor tab does not open the details in the sidebar`,
    );
  }
  for (const e of errors) problems.push(`${at}: ${e}`);
  await tab.close();
}
