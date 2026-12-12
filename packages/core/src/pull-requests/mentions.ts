/**
 * Pull request references in text an agent or a person wrote:
 * `owner/name#12`, or `name#12` with the owner left out. A bare `#12`, a
 * name with no letter in it (`2026#3`) and a reference inside a longer
 * word or address are not references. Whether one names a real pull
 * request is for the server to say; this only finds the candidates.
 */
export interface PullRequestMention {
  /** Where the reference starts in the text. */
  start: number;
  /** Where it ends, one past its last character. */
  end: number;
  /** The reference as written. */
  text: string;
  /** The owner, or null when it was left out. */
  owner: string | null;
  /** The repository's name. */
  name: string;
  /** The pull request's number. */
  number: number;
}

/** One piece of text: plain words, or a reference. */
export type MentionPart = string | PullRequestMention;

// Each quantifier is bounded and the classes around `/` and `#` do not
// overlap, so a long run of name characters costs at most 100 steps.
const MENTION =
  /(?<![A-Za-z0-9_./#@-])(?:([A-Za-z0-9][A-Za-z0-9-]{0,38})\/)?([A-Za-z0-9][A-Za-z0-9._-]{0,99})#([1-9][0-9]{0,9})(?![A-Za-z0-9_#])/g;

// An address, from its scheme to the next space: nothing inside it is a
// reference, so `?ref=yard#12` stays part of the link it is in.
const ADDRESS = /\b[A-Za-z][A-Za-z0-9+.-]{0,30}:\/\/\S+/g;

/** Finds and splits pull request references. */
export class PullRequestMentions {
  /** Every reference in `text`, in order. */
  static find(text: string): PullRequestMention[] {
    const found: PullRequestMention[] = [];
    const addresses = [...text.matchAll(ADDRESS)].map(
      (a) => [a.index, a.index + a[0].length] as const,
    );
    for (const match of text.matchAll(MENTION)) {
      const [whole, owner, name, number] = match;
      if (!name || !number || !/[A-Za-z]/.test(name)) continue;
      if (
        addresses.some(([from, to]) => match.index >= from && match.index < to)
      )
        continue;
      if (name.endsWith(".")) continue;
      found.push({
        start: match.index,
        end: match.index + whole.length,
        text: whole,
        owner: owner ?? null,
        name,
        number: Number(number),
      });
    }
    return found;
  }

  /** The text cut into plain words and references, in order; plain text alone when it holds none. */
  static split(text: string): MentionPart[] {
    const parts: MentionPart[] = [];
    let at = 0;
    for (const mention of PullRequestMentions.find(text)) {
      if (mention.start > at) parts.push(text.slice(at, mention.start));
      parts.push(mention);
      at = mention.end;
    }
    if (at < text.length) parts.push(text.slice(at));
    return parts;
  }

  /** The one reference that is the whole of `text`, trimmed, or null. */
  static only(text: string): PullRequestMention | null {
    const trimmed = text.trim();
    const [first, second] = PullRequestMentions.find(trimmed);
    return first && !second && first.start === 0 && first.end === trimmed.length
      ? first
      : null;
  }

  /** The key a reference is looked up and cached by: lower case, as written. */
  static key(
    mention: Pick<PullRequestMention, "owner" | "name" | "number">,
  ): string {
    const repository = mention.owner
      ? `${mention.owner}/${mention.name}`
      : mention.name;
    return `${repository.toLowerCase()}#${mention.number}`;
  }
}
