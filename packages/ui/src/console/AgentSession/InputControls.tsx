import { useRef } from "react";

/** What the three controls beside the send box do. */
export interface InputControlsProps {
  /** Whether the slash menu is open, for the Slash commands button's state. */
  slashOpen: boolean;
  /** Called to open or close the slash menu. */
  onSlash(): void;
  /** Called with the files the reader picked. */
  onFiles(files: File[]): void;
  /** Whether Send has nothing to send, or waits for a message on its way. */
  sendWaits: boolean;
}

/**
 * The controls to the right of the send box, in this order: Slash
 * commands (/), Attach files (+), which opens the file picker, and Send,
 * an Enter arrow drawn in SVG. Each keeps a plain name for a screen
 * reader, and each is a 44 px square, a touch target on a phone. The
 * file input itself is hidden; the + button opens it.
 */
export function InputControls({
  slashOpen,
  onSlash,
  onFiles,
  sendWaits,
}: InputControlsProps) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className="console-session-control"
        aria-label="Slash commands"
        aria-haspopup="listbox"
        aria-expanded={slashOpen}
        // Keeps focus in the open menu, so this press closes it in place of the menu closing on blur first.
        onMouseDown={(e) => e.preventDefault()}
        onClick={onSlash}
      >
        <span aria-hidden="true">/</span>
      </button>
      <button
        type="button"
        className="console-session-control"
        aria-label="Attach files"
        onClick={() => picker.current?.click()}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M8 3v10M3 8h10" />
        </svg>
      </button>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const files = Array.from(e.currentTarget.files ?? []);
          e.currentTarget.value = "";
          if (files.length) onFiles(files);
        }}
      />
      <button
        type="submit"
        className="console-session-control console-session-send"
        aria-label="Send"
        aria-disabled={sendWaits || undefined}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M13 3v5a2 2 0 0 1-2 2H3M6 7l-3 3 3 3" />
        </svg>
      </button>
    </>
  );
}
