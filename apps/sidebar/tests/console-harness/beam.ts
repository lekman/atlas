// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { type Check, callsOf, shows } from "./page";

/**
 * Beam: an answer reaches `commander_answer` and the ask leaves the list,
 * which says it is hidden; a question of several parts shows each part
 * and answers each by its question.
 */
export async function checkBeam({ tab, at, problems }: Check): Promise<void> {
  await tab.getByRole("button", { name: /^Beam/ }).first().click();
  const ask = tab.getByRole("button", { name: /Which day suits the review/ });
  if (!(await shows(ask))) {
    problems.push(`${at}: Beam shows no ask`);
    return;
  }
  await ask.click();
  await tab.getByRole("radio", { name: /Thursday/ }).check();
  await tab.getByRole("button", { name: "Send", exact: true }).click();
  await tab.waitForTimeout(300);
  const answered = (await callsOf(tab)).some(
    (c) =>
      c.tool === "commander_answer" && /Thursday/.test(JSON.stringify(c.args)),
  );
  if (!answered)
    problems.push(`${at}: Beam's answer did not reach commander_answer`);
  // An answered ask leaves the list and the rail's count.
  await tab.waitForTimeout(1500);
  if (
    await tab
      .getByRole("button", { name: /Which day suits the review/ })
      .isVisible()
  )
    problems.push(`${at}: an answered ask still shows in Beam`);
  if (
    !(await tab.getByText(/1 hidden by the search or the filter/).isVisible())
  )
    problems.push(`${at}: Beam does not say the answered ask is hidden`);
  // A question of several parts shows every part and answers each by its question.
  await tab
    .getByRole("button", { name: /How should the harness map behave/ })
    .click();
  if (!(await tab.getByText("What should a tap do?").isVisible()))
    problems.push(`${at}: Beam shows only the first part of a question`);
  if (!(await tab.getByText(/· waiting 5m ago/).isVisible()))
    problems.push(`${at}: Beam's waiting time is wrong for an Atlas question`);
  await tab.getByRole("radio", { name: /Fill the screen/ }).check();
  await tab
    .getByRole("radio", { name: /^Other/ })
    .nth(1)
    .check();
  await tab
    .getByRole("textbox", { name: "Your words for part 2" })
    .fill("Open the page and fly in");
  await tab.getByRole("button", { name: "Send", exact: true }).click();
  await tab.waitForTimeout(300);
  const parted = (await callsOf(tab)).find(
    (c) =>
      c.tool === "commander_answer" &&
      JSON.stringify(c.args).includes("Where should the map sit?"),
  );
  const answers = (
    parted?.args as { answer?: { answers?: Record<string, string> } }
  )?.answer?.answers;
  if (
    answers?.["Where should the map sit?"] !== "Fill the screen" ||
    answers?.["What should a tap do?"] !== "Open the page and fly in"
  )
    problems.push(
      `${at}: Beam does not answer each part by its question (${JSON.stringify(answers)})`,
    );
}
