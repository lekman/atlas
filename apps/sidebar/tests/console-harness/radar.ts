import { callArrives, type Check, openSection, shows } from "./page";

/**
 * Radar: it opens on the day; on Meetings a meeting with a long place,
 * picked, never makes the dashboard wider than its pane; Tickets shows a
 * ticket that is not yet a task and one that is, and Plan reaches
 * `commander_plan`.
 */
export async function checkRadar({ tab, at, problems }: Check): Promise<void> {
  await openSection(tab, "Radar");
  if (!(await shows(tab.getByRole("tab", { name: "Day", selected: true }))))
    problems.push(`${at}: Radar does not open on the day`);
  await tab.getByRole("tab", { name: "Meetings" }).click();
  const meeting = tab.getByRole("button", {
    name: /Harness long-place meeting/,
  });
  if (await shows(meeting)) await meeting.first().click();
  else problems.push(`${at}: Radar's calendar shows no meeting`);
  const wide = await tab.evaluate(() =>
    [
      ...document.querySelectorAll(".console-pane, .console-radar-dashboard"),
    ].some((el) => el.scrollWidth > el.clientWidth + 1),
  );
  if (wide) problems.push(`${at}: a Radar meeting is wider than the pane`);
  await tab.getByRole("tab", { name: "Tickets" }).click();
  if (!(await shows(tab.getByText("Harness board item", { exact: true })))) {
    problems.push(`${at}: Radar shows no ticket`);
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
}
