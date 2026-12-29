/**
 * Opens and closes the events files the GitHub reader tails. Each file is
 * identified by the inode of its open descriptor, so the file read is the
 * file checked. gh-events rotates `events.jsonl` to
 * `events.<YYYYMMDDTHHMMSSZ>.jsonl` in the same folder and never writes to
 * the rotated file again.
 */
import { closeSync, fstatSync, openSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { type OpenFile, type ReaderState, report } from "./github-reader-state";
import { failureName } from "./task-cache";

/** `events.jsonl`, opened, or `undefined` when it is missing or cannot be opened. */
export function openEvents(state: ReaderState): OpenFile | undefined {
  try {
    const descriptor = openSync(join(state.directory, "events.jsonl"), "r");
    return {
      descriptor,
      inode: String(fstatSync(descriptor, { bigint: true }).ino),
    };
  } catch (error) {
    // A missing file means no events yet.
    if (failureName(error) !== "ENOENT")
      report(
        state,
        "events",
        `events.jsonl could not be opened (${failureName(error)})`,
      );
    return undefined;
  }
}

/** From the saved file onwards, in rotation order. The caller closes each file. */
export function* openRotated(
  state: ReaderState,
  inode: string,
): Generator<OpenFile> {
  let names: string[];
  try {
    names = readdirSync(state.directory);
  } catch (error) {
    // The new file is still read; only the rest of the rotated one is lost.
    state.log(
      `GitHub events: the folder could not be listed to find the rotated file (${failureName(error)})`,
    );
    return;
  }
  let reached = false;
  for (const name of names.sort()) {
    if (!/^events\.\d{8}T\d{6}Z\.jsonl$/.test(name)) continue;
    let descriptor: number | undefined;
    try {
      descriptor = openSync(join(state.directory, name), "r");
      const found = String(fstatSync(descriptor, { bigint: true }).ino);
      if (found === inode) reached = true;
      if (reached) yield { descriptor, inode: found };
      else closeSync(descriptor);
    } catch {
      if (descriptor !== undefined) closeSync(descriptor);
    }
  }
}

/** Closes the open events file, if there is one. */
export function closeFile(state: ReaderState): void {
  if (!state.file) return;
  try {
    closeSync(state.file.descriptor);
  } catch {
    // Already closed.
  }
  state.file = undefined;
}
