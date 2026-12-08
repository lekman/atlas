import type { Open } from "./host-editor";

/**
 * A details tab: one task, its title as the page's, and nothing of the
 * sidebar. For a task the worklist lacks it says so, and shows the task
 * once the worklist has it.
 */
export async function checkHostDetails(
  open: Open,
  width: number,
  problems: string[],
): Promise<void> {
  const at = `${width}px details tab`;
  const { tab, errors } = await open(
    'window.__host = { mode: { view: "details", ref: "db:1" } };',
  );
  const heading = tab.getByRole("heading", {
    level: 1,
    name: "Harness task for today",
  });
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
    !(await heading
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false))
  ) {
    problems.push(`${at}: the task is not the page`);
  }
  if (
    !(await tab
      .getByRole("main")
      .getByRole("heading", { name: "Harness heading" })
      .isVisible())
  ) {
    problems.push(`${at}: the details page does not show`);
  }
  if ((await tab.title()) !== "Harness task for today") {
    problems.push(`${at}: the document title is "${await tab.title()}"`);
  }
  if (
    (await tab.getByRole("tab").count()) !== 0 ||
    (await tab.getByRole("button", { name: "Back to Atlas" }).count()) !== 0 ||
    (await tab.getByText("Waiting on you").count()) !== 0
  ) {
    problems.push(`${at}: it shows tabs, Back or the worklist`);
  }
  await tab.keyboard.press("Escape");
  if (!(await heading.isVisible())) {
    problems.push(`${at}: Escape closes the page`);
  }
  for (const e of errors) problems.push(`${at}: ${e}`);
  await tab.close();
}
