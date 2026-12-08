import type { Runtime } from "@atlas/runtime";
import {
  detailsKey,
  isDetailsPage,
  type DetailsCopy,
  type DetailsPage,
} from "@atlas/ui/sidebar";

/** A task's details page: read through the local server, and copied for other devices. */
export class DetailsStore {
  /**
   * Stores a page for devices without the local server, at `details/<key>`,
   * and notes it in the index, unless the index already has this change.
   */
  static async store(
    runtime: Runtime,
    page: DetailsPage,
    index: Record<string, string>,
    now: Date,
  ): Promise<void> {
    const key = detailsKey(page.path);
    if (page.modifiedAt && index[key] === page.modifiedAt) return;
    const copy: DetailsCopy = {
      path: page.path,
      title: page.title,
      md: page.md,
      truncated: Boolean(page.truncated),
      modifiedAt: page.modifiedAt,
      copiedAt: now.toISOString(),
    };
    await runtime.write(`details/${key}`, copy);
    if (page.modifiedAt) index[key] = page.modifiedAt;
    await runtime.write("board/details", {
      items: index,
      updatedAt: copy.copiedAt,
    });
  }

  /** The page at `path`, read live through the local server, or null when the answer is not a page. */
  static async read(
    runtime: Runtime,
    path: string,
  ): Promise<DetailsPage | null> {
    const page = await runtime.call(
      "host:dashboard",
      "details_read",
      { path },
      { cache: false },
    );
    return isDetailsPage(page) ? page : null;
  }
}
