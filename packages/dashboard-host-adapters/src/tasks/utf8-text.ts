import { PythonOsError } from "../core/python-os-error";

/** File text decoded as Python decoded it: a byte order mark kept, bad bytes refused or replaced, a missing file in Python's words. */
export class Utf8Text {
  /** `read_text(encoding="utf-8")`: rejects on bytes that are not UTF-8. */
  static async strict(path: string): Promise<string> {
    const bytes = await PythonOsError.around(path, () =>
      Bun.file(path).bytes(),
    );
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  }

  /** `read_text(encoding="utf-8", errors="replace")`: bad bytes as U+FFFD. */
  static async replacing(path: string): Promise<string> {
    const bytes = await PythonOsError.around(path, () =>
      Bun.file(path).bytes(),
    );
    return new TextDecoder("utf-8", { fatal: false, ignoreBOM: true }).decode(
      bytes,
    );
  }
}
