import { type Check, callsOf } from "./page";

/**
 * The open task's status and grade: a refused save puts the old status
 * back and says why; the Grade selectors reach `task_assess`, Done from
 * the Status dropdown reaches `task_done`, and the Move made earlier
 * reached `task_move`.
 */
export async function checkTaskStatus({
  tab,
  at,
  problems,
}: Check): Promise<void> {
  // A refused save puts the old status back and says why beside it.
  await tab.evaluate(() => {
    (window as unknown as { __refuse?: string }).__refuse = "task_state";
  });
  const statusPick = tab.getByRole("combobox", { name: "Status" });
  await statusPick.selectOption("review");
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: an element that is missing or slow reads as not shown, and the check reports that as a problem
  const refused = await tab
    .getByRole("alert")
    .filter({ hasText: "isn't switched on" })
    .waitFor({ timeout: 3000 })
    .then(() => true)
    .catch(() => false);
  if (!refused) problems.push(`${at}: a refused status change shows no reason`);
  if ((await statusPick.inputValue()) !== "todo")
    problems.push(`${at}: a refused status change did not go back`);
  await tab.evaluate(() => {
    (window as unknown as { __refuse?: string }).__refuse = undefined;
  });
  await tab.getByRole("combobox", { name: "Value" }).selectOption("high");
  await tab.getByRole("combobox", { name: "Effort" }).selectOption("S");
  await tab.getByRole("combobox", { name: "Status" }).selectOption("done");
  await tab.waitForTimeout(200);
  const calls = await callsOf(tab);
  const moved = calls.find((c) => c.tool === "task_move");
  if (moved?.args.ref !== "db:2" || moved.args.to !== "tomorrow")
    problems.push(
      `${at}: Move did not reach the local server as task_move to tomorrow`,
    );
  const assessed = calls.filter((c) => c.tool === "task_assess");
  if (
    !assessed.some((c) => c.args.ref === "db:1" && c.args.value === "high") ||
    !assessed.some((c) => c.args.ref === "db:1" && c.args.effort === "S")
  )
    problems.push(`${at}: the Grade selectors did not reach task_assess`);
  if (!calls.some((c) => c.tool === "task_done" && c.args.ref === "db:1"))
    problems.push(
      `${at}: Done from the Status dropdown did not reach the local server`,
    );
}
