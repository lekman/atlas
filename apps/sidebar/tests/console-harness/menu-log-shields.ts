import { join } from "node:path";

import { type Check, shows } from "./page";

/**
 * The menu sits along the bottom under the panes until Settings moves it
 * left and back; Log lists a finished task; Shields shows the host with
 * its CPU warning, and its detail names the breach.
 */
export async function checkMenuLogShields(
  { tab, at, problems }: Check,
  width: number,
): Promise<void> {
  const railAt = () =>
    tab.evaluate(() =>
      document.querySelector(".atlas-console")?.getAttribute("data-rail"),
    );
  if ((await railAt()) !== "bottom")
    problems.push(`${at}: the menu does not start at the bottom`);
  else {
    const rail = await tab.locator(".console-rail").boundingBox();
    const panes = await tab.locator(".console-panes").boundingBox();
    if (!rail || !panes || rail.y < panes.y + panes.height - 2)
      problems.push(`${at}: the bottom menu is not under the panes`);
  }
  if (await tab.getByRole("button", { name: /^Move the menu/ }).count())
    problems.push(`${at}: the menu still has a swap button`);
  await tab.getByRole("button", { name: "Settings" }).click();
  const position = tab.getByRole("group", { name: "Menu position" });
  await position.getByRole("button", { name: "Left" }).click();
  if ((await railAt()) !== "left")
    problems.push(`${at}: Settings does not move the menu to the left`);
  if (process.env.SHOTS)
    await tab.screenshot({
      path: join(process.env.SHOTS, `settings-menu-${width}.png`),
    });
  await position.getByRole("button", { name: "Bottom" }).click();
  if ((await railAt()) !== "bottom")
    problems.push(`${at}: Settings does not move the menu back to the bottom`);
  await tab.getByRole("button", { name: "Settings" }).click();
  // Log lists what was finished, with its points.
  await tab.getByRole("button", { name: /^Log/ }).first().click();
  if (!(await shows(tab.getByText("Harness finished today", { exact: true }))))
    problems.push(`${at}: Log shows no finished task`);
  await tab
    .getByRole("button", { name: /Shields/ })
    .first()
    .click();
  const hostRow = tab.getByRole("button", {
    name: /^Needs a look: harness-host/,
  });
  if (!(await hostRow.isVisible({ timeout: 5000 }).catch(() => false))) {
    problems.push(`${at}: Shields does not show the host with its CPU warning`);
    return;
  }
  await hostRow.click();
  if (
    !(await tab
      .getByText(/over its warning limit/)
      .isVisible({ timeout: 3000 })
      .catch(() => false))
  )
    problems.push(`${at}: the host's detail does not name the breach`);
}
