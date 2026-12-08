import type { Open } from "./host-editor";

/** A details tab for a task the worklist lacks says so, and shows it once the worklist has it. */
export async function checkHostMissing(
  open: Open,
  width: number,
  problems: string[],
): Promise<void> {
  const at = `${width}px details tab`;
  const { tab, errors } = await open(
    'window.__offline = true; window.__host = { mode: { view: "details", ref: "db:9" } };',
  );
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
    !(await tab
      .getByRole("heading", { level: 1, name: "Task not found" })
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false)) ||
    (await tab.title()) !== "Atlas task"
  ) {
    problems.push(`${at}: a missing task does not say it was not found`);
  }
  await tab.evaluate(async () => {
    const claude = (
      window as unknown as {
        claude: {
          use: (name: string) => Promise<{
            doc: (path: string) => { set: (d: unknown) => Promise<void> };
          }>;
        };
      }
    ).claude;
    const db = await claude.use("db");
    await db.doc("board/tasks").set({
      syncedAt: new Date().toISOString(),
      items: [
        {
          ref: "db:9",
          title: "Harness task that arrives later",
          customer: "kestrel",
          band: "backlog",
        },
      ],
    });
  });
  if (
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit replaces it
    !(await tab
      .getByRole("heading", {
        level: 1,
        name: "Harness task that arrives later",
      })
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false))
  ) {
    problems.push(
      `${at}: the task does not appear when the worklist brings it`,
    );
  }
  for (const e of errors) problems.push(`${at}: ${e}`);
  await tab.close();
}
