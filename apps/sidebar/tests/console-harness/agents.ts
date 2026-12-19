// biome-ignore-all lint/suspicious/noShadowRestrictedNames: baseline in architecture.json
import {
  backIfSingle,
  type Check,
  callArrives,
  openSection,
  shows,
} from "./page";

/**
 * The Agents list: who is online, by system, with the offline hidden. The
 * focus outline shows for the keyboard only; a system heading folds its
 * group; Hide idle hides an idle agent; Nudge reaches `agent_message`.
 */
export async function checkAgents({ tab, at, problems }: Check): Promise<void> {
  await openSection(tab, "Agents");
  // Agents keeps the agent Triage opened: a single pane shows it until
  // Back, and a wider page shows it beside the list, so the checks read
  // the list alone.
  await backIfSingle(tab);
  const list = tab.getByRole("region", { name: "List" });
  if (!(await shows(list.getByText("Ops Desk", { exact: true }))))
    problems.push(`${at}: Agents shows no agent`);
  if (await list.getByText("Gone Agent", { exact: true }).isVisible())
    problems.push(`${at}: Agents shows an offline agent`);
  const hideIdle = async (escape: boolean) => {
    await openSection(tab, "Filter");
    await tab.getByRole("menuitemcheckbox", { name: /^Hide idle/ }).click();
    if (escape) await tab.keyboard.press("Escape");
  };
  // The focus outline is for the keyboard: none after a click on a menu
  // and one of its items, which hands focus back in code; one after Tab.
  const outline = () =>
    tab.evaluate(() => {
      const el = document.activeElement;
      return el ? getComputedStyle(el).outlineStyle : "none";
    });
  await hideIdle(false);
  if ((await outline()) !== "none")
    problems.push(`${at}: a click leaves the focus outline on`);
  await tab.keyboard.press("Tab");
  if ((await outline()) === "none")
    problems.push(`${at}: Tab shows no focus outline`);
  await hideIdle(false);
  // Agents group by system; a heading folds its group; the filter hides idle ones.
  const heading = tab.getByRole("button", { name: /Kestrel Freight/ }).first();
  await heading.click();
  if (await list.getByText("Ops Desk", { exact: true }).isVisible())
    problems.push(`${at}: a folded system still shows its agents`);
  await heading.click();
  await hideIdle(true);
  if (await list.getByText("Field Laptop", { exact: true }).isVisible())
    problems.push(`${at}: Hide idle still shows an idle agent`);
  await hideIdle(true);
  await tab.getByRole("button", { name: /^Actions for Ops Desk/ }).click();
  await tab.getByRole("menuitem", { name: "Nudge" }).click();
  const nudged = await callArrives(
    tab,
    (c) => c.tool === "agent_message" && c.args.nudge === true,
  );
  if (!nudged) problems.push(`${at}: Nudge did not reach agent_message`);
}
