// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { backIfSingle, type Check, openSection, shows } from "./page";

/**
 * Herdr in Agents: an agent's terminal shows as a chip; a terminal with no
 * Atlas agent shows on its own with the question it waits on, and a plain
 * shell does not. The blocked terminal opens on Terminal, and its Plan
 * holds the question's choices. Back on Terminal, its Claude session
 * shows as a chat with tool calls folded to one line, the metadata column
 * holds no Conversation section, and a shortcut fills the send box. A
 * finished agent that hands you a Do list is holding.
 */
export async function checkHerdr({ tab, at, problems }: Check): Promise<void> {
  if (!(await shows(tab.getByText("Herdr server · t8"))))
    problems.push(`${at}: Field Laptop has no Herdr chip`);
  if (!(await shows(tab.getByText("Question: Which queue first?"))))
    problems.push(`${at}: a blocked Herdr terminal does not show its question`);
  // Checked once the Herdr rows above have loaded, so a pass means hidden.
  if (await tab.getByText("Shell", { exact: true }).isVisible())
    problems.push(`${at}: a plain shell shows as an agent`);
  await openSection(tab, "Scratch");
  // An agent opens on Terminal; what it waits on, with the choices, is on Plan.
  const views = tab.getByRole("group", { name: "View" });
  const terminal = views.getByRole("button", {
    name: "Terminal",
    exact: true,
  });
  if (!(await shows(terminal)))
    problems.push(
      `${at}: the blocked terminal has no Terminal and Plan switch`,
    );
  else {
    if ((await terminal.getAttribute("aria-pressed")) !== "true")
      problems.push(`${at}: the blocked terminal does not open on Terminal`);
    await views.getByRole("button", { name: "Plan", exact: true }).click();
  }
  const choices = tab.getByRole("list", { name: "Choices" });
  if (!(await shows(choices.getByText("Yard", { exact: true }))))
    problems.push(`${at}: the blocked terminal's choices are not on Plan`);
  // Terminal shows the session as a chat, each tool call folded to one line.
  await terminal.click();
  const chat = tab.getByRole("log", { name: "Conversation with Scratch" });
  if (!(await shows(chat.getByText(/^Both queues are ready/))))
    problems.push(`${at}: the Terminal view does not show the chat`);
  const call = chat.getByRole("button", {
    name: /^Bash · List the alert queues/,
  });
  if (!(await shows(call)))
    problems.push(`${at}: the chat's tool call is not one line`);
  else if ((await call.getAttribute("aria-expanded")) !== "false")
    problems.push(`${at}: the chat's tool call is not folded`);
  if (
    await tab
      .getByRole("heading", { name: "Conversation", exact: true })
      .count()
  )
    problems.push(
      `${at}: the metadata column still has a Conversation section`,
    );
  // A shortcut fills the send box and sends nothing.
  await tab.getByRole("button", { name: /^Commit/ }).click();
  const box = tab.getByRole("textbox", { name: /^A message for / });
  // The box takes the draft after React draws, so it is read until it does.
  let value = "";
  for (let i = 0; i < 20 && value !== "/git:commit "; i++) {
    value = await box.inputValue();
    if (value !== "/git:commit ") await tab.waitForTimeout(100);
  }
  if (value !== "/git:commit ")
    problems.push(
      `${at}: the Commit shortcut put "${value}" in the send box, not "/git:commit "`,
    );
  await box.fill("");
  // A finished agent whose last message hands you a Do list is holding.
  await backIfSingle(tab);
  if (
    !(await shows(
      tab.getByText(/^Holding · To do: Approve the yard queue change/),
    ))
  )
    problems.push(`${at}: a holding agent does not show what it hands you`);
}
