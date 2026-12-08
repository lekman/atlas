/**
 * Opens and closes the events files the GitHub reader tails. Each file is
 * identified by the inode of its open descriptor, so the file read is the
 * file checked. gh-events rotates `events.jsonl` to
 * `events.<YYYYMMDDTHHMMSSZ>.jsonl` in the same folder and never writes to
 * the rotated file again.
 */
import { closeSync, fstatSync, openSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { report, type OpenFile, type ReaderState } from "./github-reader-state";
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

/** The rotated events file with this inode, opened, if there is one. */
export function openRotated(
  state: ReaderState,
  inode: string,
): OpenFile | undefined {
  let names: string[];
  try {
    names = readdirSync(state.directory);
  } catch (error) {
    // The new file is still read; only the rest of the rotated one is lost.
    state.log(
      `GitHub events: the folder could not be listed to find the rotated file (${failureName(error)})`,
    );
    return undefined;
  }
  for (const name of names) {
    if (!/^events\.\d{8}T\d{6}Z\.jsonl$/.test(name)) continue;
    let descriptor: number | undefined;
    try {
      descriptor = openSync(join(state.directory, name), "r");
      const found = String(fstatSync(descriptor, { bigint: true }).ino);
      if (found === inode) return { descriptor, inode: found };
      closeSync(descriptor);
    } catch {
      if (descriptor !== undefined) closeSync(descriptor);
    }
  }
  return undefined;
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
