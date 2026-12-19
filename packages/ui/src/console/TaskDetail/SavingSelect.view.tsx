// biome-ignore-all lint/suspicious/noConfusingVoidType: baseline in architecture.json
import { useState } from "react";

/** One dropdown that saves its choice, and what it draws from. */
export interface SavingSelectProps {
  /** The field's accessible name, such as Status. */
  label: string;
  /** The saved value. */
  value: string;
  /** The choices, each with the words it shows. */
  options: ReadonlyArray<{ value: string; label: string }>;
  /** The `data-state` the dropdown's colour follows, for the value shown. */
  tone(value: string): string;
  /** Saves a choice; gives null once saved, or why it failed. */
  onSave(value: string): Promise<string | null | undefined> | void;
}

/**
 * A dropdown that sets a field on a task. A choice shows at once; the
 * dropdown waits, with a spinner, until the save is confirmed, and goes back
 * with the reason if it failed.
 */
export function SavingSelect({
  label,
  value,
  options,
  tone,
  onSave,
}: SavingSelectProps) {
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const shown = pending ?? value;
  const change = async (next: string) => {
    setFailed(null);
    setPending(next);
    try {
      const why = await onSave(next);
      if (why) setFailed(why);
    } catch (error) {
      setFailed(
        (error instanceof Error && error.message) || "The change was not saved",
      );
    } finally {
      setPending(null);
    }
  };
  return (
    <span className="console-pick">
      <select
        className="console-state"
        aria-label={label}
        data-state={tone(shown)}
        value={shown}
        disabled={pending !== null}
        onChange={(e) => void change(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {pending !== null ? (
        <span className="console-saving" role="status" aria-label="Saving" />
      ) : null}
      {failed ? (
        <span className="console-field-error" role="alert">
          {failed}
        </span>
      ) : null}
    </span>
  );
}
