// biome-ignore-all lint/a11y/noNoninteractiveElementToInteractiveRole: baseline in architecture.json
// biome-ignore-all lint/a11y/noStaticElementInteractions: baseline in architecture.json
// biome-ignore-all lint/a11y/useFocusableInteractive: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { useEffect, useId, useRef, useState } from "react";

import { type SlashCommand, SlashCommands } from "../slash-commands";

/** What the slash menu lists and does. */
export interface SlashMenuProps {
  /** The terminal's commands, or null while they are read. */
  commands: readonly SlashCommand[] | null;
  /** Why the commands could not be read, in words. */
  note?: string | null;
  /** Called with the command picked, such as "/git:commit". */
  onPick(name: string): void;
  /** Called when the menu closes without a pick: Escape, Tab, or a click outside. */
  onClose(): void;
}

/**
 * The slash menu above the send box: a filter box and the commands that
 * match it, as a combobox and its listbox. Typing narrows the list, the
 * arrow keys move through it, Enter picks, and Escape closes it. Each
 * command shows its name in the monospace face and what it does beside
 * it in the label colour. Focus goes to the filter as it opens.
 */
export function SlashMenu({
  commands,
  note = null,
  onPick,
  onClose,
}: SlashMenuProps) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(0);
  const filter = useRef<HTMLInputElement>(null);
  useEffect(() => filter.current?.focus(), []);
  const shown = commands ? SlashCommands.filter(commands, typed) : [];
  const at = Math.min(active, Math.max(0, shown.length - 1));
  const optionId = (i: number) => `${id}-option-${i}`;
  useEffect(() => {
    document
      .getElementById(optionId(at))
      ?.scrollIntoView?.({ block: "nearest" });
  });
  return (
    <div
      className="console-slash"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          onClose();
      }}
    >
      <input
        ref={filter}
        className="console-slash-filter"
        role="combobox"
        aria-label="Filter commands"
        aria-expanded={shown.length > 0}
        aria-controls={shown.length ? `${id}-list` : undefined}
        aria-autocomplete="list"
        aria-activedescendant={shown.length ? optionId(at) : undefined}
        placeholder="/ Type to filter"
        autoComplete="off"
        spellCheck={false}
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          // An input method that is composing takes its own keys, Enter among them.
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((at + step + shown.length) % Math.max(1, shown.length));
          } else if (e.key === "Enter") {
            e.preventDefault();
            const pick = shown[at];
            if (pick) onPick(pick.name);
          } else if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          }
        }}
      />
      {commands === null ? (
        <p className="console-note">{note ?? "Reading the commands…"}</p>
      ) : shown.length === 0 ? (
        <p className="console-note">No command matches.</p>
      ) : (
        <ul
          id={`${id}-list`}
          className="console-slash-list"
          role="listbox"
          aria-label="Slash commands"
        >
          {shown.map((c, i) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox above takes the keys for the list.
            <li
              key={c.name}
              id={optionId(i)}
              role="option"
              aria-selected={i === at}
              className="console-slash-option"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(c.name)}
            >
              <span className="console-slash-name">{c.name}</span>
              {c.description ? (
                <span className="console-slash-description">
                  {c.description}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
