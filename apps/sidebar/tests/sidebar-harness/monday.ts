// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { type Check, shows } from "../console-harness/page";
import { argsOf } from "./docs";

/**
 * A Monday row whose task exists goes to it in the worklist; one without
 * asks Commander to plan it. On the phone, without the local server, a
 * change goes through the inbox.
 */
export async function checkMonday({ tab, at, problems }: Check): Promise<void> {
  await tab.getByRole("tab", { name: "Kestrel Freight" }).click();
  await tab.getByRole("button", { name: "Plan KF-9 with Commander" }).click();
  // The receipt shows once the call has returned, so wait for it before reading the call.
  const received = await shows(tab.getByText("plan · received"));
  const planned = await argsOf<{ system?: string; key?: string }>(
    tab,
    "commander_plan",
  );
  if (planned?.system !== "monday" || planned?.key !== "KF-9" || !received) {
    problems.push(
      `${at}: a Monday row without a task is not planned with Commander`,
    );
  }
  await tab
    .getByRole("button", { name: "Open the task for KF-10 in the worklist" })
    .click();
  const flashed = tab.locator('.task[data-ref="db:3"]');
  if (
    (await tab
      .getByRole("tab", { name: "Worklist" })
      .getAttribute("aria-selected")) !== "true" ||
    !(await flashed.isVisible())
  ) {
    problems.push(
      `${at}: a Monday row does not go to its task in the worklist`,
    );
  }
  await tab.getByRole("button", { name: "Today", exact: true }).click();
  await tab.evaluate(() => {
    (window as unknown as { __offline: boolean }).__offline = true;
  });
  await tab
    .getByRole("button", { name: "Actions for Harness second task" })
    .click();
  await tab.getByRole("menuitem", { name: "Move to Tomorrow" }).click();
  const queued = await shows(tab.getByText("move · queued"));
  const inserted = await tab.evaluate(() =>
    (
      (
        window as unknown as {
          __calls?: Array<{
            tool: string;
            args?: { sql?: string; params?: unknown[] };
          }>;
        }
      ).__calls ?? []
    )
      .filter(
        (c) =>
          c.tool === "d1_database_query" && c.args?.sql?.startsWith("INSERT"),
      )
      .map((c) => c.args?.params?.[1]),
  );
  if (!inserted.includes("task_move") || !queued) {
    problems.push(`${at}: a move from the phone does not go through the inbox`);
  }
}
