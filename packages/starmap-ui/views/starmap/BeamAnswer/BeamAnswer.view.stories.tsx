// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";

import { STORY_BEAMS } from "../../stories/storyBeams";
import { StoryTheme } from "../../stories/StoryTheme";
import { Beams } from "../beams";
import { BeamAnswer } from "./BeamAnswer.view";

const shown = Beams.shown(STORY_BEAMS);

const meta = {
  title: "Star Map/Beam Answer",
  component: BeamAnswer,
  tags: ["autodocs"],
  args: {
    beam: shown[1]!,
    beams: shown,
    draft: "",
    onDraft: fn(),
    pending: false,
    status: null,
    onSelect: fn(),
    onSend: fn(),
    onCopy: fn(async () => true),
  },
  // The draft lives with the caller; here the story holds it.
  render: (args) => {
    const [draft, setDraft] = useState(args.draft);
    return (
      <StoryTheme height={300}>
        <div style={{ padding: 12, width: 420 }}>
          <BeamAnswer {...args} draft={draft} onDraft={setDraft} />
        </div>
      </StoryTheme>
    );
  },
} satisfies Meta<typeof BeamAnswer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Typed words go out with Send; Copy reference says it copied. */
export const OwnWords: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText("Your answer"), "Page at nine");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith("Page at nine");
    await userEvent.click(
      canvas.getByRole("button", { name: "Copy reference" }),
    );
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Copied the reference.",
    );
  },
};

/** An answer on its way: Send waits. */
export const Sending: Story = {
  args: { draft: "Page tonight", pending: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Sending…" }),
    ).toHaveAttribute("aria-disabled", "true");
  },
};

/** A failed answer says why, and the words stay for another try. */
export const Failed: Story = {
  args: { draft: "Page tonight", status: "Not sent: the host is asleep." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Not sent: the host is asleep.",
    );
  },
};

/** A beam the Map cannot answer keeps Copy reference and the arrows only. */
export const NotHere: Story = {
  args: { beam: { ...shown[1]!, answerable: false } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByLabelText("Your answer")).toBeNull();
    await expect(
      canvas.getByRole("button", { name: "Copy reference" }),
    ).toBeVisible();
  },
};

/** A permission prompt: Approve and Reject, and no answer box or Send. */
export const Permission: Story = {
  args: {
    beam: {
      ...shown[0]!,
      question: "Approve Bash: git push -q",
      options: ["Approve", "Reject"],
      decision: true,
    },
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Send" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Reject" }));
    await expect(args.onSend).toHaveBeenCalledWith("Reject");
  },
};

/** A beam with its own form, a terminal's question or prompt: the form in place of the ready answers, the box and Send; Copy reference and the arrows stay. */
export const OwnForm: Story = {
  name: "Own Form",
  args: {
    beam: { ...shown[0]!, decision: true },
    form: (
      <form aria-label="Answer Ops Desk">
        <button type="submit">Send the form</button>
      </form>
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("form", { name: "Answer Ops Desk" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Send" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Approve" })).toBeNull();
    await expect(
      canvas.getByRole("button", { name: "Copy reference" }),
    ).toBeVisible();
  },
};
