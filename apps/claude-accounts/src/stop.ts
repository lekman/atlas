/**
 * The one kind of failure `claude-accounts` expects: something the owner can
 * fix. The command prints its message as one plain line and exits 1.
 */

/** A failure the owner can act on: one plain line, then exit 1. */
export class Stop extends Error {}
