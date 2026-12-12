import { type PythonDict, PythonValues } from "../python-values";
import type { AtlasServer } from "../types";

/** The longest reference the tool passes on. */
const MOST_CHARACTERS = 200;

/**
 * `pull_request`: the card for one pull request reference, from the Atlas
 * server, which reads GitHub. The host only passes the reference on, so
 * no token reaches the page.
 */
export class PullRequestRead {
  /** The server's answer: {found: true, card} or {found: false, reason}. */
  static read(
    atlas: Pick<AtlasServer, "get">,
    args: PythonDict,
  ): Promise<unknown> {
    const reference = PythonValues.text(args.reference).trim();
    if (!reference || reference.length > MOST_CHARACTERS)
      throw new Error(
        "reference must be a pull request reference such as owner/name#12",
      );
    return atlas.get(
      `/api/pull-requests?reference=${encodeURIComponent(reference)}`,
    );
  }
}
