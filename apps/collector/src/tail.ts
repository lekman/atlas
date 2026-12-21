/**
 * Reads the end of a transcript without reading the whole file. Transcripts
 * grow past 200 MB, and the collector reads every session's transcript every
 * 15 seconds, so reading each one whole kept gigabytes of text in memory.
 */
import { closeSync, fstatSync, openSync, readSync } from "node:fs";

/** The most bytes read from the end of a transcript: room for the last lines, small enough to read every tick. */
export const TAIL_BYTES = 4 * 1024 * 1024;

/**
 * The last `count` lines of a text. When the text was cut from a longer one
 * (`cut`), its first line is only the end of a line, so it is dropped.
 */
export function wholeLastLines(
  text: string,
  count: number,
  cut: boolean,
): string[] {
  const lines = text.split("\n");
  if (cut) lines.shift();
  return lines.slice(-count);
}

/** The last `count` lines of the file, read from at most its last `maxBytes`. */
export function lastLines(
  path: string,
  count: number,
  maxBytes = TAIL_BYTES,
): string[] {
  const fd = openSync(path, "r");
  try {
    const size = fstatSync(fd).size;
    const length = Math.min(size, maxBytes);
    const buffer = Buffer.alloc(length);
    readSync(fd, buffer, 0, length, size - length);
    return wholeLastLines(buffer.toString("utf8"), count, length < size);
  } finally {
    closeSync(fd);
  }
}
