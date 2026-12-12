/** How much of a transcript one `herdr_thread` call reads, at most, by default. */
export const THREAD_BYTES = 512 * 1024;
/** The most `maxBytes` may ask for. */
export const THREAD_BYTES_MAX = 2 * 1024 * 1024;
/** How many steps `herdr_thread` gives by default. */
export const THREAD_ENTRIES = 60;
/** How much of a transcript is read for a finished agent's last words. */
export const LAST_SAID_BYTES = 256 * 1024;

/** The chat view's limits (`detail`): what was typed, and what Claude wrote. */
export const DETAIL_TEXT_MAX = 16000;
/** A tool call's input, as JSON. */
export const DETAIL_INPUT_MAX = 3000;
/** A tool's result, its start and its end. */
export const DETAIL_OUTPUT_MAX = 6000;
/** A thinking step. */
export const DETAIL_THINKING_MAX = 4000;

/** The tool calls the console's chat draws from their input. */
export const DRAWN_TOOLS: readonly string[] = [
  "Edit",
  "MultiEdit",
  "Write",
  "TodoWrite",
];
/** Characters of one drawn input, as indented JSON. */
export const WHOLE_INPUT_MAX = 64 * 1024;
/**
 * Characters of drawn inputs one read sends in all, the newest first. A read
 * covers at most 512 KB of the transcript, so this keeps a page of large
 * edits about as large as a page of long messages.
 */
export const WHOLE_INPUT_PAGE = 256 * 1024;

/** Lines of history `herdr_screen` reads above the screen, at most. */
export const SCREEN_LINES_MAX = 1000;
/** Characters of screen text one call returns, the newest kept. */
export const SCREEN_TEXT_MAX = 256 * 1024;

/** The longest `herdr_changes` waits, in seconds. */
export const CHANGES_WAIT_MAX = 25;

/** One step of a transcript as the console reads it. */
export type TranscriptStep = Record<string, unknown>;

/** A drawn tool call waiting for its input: the step, the tool's name, and its input. */
export interface DrawnCall {
  step: TranscriptStep;
  name: string;
  data: Record<string, unknown>;
}

/** A text an input may have cut: a JSON Pointer to it, the object that holds it, and its key. */
export interface InputText {
  pointer: string;
  holder: Record<string, unknown>;
  key: string;
}

/** What `herdr_thread` answers. */
export interface ThreadRead {
  address: string;
  machine: string;
  sessionId: string;
  transcript: string;
  size: number;
  fileSize: number;
  from: number;
  truncated: boolean;
  entries: TranscriptStep[];
  fetchedAt: string;
}

/** What `herdr_changes` answers. */
export interface ChangesState {
  seq: number;
  changedAt: string | null;
  following: boolean;
}
