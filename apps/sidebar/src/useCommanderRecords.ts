import type { Runtime } from "@atlas/runtime";
import { mergeStored, toStore, type CommanderRequest } from "@atlas/ui/sidebar";
import { useCallback, useEffect, useRef, useState } from "react";

import type { CommanderDeps } from "./commander-inbox";

/** This device's Commander records, and the ways to change them. */
export interface CommanderRecords {
  records: Record<string, CommanderRequest>;
  update: CommanderDeps["update"];
  patch: CommanderDeps["patch"];
  held: CommanderDeps["held"];
}

/**
 * The Commander records: kept for other devices at `board/commander`, and
 * merged with what other devices keep there.
 */
export function useCommanderRecords(runtime: Runtime): CommanderRecords {
  const [records, setRecords] = useState<Record<string, CommanderRequest>>({});
  const current = useRef(records);
  current.current = records;

  const update: CommanderDeps["update"] = useCallback(
    (change, store = true) => {
      const next = change(current.current);
      current.current = next;
      setRecords(next);
      if (store)
        // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: moved unchanged; the next commit logs the failure
        runtime.write("board/commander", toStore(next)).catch(() => undefined);
    },
    [runtime],
  );
  const patch: CommanderDeps["patch"] = useCallback(
    (id, part, store = true) =>
      update(
        (held) =>
          held[id] ? { ...held, [id]: { ...held[id], ...part } } : held,
        store,
      ),
    [update],
  );
  const held = useCallback(() => current.current, []);

  // Requests another device made, or newer news of ours.
  useEffect(
    () =>
      runtime.subscribe("board/commander", (doc) => {
        const merged = mergeStored(current.current, doc);
        if (merged) update(() => merged, false);
      }),
    [runtime, update],
  );

  return { records, update, patch, held };
}
