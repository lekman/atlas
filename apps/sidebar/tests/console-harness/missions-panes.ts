import { type Check, callArrives, openSection, shows } from "./page";

/**
 * Missions' other panes: on Meetings a meeting with a long place, picked,
 * never makes Missions wider than its pane; Tickets shows a ticket that
 * is not yet a task and one that is, and Plan reaches `commander_plan`.
 * The check ends back on the task list.
 */
export async function checkMissionsPanes({
  tab,
  at,
  problems,
}: Check): Promise<void> {
  await openSection(tab, "Missions");
  // On a phone an open task covers the list, and the switch with it.
  const panes = tab.getByRole("group", { name: "Missions pane" });
  if (!(await shows(panes, 1000)))
    await tab.getByRole("button", { name: "Back" }).first().click();
  if (
    !(await shows(panes.getByRole("button", { name: "Tasks", pressed: true })))
  )
    problems.push(`${at}: Missions does not open on its tasks`);
  await panes.getByRole("button", { name: "Meetings" }).click();
  const meeting = tab.getByRole("button", {
    name: /Harness long-place meeting/,
  });
  if (await shows(meeting)) await meeting.first().click();
  else problems.push(`${at}: the Meetings pane shows no meeting`);
  const wide = await tab.evaluate(() =>
    [...document.querySelectorAll(".console-pane, .console-missions")].some(
      (el) => el.scrollWidth > el.clientWidth + 1,
    ),
  );
  if (wide)
    problems.push(`${at}: a meeting on Missions is wider than the pane`);
  await panes.getByRole("button", { name: "Tickets" }).click();
  if (!(await shows(tab.getByText("Harness board item", { exact: true })))) {
    problems.push(`${at}: the Tickets pane shows no ticket`);
    await panes.getByRole("button", { name: "Tasks" }).click();
    return;
  }
  if (
    !(await shows(
      tab.getByText("Harness board item with a task", { exact: true }),
      3000,
    ))
  )
    problems.push(`${at}: the board does not show a ticket that is a task`);
  await tab
    .getByRole("button", { name: /^Plan KF-9/ })
    .first()
    .click();
  const planned = await callArrives(
    tab,
    (c) => c.tool === "commander_plan" && /KF-9/.test(JSON.stringify(c.args)),
  );
  if (!planned) problems.push(`${at}: Plan did not reach commander_plan`);
  await panes.getByRole("button", { name: "Tasks" }).click();
}
