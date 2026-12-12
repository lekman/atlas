import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import type { VaultFiles } from "./types";

/** At most this many characters of a details page go to the page: a store document holds at most 256 KiB of UTF-8. */
export const DETAILS_MAX = 120_000;

/** dashboard_mcp.py's `details_file` and `details_read`: a task's details page in the vault. */
export class DetailsPages {
  /** @param vault the vault's files */
  constructor(private readonly vault: VaultFiles) {}

  /** Whether a path may name a details page: a ".md" path that is not absolute, not from "~" and has no NUL. */
  static acceptable(relative: unknown): relative is string {
    return (
      typeof relative === "string" &&
      relative.endsWith(".md") &&
      !relative.startsWith("/") &&
      !relative.startsWith("~") &&
      !relative.includes("\0")
    );
  }

  /** `details_file`: the page's real path and time, or null when it is no Markdown file inside the vault. */
  async file(
    relative: unknown,
  ): Promise<{ path: string; modifiedAt: Date } | null> {
    return DetailsPages.acceptable(relative)
      ? this.vault.detailsFile(relative)
      : null;
  }

  /** `details_read`: the page's Markdown, cut at DETAILS_MAX characters. */
  async read(args: Record<string, unknown>): Promise<Record<string, unknown>> {
    const path = args.path ?? null;
    const found = await this.file(path);
    if (found === null) throw new Error("no details page at that path");
    const text = await this.vault.readTextReplacing(found.path);
    const modifiedAt = await this.vault.modifiedAt(found.path);
    return {
      path,
      title: DetailsPages.stem(found.path),
      md: PythonText.cut(text, DETAILS_MAX),
      truncated: PythonText.length(text) > DETAILS_MAX,
      modifiedAt: Times.isoSeconds(modifiedAt),
    };
  }

  /** `Path(path).stem`: the file name without its last suffix. */
  static stem(path: string): string {
    const name = path.slice(path.lastIndexOf("/") + 1);
    const dot = name.lastIndexOf(".");
    return dot > 0 && dot < name.length - 1 ? name.slice(0, dot) : name;
  }
}
