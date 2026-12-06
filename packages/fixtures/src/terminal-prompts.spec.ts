import { describe, expect, it } from "bun:test";

import {
  samplePermissionCall,
  samplePermissionPrompt,
  sampleWaitingCall,
  sampleWaitingCallDetail,
} from "./terminal-prompts";

describe("terminal prompts", () => {
  it("waits on a call of two questions, the second multi-select, as the host reads it", () => {
    const call = sampleWaitingCall.find((s) => s.tool === "AskUserQuestion");
    const asked = JSON.parse(call?.input ?? "{}").questions;
    expect(asked).toEqual(sampleWaitingCallDetail.questions);
    expect(asked.map((q: { multiSelect: boolean }) => q.multiSelect)).toEqual([
      false,
      true,
    ]);
    expect(sampleWaitingCallDetail.message).toStartWith(
      `answer: ${sampleWaitingCallDetail.question}`,
    );
  });

  it("waits on a permission prompt for the Bash call it shows, with a row for own words", () => {
    const call = samplePermissionCall.find((s) => s.role === "tool");
    expect(samplePermissionPrompt.message).toEndWith(
      JSON.parse(call?.input ?? "{}").command,
    );
    expect(samplePermissionPrompt.options).toContain("No");
    expect(samplePermissionPrompt.otherOption).toStartWith(
      "No, and tell Claude",
    );
  });
});
