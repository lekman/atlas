import { referenceText, type WorkItem } from "@atlas/ui/sidebar";
import { useEffect, useState } from "react";

import { copyText } from "./useTaskActions";

/** The short note above the worklist, and the copies that set it. */
export interface WorkNote {
  /** What was copied, or that it could not be; null when there is nothing to say. */
  workNote: string | null;
  /** Hides the note, from its close button. */
  clearWorkNote: () => void;
  /** Copies a line to the clipboard, says so, and resolves to whether it worked. */
  copyLine: (text: string) => Promise<boolean>;
  /** Copies a task's reference, its title and key, and says so. */
  copyReference: (t: WorkItem) => Promise<void>;
}

const NOT_COPIED = "Could not copy to the clipboard in this view.";

/**
 * A short note above the worklist: what was copied, which hides after three
 * seconds, or that it could not be copied, which stays until closed.
 */
export function useWorkNote(): WorkNote {
  const [workNote, setWorkNote] = useState<string | null>(null);
  useEffect(() => {
    if (!workNote?.startsWith("Copied: ")) return;
    const timer = setTimeout(() => setWorkNote(null), 3000);
    return () => clearTimeout(timer);
  }, [workNote]);
  return {
    workNote,
    clearWorkNote: () => setWorkNote(null),
    copyLine: async (text) => {
      const ok = await copyText(text);
      setWorkNote(ok ? `Copied: ${text}` : NOT_COPIED);
      return ok;
    },
    copyReference: async (t) => {
      const text = referenceText(t.title, t.key);
      setWorkNote((await copyText(text)) ? `Copied: ${text}` : NOT_COPIED);
    },
  };
}
