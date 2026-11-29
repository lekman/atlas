import { describe, expect, it } from "bun:test";
import { rememberedFocusRing, rememberedRailSide } from "@atlas/ui/console";

import { probe } from "./tests/probe";
import { useFrameSettings } from "./useFrameSettings";

describe("useFrameSettings", () => {
  it("starts from the remembered rail side and focus ring, with settings closed", () => {
    const frame = probe(() => useFrameSettings());
    expect(frame.railSide).toBe(rememberedRailSide());
    expect(frame.focusRing).toBe(rememberedFocusRing());
    expect(frame.settingsOpen).toBe(false);
  });
});
