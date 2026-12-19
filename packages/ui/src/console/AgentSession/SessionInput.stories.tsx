// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { sampleSlashCommands } from "@atlas/fixtures";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SessionInput } from "./SessionInput";

const meta = {
  title: "Components/Console/Session Input",
  tags: ["autodocs"],
  component: SessionInput,
  args: { agentName: "Field Laptop", onSend: fn(async () => true) },
  render: (args) => (
    <ConsoleComponentFrame>
      <SessionInput {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SessionInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The box for the stories' agent, as a screen reader names it. */
const boxOf = (canvasElement: HTMLElement) =>
  within(canvasElement).getByRole("textbox", {
    name: "A message for Field Laptop",
  });

/** Enter sends the message, and the box clears once it went. */
export const EnterSends: Story = {
  name: "Enter Sends",
  play: async ({ canvasElement, args }) => {
    const box = boxOf(canvasElement);
    await userEvent.type(box, "Check the yard dashboard{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith(
      "Check the yard dashboard",
      [],
    );
    await waitFor(() => expect(box).toHaveValue(""));
  },
};

/** Shift+Enter adds a line and sends nothing; the message of two lines then goes as one. */
export const ShiftEnterAddsALine: Story = {
  name: "Shift Enter Adds a Line",
  play: async ({ canvasElement, args }) => {
    const box = boxOf(canvasElement);
    const oneLine = box.getBoundingClientRect().height;
    await userEvent.type(box, "Move the depot next{Shift>}{Enter}{/Shift}");
    await userEvent.type(box, "then the yard");
    await expect(args.onSend).not.toHaveBeenCalled();
    await expect(box).toHaveValue("Move the depot next\nthen the yard");
    await expect(box.getBoundingClientRect().height).toBeGreaterThan(oneLine);
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Send" }),
    );
    await expect(args.onSend).toHaveBeenCalledWith(
      "Move the depot next\nthen the yard",
      [],
    );
  },
};

/** The box grows with its text up to five lines, then scrolls. */
export const LongMessage: Story = {
  name: "Long Message",
  play: async ({ canvasElement }) => {
    const box = boxOf(canvasElement);
    await userEvent.type(
      box,
      Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join(
        "{Shift>}{Enter}{/Shift}",
      ),
    );
    await expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    await expect(box.getBoundingClientRect().height).toBeLessThan(
      5 * 1.4 * 13 + 24,
    );
  },
};

/** The Send button sends, by mouse or a tap; an empty box sends nothing. */
export const SendButton: Story = {
  name: "Send Button",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole("button", { name: "Send" });
    await userEvent.click(send);
    await expect(args.onSend).not.toHaveBeenCalled();
    await userEvent.type(boxOf(canvasElement), "Go ahead");
    await userEvent.pointer({ keys: "[TouchA]", target: send });
    await expect(args.onSend).toHaveBeenCalledWith("Go ahead", []);
  },
};

/** While the message is on its way the line under the box says Sending…, and Send waits. */
export const Sending: Story = {
  args: { onSend: fn(() => new Promise<boolean>(() => undefined)) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(boxOf(canvasElement), "Go ahead{Enter}");
    await expect(canvas.getByRole("status")).toHaveTextContent("Sending…");
    await expect(canvas.getByRole("button", { name: "Send" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
};

/** The message was sent. */
export const Sent: Story = {
  args: { result: { tone: "ok", text: "Sent to server/t8." } },
};

/** A refused message stays in the box, and the line under it says why. */
export const Refused: Story = {
  args: {
    onSend: fn(async () => false),
    result: {
      tone: "bad",
      text: "Not sent: server/t8 waits on a prompt; answer it from Beam, so Enter does not pick a choice by mistake.",
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      /^Not sent: server\/t8 waits on a prompt/,
    );
    await userEvent.type(box, "Move the depot next{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("Move the depot next", []);
    await expect(box).toHaveValue("Move the depot next");
  },
};

/**
 * A caller that gives no `pending`: while the first message is on its way,
 * Send waits and a second press sends nothing; once it went, the box clears.
 */
export const SendsOnce: Story = {
  name: "Sends Once",
  args: {
    onSend: fn(
      () => new Promise<boolean>((done) => setTimeout(() => done(true), 300)),
    ),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    const send = canvas.getByRole("button", { name: "Send" });
    await userEvent.type(box, "Move the depot next");
    await userEvent.dblClick(send);
    await userEvent.keyboard("{Enter}");
    await expect(send).toHaveAttribute("aria-disabled", "true");
    await expect(args.onSend).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(box).toHaveValue(""));
  },
};

/** Slash commands opens the menu; typing filters it and a click puts the command at the start of the box. */
export const PickASlashCommand: Story = {
  name: "Pick a Slash Command",
  args: { commands: sampleSlashCommands, onCommands: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(boxOf(canvasElement), "the yard fix");
    await userEvent.click(
      canvas.getByRole("button", { name: "Slash commands" }),
    );
    await expect(args.onCommands).toHaveBeenCalledTimes(1);
    const filter = canvas.getByRole("combobox", { name: "Filter commands" });
    await expect(filter).toHaveFocus();
    await userEvent.type(filter, "git");
    await userEvent.click(canvas.getByRole("option", { name: /\/git:commit/ }));
    await expect(canvas.queryByRole("listbox")).toBeNull();
    await expect(boxOf(canvasElement)).toHaveValue("/git:commit the yard fix");
    await expect(boxOf(canvasElement)).toHaveFocus();
  },
};

/** / typed into the empty box opens the same menu; the arrow keys move, Enter picks, and Escape closes. */
export const TypeASlash: Story = {
  name: "Type a Slash",
  args: { commands: sampleSlashCommands },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(boxOf(canvasElement), "/");
    const filter = canvas.getByRole("combobox", { name: "Filter commands" });
    await userEvent.type(filter, "plan{ArrowDown}{Enter}");
    await expect(boxOf(canvasElement)).toHaveValue("/planner:today ");
    await userEvent.click(
      canvas.getByRole("button", { name: "Slash commands" }),
    );
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("combobox")).toBeNull();
  },
};

/** A menu opened before the host answered says it is reading the commands. */
export const CommandsWaiting: Story = {
  name: "Commands Waiting",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Slash commands" }),
    );
    await expect(canvas.getByText("Reading the commands…")).toBeVisible();
  },
};

/** The hidden file input the + button opens. */
const pickerOf = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;

/** Attach files adds chips above the box; one comes off again, and the message goes with the other. */
export const AttachTwoFiles: Story = {
  name: "Attach Two Files",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const routes = new File(["gate,route\n4,north"], "yard-routes.csv");
    const photo = new File([new Uint8Array(2048)], "gate-4.png");
    await userEvent.upload(pickerOf(canvasElement), [routes, photo]);
    const chips = canvas.getByRole("list", { name: "Attached files" });
    await expect(within(chips).getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove gate-4.png" }),
    );
    await expect(within(chips).getAllByRole("listitem")).toHaveLength(1);
    await userEvent.type(boxOf(canvasElement), "Read the routes{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("Read the routes", [routes]);
    await waitFor(() =>
      expect(canvas.queryByRole("list", { name: "Attached files" })).toBeNull(),
    );
  },
};

/** Fires a paste on the box, with a clipboard that holds these files, this text, or both. */
const paste = (box: HTMLElement, files: File[], text = "") => {
  const clipboard = new DataTransfer();
  for (const file of files) clipboard.items.add(file);
  if (text) clipboard.setData("text/plain", text);
  const event = new ClipboardEvent("paste", {
    bubbles: true,
    cancelable: true,
    clipboardData: clipboard,
  });
  box.dispatchEvent(event);
  return event;
};

/**
 * A screenshot pasted into the box attaches as the + button would, named
 * for the time it was pasted, and goes with the message to the same send.
 */
export const PasteAnImage: Story = {
  name: "Paste an Image",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    box.focus();
    const shot = new File([new Uint8Array(2048)], "image.png", {
      type: "image/png",
    });
    const event = paste(box, [shot]);
    await expect(event.defaultPrevented).toBe(true);
    await expect(box).toHaveValue("");
    const chips = await canvas.findByRole("list", { name: "Attached files" });
    const chip = within(chips).getByRole("listitem");
    await expect(chip).toHaveTextContent(/pasted-\d{4}-\d{2}-\d{2}-\d{6}\.png/);
    await userEvent.type(box, "Is gate 4 clear?{Enter}");
    await waitFor(() => expect(args.onSend).toHaveBeenCalledTimes(1));
    const [message, files] = (args.onSend as ReturnType<typeof fn>).mock
      .calls[0] as [string, File[]];
    await expect(message).toBe("Is gate 4 clear?");
    await expect(files).toHaveLength(1);
    await expect(files[0]?.name).toMatch(/^pasted-.*\.png$/);
    await expect(files[0]?.type).toBe("image/png");
  },
};

