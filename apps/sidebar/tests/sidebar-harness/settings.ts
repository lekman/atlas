import type { Check } from "../console-harness/page";

/**
 * Settings: the header's cog opens the screen, which says how fresh the
 * worklist is, and a world chosen there restyles the sidebar.
 */
export async function checkSettings({
  tab,
  at,
  problems,
}: Check): Promise<void> {
  if (
    (await tab.locator(".atlas-sidebar").getAttribute("data-world")) !==
    "astronomer"
  ) {
    problems.push(`${at}: the sidebar does not start in Astronomer`);
  }
  await tab.getByRole("button", { name: "Settings" }).click();
  if (!(await tab.getByText("Worklist: Live").isVisible())) {
    problems.push(
      `${at}: the settings screen does not say the worklist is live`,
    );
  }
  await tab.getByRole("radio", { name: /mariner/i }).check();
  await tab.keyboard.press("Escape");
  if (
    (await tab.locator(".atlas-sidebar").getAttribute("data-world")) !==
    "mariner"
  ) {
    problems.push(`${at}: choosing Mariner does not restyle the sidebar`);
  }
  if ((await tab.getByRole("dialog").count()) !== 0) {
    problems.push(`${at}: Escape does not close the settings`);
  }
}
