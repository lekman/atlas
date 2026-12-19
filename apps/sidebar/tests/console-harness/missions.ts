// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { join } from "node:path";

import { type Check, shows } from "./page";

/** The layout each size should take, by the console's `data-layout`. */
export type Layout = "single" | "split" | "wide";

/**
 * Missions as it opens: the layout, today's task and a Live relay; then
 * Move on the second task, and the first task's detail with its details
 * page (cut at its start until Read more, except whole on a full page), its
 * pull request, and no Done
 * or Plan button.
 */
export async function checkMissions(
  { tab, at, problems }: Check,
  size: { width: number; layout: Layout },
): Promise<void> {
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
  const layout = await tab
    .locator(".atlas-console")
    .getAttribute("data-layout", { timeout: 5000 })
    .catch(() => null);
  if (layout !== size.layout)
    problems.push(`${at}: layout is ${layout}, expected ${size.layout}`);
  const task = tab
    .getByRole("button", { name: /Harness task for today/ })
    .first();
  if (!(await shows(task))) problems.push(`${at}: today's task is not shown`);
  const relay = await tab.getByRole("status").textContent();
  if (relay?.trim() !== "Live")
    problems.push(`${at}: the relay says "${relay}", not Live`);
  if (process.env.SHOTS)
    await tab.screenshot({
      path: join(process.env.SHOTS, `console-${size.width}.png`),
    });

  await tab
    .getByRole("button", { name: "Actions for Harness second task" })
    .click();
  await tab.getByRole("menuitem", { name: "Move to Tomorrow" }).click();
  await task.click();
  const detail = tab.getByRole("group", { name: "Task actions" });
  if (!(await shows(tab.getByRole("region", { name: "Details" }))))
    problems.push(`${at}: the task detail has no details page section`);
  // On a phone and in the sidebar the page opens at its start and Read more
  // shows the rest; a full page shows it whole, with no Read more.
  const readMore = tab.getByRole("button", { name: "Read more" });
  if (size.layout === "wide") {
    if (await readMore.isVisible())
      problems.push(`${at}: a full page still offers Read more`);
  } else if (!(await shows(readMore)))
    problems.push(`${at}: a long details page has no Read more`);
  else if (await tab.getByText("Harness heading").isVisible())
    problems.push(
      `${at}: the details page shows past its start before Read more`,
    );
  else await readMore.click();
  if (!(await shows(tab.getByText("Harness heading"))))
    problems.push(`${at}: the details page body is not shown`);
  if (process.env.SHOTS)
    await tab.screenshot({
      path: join(process.env.SHOTS, `task-${size.width}.png`),
    });
  if (!(await shows(tab.getByText("Harness pull request"))))
    problems.push(`${at}: the task's pull request is not shown`);
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
    await detail
      .getByRole("button", { name: "Done", exact: true })
      .isVisible()
      .catch(() => false)
  )
    problems.push(`${at}: Done is still a button in the task actions`);
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
    await tab
      .getByRole("button", { name: "Plan", exact: true })
      .isVisible()
      .catch(() => false)
  )
    problems.push(`${at}: Plan shows on a task that has a details page`);
}
