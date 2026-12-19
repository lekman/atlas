// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { join } from "node:path";

import { backIfSingle, type Check, callsOf, openSection, shows } from "./page";

/**
 * Triage asks Commander, opens with its suggestions filled in, and Save
 * grades through `task_grade_many` and closes the pane. Then a claimed
 * task links to its agent, and the link opens it.
 */
export async function checkTriage(
  { tab, at, problems }: Check,
  width: number,
): Promise<void> {
  await openSection(tab, "Missions");
  // Missions keeps the task opened earlier, so a single pane shows it until Back.
  await backIfSingle(tab);
  await openSection(tab, "Triage");
  const heading = tab.getByRole("heading", { name: "Triage", level: 2 });
  if (!(await shows(heading, 8000))) {
    const tools = (await callsOf(tab))
      .map((c) => c.tool)
      .filter((t) => /triage|requests/.test(t))
      .join(", ");
    const state = await tab
      .getByRole("button", { name: /^Triage/ })
      .first()
      .getAttribute("data-triage");
    problems.push(
      `${at}: Triage does not open with Commander's suggestions (calls: ${tools}; button: ${state})`,
    );
  } else {
    if (process.env.SHOTS)
      await tab.screenshot({
        path: join(process.env.SHOTS, `triage-${width}.png`),
      });
    if (
      (await tab
        .getByRole("combobox", { name: /^Value for Harness second task/ })
        .inputValue()) !== "medium"
    )
      problems.push(`${at}: Triage does not fill in the suggested value`);
    await tab.getByRole("button", { name: "Save 1", exact: true }).click();
    await tab.waitForTimeout(300);
    const graded = (await callsOf(tab)).some(
      (c) =>
        c.tool === "task_grade_many" &&
        JSON.stringify(c.args).includes('"effort":"S"'),
    );
    if (!graded) problems.push(`${at}: Triage's Save did not grade`);
    if (await heading.isVisible())
      problems.push(`${at}: the Triage pane stays open after Save`);
  }
  // A claimed task links to its agent.
  await openSection(tab, "Missions");
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: a task that does not open is reported by the next check, which looks for its agent link
  await tab
    .getByRole("button", { name: /Harness second task/ })
    .first()
    .click()
    .catch(() => undefined);
  const agentLink = tab.getByRole("button", { name: "Ops Desk", exact: true });
  if (!(await shows(agentLink, 3000))) {
    problems.push(`${at}: a claimed task does not link to its agent`);
    return;
  }
  await agentLink.click();
  if (!(await shows(tab.getByRole("heading", { name: "Ops Desk" }), 3000)))
    problems.push(`${at}: the agent link does not open the agent`);
}
