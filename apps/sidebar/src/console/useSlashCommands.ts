import type { Runtime } from "@atlas/runtime";
import { type SlashCommand, SlashCommands } from "@atlas/ui/console";
import { useCallback, useState } from "react";

/** A terminal's commands as last read: the list, or why there is none. */
interface Read {
  commands: SlashCommand[] | null;
  note: string | null;
}

/** Every terminal's commands read this session, and the reads on their way, by address. */
const kept = new Map<string, Read>();
const reading = new Map<string, Promise<void>>();

/**
 * A terminal's slash commands, from the dashboard host's `herdr_commands`,
 * read once per terminal for the page's life. `load` reads them, as when
 * an agent page opens or its slash menu does; a second `load`, from this
 * page or another, waits for the same read or uses the list already read.
 * A failed read is kept too, with its reason, so it costs one call; the
 * page reads again after a reload.
 */
export function useSlashCommands(runtime: Runtime, address: string | null) {
  const [, redraw] = useState(0);
  const read = (address && kept.get(address)) || null;
  const load = useCallback(() => {
    if (!address || kept.has(address) || reading.has(address)) return;
    const call = runtime
      .call("host:dashboard", "herdr_commands", { address }, { cache: false })
      .then(
        (answer) => {
          const commands = SlashCommands.read(answer);
          const said = typeof answer === "string" ? answer.trim() : "";
          kept.set(address, {
            commands,
            note: commands ? null : said || "The commands could not be read.",
          });
        },
        (err: { message?: string }) => {
          kept.set(address, {
            commands: null,
            note: err?.message || "The dashboard host did not answer.",
          });
        },
      )
      .finally(() => {
        reading.delete(address);
        redraw((n) => n + 1);
      });
    reading.set(address, call);
  }, [runtime, address]);
  return {
    /** The terminal's commands, or null until read or when they could not be. */
    commands: read?.commands ?? null,
    /** Why there are no commands, in words. */
    note: read?.note ?? null,
    load,
  };
}

/** Forgets every list read, for specs. */
export function forgetSlashCommands(): void {
  kept.clear();
  reading.clear();
}
