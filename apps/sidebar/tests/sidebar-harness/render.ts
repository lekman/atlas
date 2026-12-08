import { type Check, shows } from "../console-harness/page";

/** The sidebar renders: its heading, the next-up card, the merged calendar and today's task. */
export async function checkRender({ tab, at, problems }: Check): Promise<void> {
  const heading = tab.locator("h1").first();
  if (
    !(await shows(heading)) ||
    !(await heading.textContent())?.startsWith("Atlas")
  ) {
    problems.push(`${at}: the sidebar did not render`);
  }
  // The next-up card and the calendar, from Google and Outlook merged.
  const nextTitle = await tab.locator(".nextup .title").textContent();
  if (!nextTitle || nextTitle === "—") {
    problems.push(`${at}: the next-up card has no meeting`);
  }
  await tab.getByRole("tab", { name: "Calendar" }).click();
  for (const name of [
    "Harness Google meeting",
    "Harness Outlook meeting",
    "Harness worklist meeting",
  ]) {
    if (!(await tab.getByText(name).first().isVisible())) {
      problems.push(`${at}: the calendar does not show ${name}`);
    }
  }
  await tab.getByRole("tab", { name: "Worklist" }).click();
  // The worklist, live: today's task, and the header says so.
  if (!(await tab.getByText("Harness task for today").isVisible())) {
    problems.push(`${at}: the worklist does not show today's task`);
  }
}
