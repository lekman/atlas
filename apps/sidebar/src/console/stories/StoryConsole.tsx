/**
 * The console's state on invented data, for a story that draws one part
 * of the console: `useConsole` over the stories' runtime at the stories'
 * time, opened on one section, in the console's look at a phone's width.
 */
import "@atlas/ui/console/fonts";

import type { ToolHandler } from "@atlas/runtime";
import type { Section } from "@atlas/ui/console";
import { type ReactNode, useEffect, useState } from "react";

import { type ConsoleState, useConsole } from "../useConsole";
import { STORY_NOW, storyConfig, storyRuntime } from "./story-runtime";

/** Story args for a part drawn from `useConsole`: the state is made in `render`, so the args hold none. */
export const fromConsole = { state: undefined as unknown as ConsoleState };

/** The `state` arg has no control: each story makes it. */
export const consoleArgTypes = {
  state: {
    control: false,
    description: "The console's state, made by useConsole in the story.",
  },
} as const;

export function StoryConsole({
  section,
  open,
  width = 402,
  tools,
  children,
}: {
  /** The section the console opens on. */
  section: Section;
  /** Opens what the story shows, once, after the first render. */
  open?: (state: ConsoleState) => void;
  /** The frame's width in pixels; a phone's by default. */
  width?: number;
  /** Tools that answer in place of the stories' own, as a host in another version would. */
  tools?: Record<string, ToolHandler>;
  /** Draws the part the story shows from the console's state. */
  children: (state: ConsoleState) => ReactNode;
}) {
  const [runtime] = useState(() => storyRuntime(tools));
  const state = useConsole(runtime, storyConfig, STORY_NOW, section);
  // Once, with the first render's setters, which never change.
  useEffect(() => open?.(state), []);
  return (
    <div
      className="atlas-console"
      style={{ width, height: "auto", padding: 16, transform: "translateZ(0)" }}
    >
      {children(state)}
    </div>
  );
}
