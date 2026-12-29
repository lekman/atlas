// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * Tails `events.jsonl` by the contract's rule: whole lines only, following
 * the file's inode, from offset 0 when a new file appears, and
 * de-duplicated by `key`. The cursor (inode, offset) is kept in SQLite, so
 * a restart neither replays a line nor skips one.
 */
import { closeSync, fstatSync, readSync } from "node:fs";

import type { Dataset } from "@atlas/core";

import { closeFile, openEvents, openRotated } from "./github-reader-files";
import { handle, readLine } from "./github-reader-lines";
import { finishedEvents } from "./github-reader-memory";
import { type ReaderState, report } from "./github-reader-state";
import { pruneKeys, saveCursor } from "./github-reader-store";

/** The most of `events.jsonl` read in one go. A poll reads chunks until it is caught up. */
const chunkBytes = 1024 * 1024;
const newline = 0x0a;

/** Reads whole lines from the open file, from the cursor to the end. */
export function drain(state: ReaderState, dataset: Dataset): boolean {
  const { file } = state;
  if (!file || !state.cursor) return false;
  let changed = false;
  let lastKey: string | undefined;
  const buffer = Buffer.alloc(chunkBytes);
  for (;;) {
    const { cursor } = state;
    if (!cursor) break;
    const length = readSync(
      file.descriptor,
      buffer,
      0,
      chunkBytes,
      cursor.offset,
    );
    if (length === 0) break;
    const end = buffer.subarray(0, length).lastIndexOf(newline);
    if (end === -1) {
      // A partial last line waits for the next read, unless it is longer
      // than a chunk, which no line of the contract is.
      if (length < chunkBytes) break;
      state.counts.skipped += 1;
      state.discarding = true;
      saveCursor(
        state,
        { inode: cursor.inode, offset: cursor.offset + length },
        lastKey,
      );
      continue;
    }
    let start = 0;
    for (let index = 0; index <= end; index += 1) {
      if (buffer[index] !== newline) continue;
      const text = buffer.toString("utf8", start, index);
      start = index + 1;
      if (state.discarding) {
        state.discarding = false;
        continue;
      }
      const line = readLine(state, text, dataset);
      if (!line) continue;
      lastKey = line.key;
      if (finishedEvents.has(line.event)) changed = true;
    }
    saveCursor(
      state,
      { inode: cursor.inode, offset: cursor.offset + end + 1 },
      lastKey,
    );
  }
  return changed;
}

/** Reads new lines of `events.jsonl`. Returns whether what the reader knows changed. */
export function readEvents(state: ReaderState): boolean {
  const { connection } = state;
  if (!connection) return false;
  const dataset = connection.dataset();
  let changed = false;
  const waiting = state.derived;
  state.derived = [];
  for (const happening of waiting) handle(state, happening, dataset);
  const opened = openEvents(state);
  // Finish the saved file and every later rotation before the live file.
  if (state.cursor && opened && state.cursor.inode !== opened.inode) {
    const saved = state.cursor.inode;
    try {
      if (state.file) {
        changed = drain(state, dataset) || changed;
        closeFile(state);
      }
      for (const file of openRotated(state, saved)) {
        state.file = file;
        try {
          // The live file may itself have rotated since openEvents.
          if (file.inode === opened.inode) break;
          if (file.inode !== saved) {
            state.discarding = false;
            saveCursor(state, { inode: file.inode, offset: 0 }, undefined);
          }
          changed = drain(state, dataset) || changed;
        } finally {
          closeFile(state);
        }
      }
    } catch (error) {
      closeSync(opened.descriptor);
      throw error;
    }
  }
  if (state.file && state.file.inode === opened?.inode)
    closeSync(opened.descriptor);
  else {
    // A different file at the path, or none: finish the one still open first.
    if (state.file) {
      changed = drain(state, dataset) || changed;
      closeFile(state);
    }
    state.file = opened;
  }
  const { file } = state;
  if (!file) return changed;
  report(state, "events", undefined);
  if (!state.cursor || state.cursor.inode !== file.inode) {
    state.discarding = false;
    saveCursor(state, { inode: file.inode, offset: 0 }, undefined);
  }
  // The contract never truncates the file. If it shrank anyway, read it
  // again from the start; the keys keep a line from counting twice.
  if (
    state.cursor &&
    Number(fstatSync(file.descriptor).size) < state.cursor.offset
  )
    saveCursor(state, { inode: file.inode, offset: 0 }, undefined);
  changed = drain(state, dataset) || changed;
  pruneKeys(state.database, state.keptKeys);
  return changed;
}
