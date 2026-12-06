import { useLayoutEffect, useRef } from "react";

import { Lines } from "./lines";

/** What the message box holds and reports. */
export interface MessageBoxProps {
  /** The id the box's label points at. */
  id: string;
  /** The agent's name, for the box's label and placeholder. */
  agentName: string;
  /** The text in the box. */
  text: string;
  /** Called with the box's new text as the reader types. */
  onText(text: string): void;
  /** Called when / is typed into the empty box, to open the slash menu. */
  onSlash(): void;
  /** Called when Enter is pressed to send. */
  onEnter(): void;
  /** A new number focuses the box with the caret after its text, as after a pick or a shortcut. */
  caret?: number;
}

/**
 * The text box itself, behind a ">" prompt. It grows with its text up to
 * five lines, then scrolls. Enter sends, Shift+Enter adds a line, and
 * nothing sends while an input method is composing. / typed into the
 * empty box opens the slash menu in place of being typed.
 */
export function MessageBox({
  id,
  agentName,
  text,
  onText,
  onSlash,
  onEnter,
  caret = 0,
}: MessageBoxProps) {
  const box = useRef<HTMLTextAreaElement>(null);
  const placed = useRef(caret);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    // Measured from one row each time, so the box shrinks again as text goes; CSS caps it at five.
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    if (placed.current === caret) return;
    placed.current = caret;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [text, caret]);
  return (
    <>
      <label className="console-visually-hidden" htmlFor={id}>
        A message for {agentName}
      </label>
      <span className="console-session-prompt" aria-hidden="true">
        &gt;
      </span>
      <textarea
        ref={box}
        id={id}
        rows={1}
        maxLength={4000}
        autoComplete="off"
        spellCheck={false}
        value={text}
        placeholder={`Write to ${agentName}`}
        onChange={(e) => {
          if (!text && e.target.value === "/") onSlash();
          else onText(e.target.value);
        }}
        onKeyDown={(e) => {
          const press = {
            key: e.key,
            shiftKey: e.shiftKey,
            isComposing: e.nativeEvent.isComposing,
            keyCode: e.keyCode,
          };
          if (!Lines.sendsOnEnter(press)) return;
          e.preventDefault();
          onEnter();
        }}
      />
    </>
  );
}
