/** What the send box needs to know of an attached file. */
export interface AttachedFile {
  name: string;
  /** In bytes. */
  size: number;
}

/** The files after an attempt to add more, and why any were left out. */
export interface Attaching<T extends AttachedFile> {
  files: T[];
  /** Why a file was not added, in words, or null when all were. */
  refused: string | null;
}

const MB = 1024 * 1024;

/**
 * The files attached to a message. The caps match the dashboard host's
 * `herdr_upload`, so the box says so before a send would be refused: 10 MB
 * a file, 25 MB a message, and 20 files.
 */
export class Attachments {
  /** The most one file may weigh, in bytes. */
  static readonly FILE_MAX = 10 * MB;
  /** The most all files of one message may weigh, in bytes. */
  static readonly TOTAL_MAX = 25 * MB;
  /** The most files one message carries. */
  static readonly FILES_MAX = 20;

  /** Adds the files that fit, in order, and says why the first that did not was left out. */
  static add<T extends AttachedFile>(
    current: readonly T[],
    more: readonly T[],
  ): Attaching<T> {
    const files = [...current];
    let refused: string | null = null;
    for (const file of more) {
      const total = files.reduce((n, f) => n + f.size, 0) + file.size;
      const why =
        file.size > Attachments.FILE_MAX
          ? `${file.name} is over 10 MB, the limit for one file.`
          : total > Attachments.TOTAL_MAX
            ? `${file.name} would take the message over 25 MB.`
            : files.length >= Attachments.FILES_MAX
              ? `${file.name} would be more than 20 files.`
              : null;
      if (why) refused ??= why;
      else files.push(file);
    }
    return { files, refused };
  }

  /** A size in words: "820 B", "14 KB", "2.4 MB". */
  static size(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < MB) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / MB).toFixed(1)} MB`;
  }

  /**
   * Pasted files, with a name for each pasted image that has none of its
   * own. A browser names an image from the clipboard "image.png", or
   * nothing, so two screenshots would look alike; each becomes
   * `pasted-<date>-<time>.<type>`, numbered after the first when one paste
   * holds several. A file copied with its own name keeps it.
   */
  static async pasted(files: readonly File[], now: Date): Promise<File[]> {
    const two = (n: number) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
    let images = 0;
    return Promise.all(
      files.map(async (file) => {
        if (!Attachments.unnamedImage(file)) return file;
        images += 1;
        const number = images > 1 ? `-${images}` : "";
        const name = `pasted-${stamp}${number}.${Attachments.extension(file)}`;
        // The bytes are copied: Bun's File can keep the old name when given the File or a slice of it.
        return new File([await file.arrayBuffer()], name, {
          type: file.type,
          lastModified: file.lastModified,
        });
      }),
    );
  }

  /** Whether a file is an image that carries only the clipboard's own name, "image.png", or none. */
  static unnamedImage(file: Pick<File, "name" | "type">): boolean {
    if (!file.type.startsWith("image/")) return false;
    return !file.name || file.name.toLowerCase() === "image.png";
  }

  /** The file name ending for an image's type: "png" for image/png, "jpg" for image/jpeg. */
  static extension(file: Pick<File, "type">): string {
    const subtype = file.type.slice("image/".length).toLowerCase();
    if (subtype === "jpeg") return "jpg";
    if (subtype === "svg+xml") return "svg";
    return /^[a-z0-9]+$/.test(subtype) ? subtype : "png";
  }

  /** The message with each file's path mentioned after it, `@path`, so Claude Code reads the files. */
  static mention(text: string, paths: readonly string[]): string {
    const mentions = paths.map((p) => `@${p}`).join(" ");
    return [text.trim(), mentions].filter(Boolean).join("\n\n");
  }
}
