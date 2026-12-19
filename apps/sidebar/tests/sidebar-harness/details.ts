// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Check } from "../console-harness/page";
import { docOf } from "./docs";

/**
 * Details: the task opens its page, drawn without HTML, with its pull
 * request, and Escape returns to it. The page and the pull requests are
 * stored for other devices.
 */
export async function checkDetails({
  tab,
  at,
  problems,
}: Check): Promise<void> {
  const taskTitle = tab.getByRole("button", {
    name: "Harness task for today",
    exact: true,
  });
  await taskTitle.click();
  const dialog = tab.getByRole("dialog", { name: "Harness task for today" });
  if (
    !(await dialog
      .getByRole("heading", { name: "Harness heading" })
      .isVisible())
  ) {
    problems.push(`${at}: the details page does not show`);
  }
  if (
    await tab.evaluate(
      () =>
        "__pwned" in window || document.querySelector(".md script") !== null,
    )
  ) {
    problems.push(`${at}: the details page ran or kept a script`);
  }
  if (
    !(await dialog
      .getByRole("link", { name: "Harness pull request" })
      .isVisible())
  ) {
    problems.push(`${at}: the task's pull request is not shown`);
  }
  if (!(await dialog.getByText("IN REVIEW").isVisible())) {
    problems.push(
      `${at}: an open pull request does not put the status in review`,
    );
  }
  const pulls = await docOf<{ prs?: unknown[] }>(tab, "prs/db-1");
  if (pulls?.prs?.length !== 1) {
    problems.push(`${at}: the pull requests were not stored for other devices`);
  }
  await tab.keyboard.press("Escape");
  if (
    (await dialog.count()) !== 0 ||
    !(await taskTitle.evaluate((el) => el === document.activeElement))
  ) {
    problems.push(
      `${at}: Escape does not close the details and return to the task`,
    );
  }
  const copy = await docOf<{ md?: string; copiedAt?: string }>(
    tab,
    "details/harness-plan",
  );
  if (!copy?.md || !copy.copiedAt) {
    problems.push(`${at}: the details page was not copied for other devices`);
  }
}
