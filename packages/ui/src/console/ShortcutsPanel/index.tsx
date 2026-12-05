import { useId } from "react";

import type { SlashCommand } from "../slash-commands";
import { type Shortcut, Shortcuts } from "../shortcuts";

/** What the Shortcuts panel lists and does. */
export interface ShortcutsPanelProps {
  /** The shortcuts, from the sidebar configuration or the default list. */
  shortcuts?: readonly Shortcut[];
  /** The terminal's slash commands, when read; a shortcut not among them is marked unavailable. */
  commands?: readonly SlashCommand[] | null;
  /** Called with the text a shortcut puts in the send box. It never sends. */
  onPick(text: string): void;
}

/**
 * The Shortcuts panel at the bottom of an agent page's metadata column:
 * a grid of hairline buttons, two columns wide and wrapping to one on a
 * phone, each 44 px tall. A button's label is plain words and its command
 * shows small under it. Pressing one puts the command in the send box
 * with the caret after it, and sends nothing. A shortcut whose command
 * the terminal lacks stays in the grid, dimmed, with the reason as its
 * description.
 */
export function ShortcutsPanel({
  shortcuts = Shortcuts.DEFAULT,
  commands = null,
  onPick,
}: ShortcutsPanelProps) {
  const id = useId();
  if (!shortcuts.length) return null;
  return (
    <section className="console-shortcuts" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="console-label">
        Shortcuts
      </h3>
      <ul className="console-shortcuts-grid">
        {Shortcuts.states(shortcuts, commands).map((s, i) => (
          <li key={`${s.command}:${i}`}>
            <button
              type="button"
              className="console-shortcut"
              aria-disabled={s.unavailable ? true : undefined}
              aria-describedby={s.unavailable ? `${id}-why-${i}` : undefined}
              onClick={() => {
                if (!s.unavailable) onPick(Shortcuts.draft(s));
              }}
            >
              <span className="console-shortcut-label">{s.label}</span>
              <span className="console-shortcut-command">{s.command}</span>
            </button>
            {s.unavailable ? (
              <span id={`${id}-why-${i}`} className="console-visually-hidden">
                {s.unavailable}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
