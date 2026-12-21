import { join } from "node:path";

import {
  backIfSingle,
  type Check,
  callArrives,
  openSection,
  shows,
} from "./page";

/**
 * Beam lists Herdr's asks with the others, the question and the holding
 * one, and a Herdr question answered there reaches `herdr_answer`. Ends
 * back on the Agents list.
 */
export async function checkHerdrBeam(
  { tab, at, problems }: Check,
  width: number,
): Promise<void> {
  await tab.getByRole("button", { name: /^Beam/ }).first().click();
  for (const text of [/Which queue first\?/, /Approve the yard queue change/])
    if (!(await shows(tab.getByText(text).first())))
      problems.push(`${at}: Beam does not list the Herdr ask ${text}`);
  // A Herdr question is answered from Beam: the answer form sends every
  // question of the call, each with its picks, to herdr_answer.
  await tab
    .getByRole("button", { name: /Which queue first\?/ })
    .first()
    .click();
  await tab.getByRole("radio", { name: /^Yard/ }).check();
  await tab.getByRole("button", { name: "Send", exact: true }).click();
  const answered = await callArrives(
    tab,
    (c) =>
      c.tool === "herdr_answer" &&
      c.args.question === "Which queue first?" &&
      JSON.stringify(c.args.answers) ===
        JSON.stringify([{ question: "Which queue first?", picks: ["Yard"] }]),
  );
  if (!answered)
    problems.push(
      `${at}: Beam's answer to a Herdr question did not reach herdr_answer`,
    );
  await backIfSingle(tab);
  await openSection(tab, "Agents");
  if (process.env.SHOTS)
    await tab.screenshot({
      path: join(process.env.SHOTS, `herdr-${width}.png`),
    });
}
