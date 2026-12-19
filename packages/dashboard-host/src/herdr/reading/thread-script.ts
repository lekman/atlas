// biome-ignore-all lint/suspicious/noTemplateCurlyInString: baseline in architecture.json
/**
 * Finds the session record for a process and prints the session id, the
 * transcript path and its size in bytes, then the transcript from byte
 * `after` on, at most `max` bytes, cut from the end. Run with /bin/sh on the
 * terminal's machine, so one round trip reads it. Every account's folder
 * (~/.claude, ~/.claude-*) is searched, since sessions run under more than
 * one Claude account. `hc file read` is not used: it refuses files over
 * 64 MB, and long transcripts are larger. Arguments: pid, after, max.
 * Written line by line so the shell's `${...}` stays as it is.
 */
export const THREAD_SCRIPT: string = [
  "",
  "pid=$1; after=$2; max=$3",
  'for f in "$HOME"/.claude*/sessions/"$pid".json; do',
  '  [ -f "$f" ] || continue',
  '  sid=$(sed -n \'s/.*"sessionId":"\\([0-9a-f-]*\\)".*/\\1/p\' "$f")',
  '  [ -n "$sid" ] || continue',
  "  dir=${f%/sessions/*}",
  '  for t in "$dir"/projects/*/"$sid".jsonl; do',
  '    [ -f "$t" ] || continue',
  "    size=$(wc -c < \"$t\" | tr -d ' ')",
  '    [ "$after" -gt "$size" ] && after=0',
  "    from=$after",
  '    [ $((size - from)) -gt "$max" ] && from=$((size - max))',
  "    # One byte more before a cut, so the reader can tell whether the cut fell on a line's start.",
  '    [ "$from" -gt 0 ] && [ "$from" -ne "$after" ] && from=$((from - 1))',
  '    printf \'%s\\n%s\\n%s\\n%s\\n\' "$sid" "$t" "$size" "$from"',
  "    # From byte `from` to the size measured above, even if Claude writes more meanwhile.",
  '    [ "$size" -gt "$from" ] && tail -c +$((from + 1)) "$t" | head -c $((size - from))',
  "    exit 0",
  "  done",
  "done",
  "exit 3",
  "",
].join("\n");
