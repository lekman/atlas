import { type Check, callsOf, openSection, shows } from "./page";

/**
 * Radar: a long meeting place never makes the list wider than the pane;
 * Tickets lists a ticket that is not yet a task, Plan with Commander
 * reaches `commander_plan`, and the filter shows tickets that are tasks.
 */
export async function checkRadar({ tab, at, problems }: Check): Promise<void> {
  await openSection(tab, "Radar");
  // A long meeting location never makes the list wider than the pane.
  await tab
    .getByText("Harness long-place meeting")
    .waitFor({ timeout: 5000 })
    .catch(() => undefined);
  const wide = await tab.evaluate(() =>
    [...document.querySelectorAll(".console-pane, .console-radar")].some(
      (el) => el.scrollWidth > el.clientWidth + 1,
    ),
  );
  if (wide) problems.push(`${at}: a Radar meeting is wider than the pane`);
  // Radar opens on Meetings; tickets are the second view.
  await tab.getByRole("button", { name: "Tickets", exact: true }).click();
  if (!(await shows(tab.getByText("Harness board item", { exact: true })))) {
    problems.push(`${at}: Radar shows no ticket`);
    return;
  }
  await tab
    .getByRole("button", { name: /^Actions for KF-9/ })
    .first()
    .click();
  await tab.getByRole("menuitem", { name: "Plan with Commander" }).click();
  await tab.waitForTimeout(200);
  const planned = (await callsOf(tab)).some(
    (c) => c.tool === "commander_plan" && /KF-9/.test(JSON.stringify(c.args)),
  );
  if (!planned)
    problems.push(`${at}: Plan with Commander did not reach commander_plan`);
  // The filter shows the tickets that are already tasks.
  await tab
    .getByRole("button", { name: /^Filter for the ticket list/ })
    .click();
  await tab
    .getByRole("menuitemcheckbox", { name: /Show tickets that are tasks/ })
    .click();
  if (
    !(await shows(
      tab.getByText("Harness board item with a task", { exact: true }),
      3000,
    ))
  )
    problems.push(`${at}: the filter does not show tickets that are tasks`);
}
