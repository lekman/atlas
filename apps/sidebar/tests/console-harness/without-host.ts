// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Browser } from "playwright";

import { wrapPage } from "../../scripts/harness-runtime";
import { CLAIMED } from "./build";

/**
 * The phone without the local server: a move is queued for the Mac mini.
 * A host without the log or the agent list: Log and Agents say why
 * instead of reading for ever or claiming nobody is online.
 */
export async function checkWithoutHost(
  browser: Browser,
  source: string,
  problems: string[],
): Promise<void> {
  const tab = await browser.newPage({ viewport: { width: 466, height: 678 } });
  await tab.route("**/*", (route) => route.abort());
  await tab.setContent(wrapPage(source, CLAIMED), { waitUntil: "load" });
  await tab
    .getByRole("button", { name: "Actions for Harness second task" })
    .click({ timeout: 5000 });
  await tab.evaluate(() => {
    (window as unknown as { __offline: boolean }).__offline = true;
  });
  await tab.getByRole("menuitem", { name: "Move to Backlog" }).click();
  await tab.waitForTimeout(300);
  const docs = await tab.evaluate(() =>
    JSON.stringify([
      ...((window as unknown as { __docs: Map<string, unknown> }).__docs ??
        new Map()),
    ]),
  );
  if (!/"move"/.test(docs) || !/db:2/.test(docs))
    problems.push("offline: the move was not queued in the phone inbox");
  await tab.close();

  const noLog = await browser.newPage({
    viewport: { width: 466, height: 700 },
  });
  await noLog.route("**/*", (route) => route.abort());
  await noLog.setContent(
    wrapPage(source, CLAIMED)
      .replace('"host:dashboard/task_log"', '"host:dashboard/task_log_missing"')
      .replace('"host:dashboard/agents"', '"host:dashboard/agents_missing"'),
    { waitUntil: "load" },
  );
  await noLog.getByRole("button", { name: /^Log/ }).first().click();
  await noLog.waitForTimeout(1500);
  if (await noLog.getByText("Reading the log…").isVisible())
    problems.push("no log: Log keeps reading when the host has no log");
  // The same host without the agent list: Agents says why, not "none online".
  await noLog
    .getByRole("button", { name: /^Agents/ })
    .first()
    .click();
  await noLog.waitForTimeout(1500);
  if (await noLog.getByText("No agent is online.").isVisible())
    problems.push(
      "no agents: Agents claims none is online when it could not read them",
    );
  if (
    !(await noLog
      .getByText(/agent list comes from the dashboard server|dashboard server/i)
      .first()
      .isVisible())
  )
    problems.push("no agents: Agents does not say why it shows none");
  await noLog.close();
}
