// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Page } from "playwright";

import type { Check } from "../console-harness/page";

/** The arguments of the first `commander_answer` call with this choice. */
const answerWith = (tab: Page, choice: string) =>
  tab.evaluate(
    (choice) =>
      (
        (
          window as unknown as {
            __calls?: Array<{
              tool: string;
              args?: { answer?: { choice?: string }; ask?: { id?: string } };
            }>;
          }
        ).__calls ?? []
      ).find(
        (c) =>
          c.tool === "commander_answer" && c.args?.answer?.choice === choice,
      )?.args,
    choice,
  );

/**
 * An ask from Commander opens with its options. A refused answer says why,
 * keeps what was written and stays open; a sent one reaches Commander and
 * the view goes back on its own a second later. Dismissing a redundant ask
 * from its row asks first, then sends the dismiss choice, and the ask
 * leaves the list.
 */
export async function checkAsks({ tab, at, problems }: Check): Promise<void> {
  await tab
    .getByRole("button", { name: "Which day suits the review?", exact: true })
    .click();
  await tab.evaluate(() => {
    (window as unknown as { __refuse?: string }).__refuse = "commander_answer";
  });
  await tab.getByRole("radio", { name: "Other" }).check();
  await tab
    .getByRole("textbox", { name: "Your answer" })
    .fill("Tuesday instead");
  await tab.getByRole("button", { name: "Send to Commander" }).click();
  await tab.waitForTimeout(1500);
  if (
    !(await tab
      .getByText(/Not sent: this page can't answer yet/)
      .isVisible()) ||
    (await tab.getByRole("textbox", { name: "Your answer" }).inputValue()) !==
      "Tuesday instead" ||
    (await tab.getByRole("dialog").count()) !== 1
  ) {
    problems.push(`${at}: a refused answer does not say why and stay open`);
  }
  await tab.evaluate(() => {
    delete (window as unknown as { __refuse?: string }).__refuse;
  });
  await tab.getByRole("radio", { name: /Thursday \(Recommended\)/ }).check();
  await tab.getByRole("button", { name: "Send to Commander" }).click();
  const answered = await answerWith(tab, "Thursday");
  if (
    answered?.ask?.id !== "q1" ||
    !(await tab.getByText(/^You answered /).isVisible())
  ) {
    problems.push(`${at}: answering an ask does not reach Commander`);
  }
  await tab.waitForTimeout(1500);
  if ((await tab.getByRole("dialog").count()) !== 0) {
    problems.push(
      `${at}: the ask view does not go back a second after the answer`,
    );
  }
  await tab
    .getByRole("button", { name: "Actions for Keep the Friday retro?" })
    .click();
  await tab.getByRole("menuitem", { name: /Dismiss as redundant/ }).click();
  await tab.getByRole("button", { name: "Dismiss", exact: true }).click();
  const dismissed = await answerWith(tab, "Dismiss as redundant");
  if (
    dismissed?.ask?.id !== "q2" ||
    (await tab.getByText("Keep the Friday retro?").count()) !== 0
  ) {
    problems.push(`${at}: dismissing an ask does not send it or hide it`);
  }
}
