// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { Address } from "../address";
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import { DetailSteps } from "./detail-steps";
import { PythonValue } from "./python-value";
import { THREAD_SCRIPT } from "./thread-script";
import { TranscriptBytes } from "./transcript-bytes";
import { TranscriptSteps } from "./transcript-steps";
import {
  THREAD_BYTES,
  THREAD_BYTES_MAX,
  THREAD_ENTRIES,
  type ThreadRead,
} from "./types";

/** A Claude session id, as the transcript's file name holds it. */
const SESSION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The Claude transcript behind one Herdr terminal (`herdr_thread`). */
export class ThreadReader {
  /**
   * @param terminals `hc`, and this computer's name in Herdr
   * @param clock the time each read is stamped with
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /**
   * The newer part of the Claude transcript behind one Herdr terminal.
   * `after` is the `size` an earlier call returned; only what was written
   * since is read. Without it, the last `maxBytes` are read. `detail` gives
   * each step an id, a tool call its input and result, and thinking.
   */
  async read(args: Record<string, unknown>): Promise<ThreadRead> {
    let address = PythonText.strip(PythonValue.text(args.address));
    if (!Address.valid(address))
      throw new HerdrError(
        "address must be a Herdr terminal address, such as t3 or server/t8",
      );
    // `isinstance(x, int)` is true for True and False, which Python then counts as 1 and 0 and writes as words.
    const after =
      PythonValue.isInt(args.after) && Number(args.after) >= 0 ? args.after : 0;
    const most = PythonValue.isInt(args.maxBytes)
      ? Number(args.maxBytes)
      : THREAD_BYTES;
    const maxBytes = Math.max(4096, Math.min(most, THREAD_BYTES_MAX));
    const wanted = PythonValue.isInt(args.limit)
      ? Number(args.limit)
      : THREAD_ENTRIES;
    const limit = Math.max(1, Math.min(wanted, 500));

    const local = await this.terminals.localMachine();
    address = Address.forHc(address, local);
    const [machine] = Address.split(address, local);
    const pid = await this.terminals.claudePid(address);
    const on = address.includes("/") ? ["--on", machine] : [];
    // Bytes, not text: `tail -c` can cut a character in half at the start of the read.
    const out = await this.terminals.hc.bytes(
      [
        "exec",
        ...on,
        "--timeout",
        "20",
        "/bin/sh",
        "-c",
        THREAD_SCRIPT,
        "sh",
        String(pid),
        PythonValue.str(after),
        String(maxBytes),
      ],
      30,
    );
    const head = TranscriptBytes.split(out, 4);
    if (
      head.length < 5 ||
      !SESSION_ID.test(TranscriptBytes.text(head[0])) ||
      !TranscriptBytes.isDigits(head[2]) ||
      !TranscriptBytes.isDigits(head[3])
    )
      throw new HerdrError(`no Claude transcript found for ${address}`);
    const sessionId = TranscriptBytes.text(head[0]);
    const path = TranscriptBytes.text(head[1]);
    const size = Number.parseInt(TranscriptBytes.text(head[2]), 10);
    const [complete, start, cursor] = TranscriptBytes.completeLines(
      head[4] ?? new Uint8Array(),
      Number.parseInt(TranscriptBytes.text(head[3]), 10),
      Number(after),
    );
    const lines = TranscriptBytes.lines(complete);
    const found =
      args.detail === true
        ? DetailSteps.entries(lines)
        : TranscriptSteps.entries(lines);
    return {
      address: Address.full(address, local),
      machine,
      sessionId,
      transcript: path.slice(path.lastIndexOf("/") + 1),
      size: cursor,
      fileSize: size,
      from: start,
      truncated: start > Number(after),
      entries: found.slice(-limit),
      fetchedAt: Times.iso(this.clock.now()),
    };
  }
}
