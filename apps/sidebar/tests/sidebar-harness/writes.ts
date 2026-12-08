import type { Check } from "../console-harness/page";
import { argsOf, docOf } from "./docs";

/**
 * Writes, against the stand-in. Status from a task's menu shows Commander's
 * answer under it; Done in the details marks it done, closes the details and
 * stores the fresh worklist; Triage grades the ungraded task in one call;
 * the quadrant badge opens the value, effort and due date form, which saves
 * only the change.
 */
export async function checkWrites({ tab, at, problems }: Check): Promise<void> {
  await tab.getByRole("tab", { name: "Worklist" }).click();
  await tab
    .getByRole("button", { name: "Actions for Harness task for today" })
    .click();
  await tab.getByRole("menuitem", { name: "Status" }).click();
  if (!(await tab.getByText("status · received").isVisible())) {
    problems.push(`${at}: a status request does not show under the task`);
  }
  await tab
    .getByRole("button", { name: "Harness task for today", exact: true })
    .click();
  await tab.getByRole("button", { name: "Done", exact: true }).click();
  // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
  await tab
    .getByRole("dialog")
    .waitFor({ state: "detached", timeout: 5000 })
    .catch(() => undefined);
  const tasks = await docOf<{
    items?: Array<{ ref?: string; done?: boolean }>;
  }>(tab, "board/tasks");
  const doneTask = tasks?.items?.find((t) => t.ref === "db:1");
  if (
    (await tab.getByRole("dialog").count()) !== 0 ||
    doneTask?.done !== true
  ) {
    problems.push(
      `${at}: Done does not close the details and store the task as done`,
    );
  }
  await tab.getByRole("button", { name: "Actions for the worklist" }).click();
  await tab.getByRole("menuitem", { name: /^Triage 1 ungraded/ }).click();
  await tab
    .getByRole("combobox", { name: "Business value for Harness second task" })
    .selectOption("medium");
  await tab
    .getByRole("combobox", { name: "Effort for Harness second task" })
    .selectOption("S");
  await tab.getByRole("button", { name: "Save 1 grade" }).click();
  const graded = await argsOf<{ grades?: unknown }>(tab, "task_grade_many");
  if (
    JSON.stringify(graded?.grades) !==
    JSON.stringify([{ ref: "db:2", value: "medium", effort: "S" }])
  ) {
    problems.push(`${at}: Triage does not save the grade`);
  }
  await tab
    .getByText("Graded 1.")
    .waitFor({ timeout: 5000 })
    .catch(() => {
      problems.push(`${at}: Triage does not say what it saved`);
    });
  await tab.keyboard.press("Escape");
  await tab
    .getByRole("button", { name: "Harness second task", exact: true })
    .click();
  await tab.getByRole("button", { name: /Q/, expanded: false }).click();
  await tab.getByRole("combobox", { name: "Effort" }).selectOption("L");
  await tab.getByRole("button", { name: "Save", exact: true }).click();
  const assessed = await argsOf(tab, "task_assess");
  if (
    JSON.stringify(assessed) !== JSON.stringify({ ref: "db:2", effort: "L" })
  ) {
    problems.push(`${at}: the form does not save only the change`);
  }
  await tab.keyboard.press("Escape");
}
