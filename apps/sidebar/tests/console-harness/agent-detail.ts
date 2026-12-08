import { join } from "node:path";

import { backIfSingle, type Check, shows } from "./page";

/**
 * An agent outside Herdr, open: its facts give the context it holds as one
 * line, and its messages show five to a page with the answered ones
 * hidden. A Done message opens to its detail; an open question opens Beam.
 */
export async function checkAgentDetail(
  { tab, at, problems }: Check,
  width: number,
): Promise<void> {
  // On one pane the detail hides the list; back returns to it.
  await backIfSingle(tab);
  await tab
    .getByRole("button", { name: /^Ops Desk/ })
    .first()
    .click();
  // The context is a line in the facts while the Live radial is off.
  const facts = tab.getByRole("region", { name: "Facts" });
  if (!(await shows(facts.getByText("93k of 200k", { exact: true }))))
    problems.push(`${at}: the agent's facts have no context line`);
  if (!(await shows(tab.getByText(/Done: the depot alerts/))))
    problems.push(`${at}: the agent's messages are missing`);
  if (process.env.SHOTS)
    await tab.screenshot({
      path: join(process.env.SHOTS, `agent-${width}.png`),
    });
  if (await tab.getByText("Keep the old queue a week?").isVisible())
    problems.push(`${at}: an answered question shows with the filter off`);
  // Five messages to a page; Older shows the rest.
  if (await tab.getByText("Older report 4", { exact: true }).isVisible())
    problems.push(`${at}: the messages show more than five at once`);
  await tab.getByRole("button", { name: "Older", exact: true }).click();
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
    !(await tab
      .getByText("Older report 4", { exact: true })
      .isVisible()
      .catch(() => false))
  )
    problems.push(`${at}: Older does not show the next messages`);
  await tab.getByRole("button", { name: "Newer", exact: true }).click();
  await tab.getByText(/Done: the depot alerts/).click();
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
    !(await tab
      .getByText(/checked each fired once/)
      .isVisible()
      .catch(() => false))
  )
    problems.push(`${at}: a Done message does not open to its detail`);
  await tab.getByText("Move the alerts tonight or tomorrow?").click();
  if (!(await shows(tab.getByRole("heading", { name: "Beam", level: 1 }))))
    problems.push(`${at}: an open question does not open Beam`);
}
