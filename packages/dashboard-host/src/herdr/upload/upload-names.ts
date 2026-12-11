import { PythonText } from "../../core/python-text";
import { UPLOAD_NAME_MAX } from "./types";

/** Any character other than the plain ones a file name keeps. */
const UNSAFE = /[^A-Za-z0-9._-]/gu;

/** Python's `text.rpartition(".")`: before the last dot, the dot, after it. */
const lastDot = (text: string): [string, string, string] => {
  const at = text.lastIndexOf(".");
  return at < 0 ? ["", "", text] : [text.slice(0, at), ".", text.slice(at + 1)];
};

/** The names files are written under in the upload folder. */
export class UploadNames {
  /**
   * A file name that stays in the upload folder: no folders, no leading
   * dots, only plain characters and no spaces, so an @path mention of it
   * reads as one word.
   */
  static safe(name: string): string {
    const last = name.replaceAll("\\", "/").split("/").at(-1) ?? "";
    let base = last
      .replace(UNSAFE, "_")
      .replace(/^[._]+|[._]+$/g, "")
      .replace(/_+/g, "_");
    if (PythonText.length(base) > UPLOAD_NAME_MAX) {
      const [stem, dot, extension] = lastDot(base);
      base =
        dot && PythonText.length(extension) <= 10
          ? `${PythonText.cut(stem, UPLOAD_NAME_MAX - PythonText.length(extension) - 1)}.${extension}`
          : PythonText.cut(base, UPLOAD_NAME_MAX);
    }
    return base || "file";
  }

  /**
   * `name` with `-n` before its extension, cut so it stays within UPLOAD_NAME_MAX:
   * the stem gives way first, then a long extension.
   */
  static numbered(name: string, n: number): string {
    let [stem, dot, extension] = lastDot(name);
    if (!dot || !stem) [stem, extension] = [name, ""];
    const suffix = `-${n}`;
    let ending = extension ? `.${extension}` : "";
    const half = Math.floor(UPLOAD_NAME_MAX / 2);
    if (PythonText.length(ending) > half) ending = PythonText.cut(ending, half);
    const room =
      UPLOAD_NAME_MAX - PythonText.length(suffix) - PythonText.length(ending);
    return `${PythonText.cut(stem, room)}${suffix}${ending}`;
  }

  /** The terminal's own folder name: `server/t8` is `server-t8`. */
  static terminalFolder(address: string): string {
    return (
      address.replace(UNSAFE, "-").replace(/^[.-]+|[.-]+$/g, "") || "terminal"
    );
  }

  /**
   * The names, each unique ignoring case, so no file overwrites another on a
   * volume that ignores case, as macOS's usually does. The first of a name
   * keeps it; a later one gets the lowest number that no file of the message
   * was given, so a path that ends in a name the sender gave is always that
   * file.
   */
  static unique(names: readonly string[]): string[] {
    const given = new Set(names.map((name) => name.toLowerCase()));
    const taken = new Set<string>();
    return names.map((name) => {
      let unique = name;
      let n = 2;
      while (
        taken.has(unique.toLowerCase()) ||
        (unique !== name && given.has(unique.toLowerCase()))
      ) {
        unique = UploadNames.numbered(name, n);
        n += 1;
      }
      taken.add(unique.toLowerCase());
      return unique;
    });
  }
}
