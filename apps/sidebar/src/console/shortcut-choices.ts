import { type Shortcut, Shortcuts } from "@atlas/ui/console";
import { z } from "zod/v4";

/** One shortcut in the config: a plain label and a slash command. */
const ShortcutSchema = z.object({
  label: z.string().trim().min(1).max(40),
  command: z
    .string()
    .trim()
    .regex(/^\/[A-Za-z0-9][\w:.-]*(?:\s.*)?$/, "starts with a slash command")
    .max(200),
});

/** The `shortcuts` setting: at most 24 buttons. */
const ShortcutsSchema = z.array(ShortcutSchema).max(24);

/** The part of the private config the Shortcuts panel reads. */
export interface ShortcutConfig {
  /** The Shortcuts panel's buttons, `{ label, command }`; absent, the default list applies. */
  shortcuts?: unknown;
}

/**
 * The Shortcuts panel's buttons, from the private config's optional
 * top-level `shortcuts`, read with the same loader as `carrierAgents`.
 * Absent, the default list applies. A list that does not match the
 * schema falls back to the default too, and says why in the console, so
 * a typo never leaves the panel empty or draws a broken button.
 */
export class ShortcutChoices {
  /** The buttons to draw. */
  static of(config: object): readonly Shortcut[] {
    const { shortcuts } = config as ShortcutConfig;
    if (shortcuts === undefined) return Shortcuts.DEFAULT;
    const read = ShortcutsSchema.safeParse(shortcuts);
    if (read.success) return read.data;
    console.warn(
      "sidebar config: shortcuts is not a list of { label, command }; using the default list.",
      z.prettifyError(read.error),
    );
    return Shortcuts.DEFAULT;
  }
}
