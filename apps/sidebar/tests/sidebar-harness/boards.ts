// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Check } from "../console-harness/page";
import { docOf } from "./docs";

/**
 * The boards: the tasks waiting on you above the worklist, release status and the
 * Monday board in a client's tab, GitHub issues with their links, Jira from
 * the sync, and the hosts tab. Each board's copy for other devices is
 * stored in the previous page's shape.
 */
export async function checkBoards({ tab, at, problems }: Check): Promise<void> {
  const waitingList = tab.getByRole("region", { name: /waiting on you/i });
  if (
    !(await waitingList
      .getByText("Sign the harness cut-over")
      .first()
      .isVisible())
  ) {
    problems.push(`${at}: a task waiting on you is not shown`);
  }
  // An agent's question goes to Commander, so the list holds work only.
  if (
    await waitingList.getByText("Keep the Friday retro?").first().isVisible()
  ) {
    problems.push(`${at}: waiting on you lists a question`);
  }
  // Release status sits above its client's tracker with every client shown.
  await tab.getByRole("tab", { name: "Kestrel Freight" }).click();
  if (!(await tab.getByRole("cell", { name: /harness-repo/ }).isVisible())) {
    problems.push(`${at}: release status is not shown`);
  }
  // The Monday board, read through the connector, in the same client's tab.
  if (
    !(await tab
      .getByRole("link", { name: "Harness board item", exact: true })
      .isVisible())
  ) {
    problems.push(`${at}: the Monday board is not shown`);
  }
  // GitHub issues, with links built from the configured repository.
  await tab.getByRole("tab", { name: "Meridian Bank" }).click();
  const issue = tab.getByRole("link", { name: "Harness issue" });
  if (
    (await issue.getAttribute("href")) !==
    "https://github.com/meridian-bank/ledger/issues/5"
  ) {
    problems.push(`${at}: the GitHub issue is not shown with its link`);
  }
  // Jira, from the copy the Mac's sync stored a moment ago.
  await tab.getByRole("tab", { name: "Halcyon Labs" }).click();
  if (
    !(await tab.getByRole("link", { name: "Harness Jira issue" }).isVisible())
  ) {
    problems.push(`${at}: the Jira issue from the sync is not shown`);
  }
  // Hosts: the tab shows the breach and the panel the host.
  const hostsTab = tab.getByRole("tab", { name: /host alert/i });
  if ((await hostsTab.getAttribute("class"))?.includes("warn") !== true) {
    problems.push(`${at}: the hosts tab does not show the warning`);
  }
  await hostsTab.click();
  await tab.getByRole("button", { name: /harness-host/ }).click();
  if (!(await tab.getByText("of 4").isVisible())) {
    problems.push(`${at}: the host's runners are not shown`);
  }
  const stored = await docOf<{ storedAt?: string; hosts?: unknown[] }>(
    tab,
    "board/hosts",
  );
  if (!stored?.storedAt || stored.hosts?.length !== 1) {
    problems.push(`${at}: board/hosts was not stored with storedAt`);
  }
  const release = await docOf<{ checkedAt?: string }>(tab, "board/release");
  if (!release?.checkedAt) {
    problems.push(`${at}: board/release was not stored`);
  }
  const tasks = await docOf<{ items?: unknown[] }>(tab, "board/tasks");
  if (tasks?.items?.length !== 4) {
    problems.push(`${at}: board/tasks was not stored`);
  }
  const waiting = await docOf<{ storedAt?: string; items?: unknown[] }>(
    tab,
    "board/waiting",
  );
  if (!waiting?.storedAt || waiting.items?.length !== 5) {
    problems.push(`${at}: board/waiting was not stored with storedAt`);
  }
}