/** A pasted file copied with its own name keeps that name. */
export const PasteANamedFile: Story = {
  name: "Paste a Named File",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    box.focus();
    const routes = new File(["gate,route\n4,north"], "yard-routes.csv", {
      type: "text/csv",
    });
    paste(box, [routes], "yard-routes.csv");
    const chips = await canvas.findByRole("list", { name: "Attached files" });
    await expect(within(chips).getByRole("listitem")).toHaveTextContent(
      "yard-routes.csv",
    );
    await expect(box).toHaveValue("");
  },
};

/**
 * Two pastes whose files are ready back to back, before the box draws
 * again, both stay attached: the second adds to the first's files, not
 * to the list the last drawing held.
 */
export const TwoPastesBackToBack: Story = {
  name: "Two Pastes Back to Back",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    box.focus();
    const file = (name: string) =>
      new File(["gate,route\n4,north"], name, { type: "text/csv" });
    paste(box, [file("north-routes.csv")]);
    paste(box, [file("south-routes.csv")]);
    const chips = await canvas.findByRole("list", { name: "Attached files" });
    await waitFor(() =>
      expect(within(chips).getAllByRole("listitem")).toHaveLength(2),
    );
    await expect(chips).toHaveTextContent("north-routes.csv");
    await expect(chips).toHaveTextContent("south-routes.csv");
  },
};

