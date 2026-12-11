import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { Address } from "../address";
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import { TarArchive } from "./tar-archive";
import type { UploadAnswer } from "./types";
import { UploadFiles } from "./upload-files";
import { UploadNames } from "./upload-names";
import { UPLOAD_SCRIPT } from "./upload-script";

/** Python's `re.escape`, for a terminal folder name inside a pattern. */
const escaped = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");

/**
 * Files the console attaches to a message, written beside a Herdr
 * terminal's agent on its own machine (Python's `herdr_upload`). The caller
 * names only the terminal and each file's name and bytes, never a folder.
 * All files of one message go in one `hc exec` call, as a tar archive on its
 * standard input, and land in a new folder under the machine's temporary
 * folder: `$TMPDIR/atlas-uploads/<terminal>/up.XXXXXX/`.
 */
export class HerdrUpload {
  /**
   * @param terminals Herdr's terminals, holding the `hc` command
   * @param clock the time each answer is stamped with
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /** Writes the files beside the terminal's agent and returns where each landed. Changes only that folder. */
  async send(args: Record<string, unknown>): Promise<UploadAnswer> {
    let address = PythonText.strip(PythonText.of(args.address));
    if (!Address.valid(address))
      throw new HerdrError(
        "address must be a Herdr terminal address, such as t3 or server/t8",
      );
    const files = UploadFiles.decode(args.files);
    const local = await this.terminals.localMachine();
    address = Address.forHc(address, local);
    const [machine] = Address.split(address, local);
    const full = Address.full(address, local);
    const term = UploadNames.terminalFolder(full);
    const on = address.includes("/") ? ["--on", machine] : [];
    const run = await this.terminals.hc.withInput(
      [
        "exec",
        "-i",
        ...on,
        "--timeout",
        "60",
        "/bin/sh",
        "-c",
        UPLOAD_SCRIPT,
        "sh",
        term,
      ],
      TarArchive.of(files),
      90,
    );
    const printed = new TextDecoder("utf-8", { ignoreBOM: true }).decode(
      run.stdout,
    );
    const folder =
      run.exitCode === 0
        ? PythonText.splitLines(PythonText.strip(printed)).slice(-1)
        : [];
    const shape = new RegExp(
      `^/.+/atlas-uploads/${escaped(term)}/up\\.[A-Za-z0-9]+$`,
    );
    const landed = folder[0];
    if (landed === undefined || !shape.test(landed))
      throw new HerdrError(`the files could not be written beside ${full}`);
    return {
      address: full,
      folder: landed,
      paths: files.map((file) => `${landed}/${file.name}`),
      fetchedAt: Times.iso(this.clock.now()),
    };
  }
}
