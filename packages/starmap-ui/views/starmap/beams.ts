/** The most beams the Beams panel lists at once. */
export const BEAM_LIMIT = 10;

/** One beam: a question an agent asks the reader, in the words the Map shows. */
export type MapBeam = Readonly<{
  /** Stable for as long as the question waits. */
  key: string;
  /** The ship that asks, by Atlas agent id; null when it has no ship on the Map. */
  ship: string | null;
  /** Who asks, by name. */
  asker: string;
  /** The system the question belongs to, by name. */
  system: string;
  /** The task it is about, by title, if one is known. */
  task: string | null;
  /** True when the agent stopped and waits; false for an aside, where it keeps working. */
  holding: boolean;
  /** When it started waiting, ISO 8601, if known. */
  since: string | null;
  /** The question, as the agent wrote it. Shown as plain text. */
  question: string;
  /** The holding pattern's steps: what the agent hands the reader. */
  steps: readonly string[];
  /** One line on what the agent does while it waits, and where the answer goes. */
  note: string;
  /** Ready answers, as a multiple choice question offers them. */
  options: readonly string[];
  /** False when the answer cannot be sent from the Map; `note` says where to answer. */
  answerable: boolean;
}>;

/** The beams the app hands the Map, and how to answer them. */
export type BeamFeed = Readonly<{
  /** Every beam that waits, in any order. */
  beams: readonly MapBeam[];
  /** For how long each beam waited. */
  now: Date;
  /** The beam an answer is on its way for, by key, or null. */
  pending: string | null;
  /** Why the last answer was not sent, in words, or null. */
  failed: string | null;
  /** Sends an answer; resolves true once it went out. */
  onSend(key: string, text: string): Promise<boolean>;
  /** Copies a beam's reference; resolves whether it worked. */
  onCopy(key: string): Promise<boolean>;
}>;

/** A run of a question's text: plain words, or a web address that becomes a link. */
export type TextPart = Readonly<{ text: string; href: string | null }>;

const ADDRESS = /https?:\/\/[^\s<>"]+/g;

/** The rules the Beams panel and its window follow, with no state of their own. */
export class Beams {
  /** The beams the list shows: oldest first, without those answered here, at most ten. */
  static shown(
    beams: readonly MapBeam[],
    sent: readonly string[] = [],
  ): MapBeam[] {
    const at = (b: MapBeam) => Date.parse(b.since ?? "") || 0;
    return beams
      .filter((b) => !sent.includes(b.key))
      .map((b, order) => ({ b, order }))
      .sort((x, y) => at(x.b) - at(y.b) || x.order - y.order)
      .slice(0, BEAM_LIMIT)
      .map(({ b }) => b);
  }

  /** How long a beam has waited, in words, as "waiting 12m". */
  static waited(since: string | null, now: Date): string | null {
    const at = Date.parse(since ?? "");
    if (Number.isNaN(at)) return null;
    const minutes = Math.floor((now.getTime() - at) / 60000);
    if (minutes < 1) return "waiting under a minute";
    if (minutes < 60) return `waiting ${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return hours < 48
      ? `waiting ${hours}h`
      : `waiting ${Math.floor(hours / 24)}d`;
  }

  /** The line under a beam's name: its system, task, holding state and how long it waited. */
  static meta(beam: MapBeam, now: Date): string {
    return [
      beam.system,
      beam.task,
      beam.holding ? "holding" : "still working",
      Beams.waited(beam.since, now),
    ]
      .filter(Boolean)
      .join(" · ");
  }

  /** The text cut into plain runs and links. Only `http` and `https` addresses become links. */
  static parts(text: string): TextPart[] {
    const parts: TextPart[] = [];
    let last = 0;
    for (const match of text.matchAll(ADDRESS)) {
      const at = match.index ?? 0;
      if (at > last) parts.push({ text: text.slice(last, at), href: null });
      parts.push({ text: match[0], href: match[0] });
      last = at + match[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), href: null });
    return parts;
  }

  /** The beam a ship raised, by key, or null when it has none open. */
  static ofShip(beams: readonly MapBeam[], ship: string): string | null {
    return beams.find((b) => b.ship === ship)?.key ?? null;
  }

  /** Where a beam sits in the list: its place from one, and how many there are. */
  static position(
    beams: readonly MapBeam[],
    key: string,
  ): { at: number; of: number } {
    return { at: beams.findIndex((b) => b.key === key) + 1, of: beams.length };
  }

  /** The beam `by` places from this one in list order, or null past either end. */
  static step(
    beams: readonly MapBeam[],
    key: string,
    by: number,
  ): string | null {
    const at = beams.findIndex((b) => b.key === key);
    if (at < 0) return null;
    return beams[at + by]?.key ?? null;
  }
}