/** A paste of text alone attaches nothing, and the text goes into the box as before. */
export const PasteText: Story = {
  name: "Paste Text",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    box.focus();
    const event = paste(box, [], "Move the depot next");
    await expect(event.defaultPrevented).toBe(false);
    await userEvent.paste("Move the depot next");
    await expect(box).toHaveValue("Move the depot next");
    await expect(
      canvas.queryByRole("list", { name: "Attached files" }),
    ).toBeNull();
  },
};

/** A file over 10 MB is left out, and the line under the box says why. */
export const FileTooLarge: Story = {
  name: "File Too Large",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const big = new File([new Uint8Array(11 * 1024 * 1024)], "yard.mov");
    await userEvent.upload(pickerOf(canvasElement), big);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "yard.mov is over 10 MB, the limit for one file.",
    );
    await expect(
      canvas.queryByRole("list", { name: "Attached files" }),
    ).toBeNull();
  },
};

/** Send is an Enter arrow drawn in SVG, named Send, a 44 px target; it sends the box's text. */
export const SendIconButton: Story = {
  name: "Send Icon Button",
  play: async ({ canvasElement, args }) => {
    const send = within(canvasElement).getByRole("button", { name: "Send" });
    await expect(send.querySelector("svg")).not.toBeNull();
    await expect(send).toHaveTextContent("");
    await expect(send.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
    await userEvent.type(boxOf(canvasElement), "Go ahead");
    await userEvent.click(send);
    await expect(args.onSend).toHaveBeenCalledWith("Go ahead", []);
  },
};

/** A shortcut's draft fills the box, with the caret after it, and sends nothing. */
export const Draft: Story = {
  args: { draft: { text: "/git:commit ", key: 1 } },
  play: async ({ canvasElement, args }) => {
    const box = boxOf(canvasElement) as HTMLTextAreaElement;
    await waitFor(() => expect(box).toHaveValue("/git:commit "));
    await expect(box).toHaveFocus();
    await expect(box.selectionStart).toBe(box.value.length);
    await expect(args.onSend).not.toHaveBeenCalled();
  },
};
