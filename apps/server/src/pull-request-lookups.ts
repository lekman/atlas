/**
 * Looks up the pull request a reference in text names, for the card a
 * reference shows. `owner/name#12` is read as it is. `name#12` is read in
 * every owner gh-events knows, and names a pull request only when exactly
 * one of them has that repository; otherwise it stays plain text. Answers
 * are kept for a minute, a failure to reach GitHub for ten seconds.
 */
import { type PullRequestLookup, PullRequestMentions } from "@atlas/core";

import type { KnownOwners } from "./pull-request-accounts";
import type { GraphqlAsk } from "./pull-request-github";
import { type Candidate, PullRequestQuery } from "./pull-request-query";

/** What a lookup reaches: the owners, GitHub, and the time. */
export interface PullRequestLookupPorts {
  owners(): KnownOwners;
  ask: GraphqlAsk;
  now(): Date;
}

const KEEP_MILLISECONDS = 60_000;
const KEEP_FAILURE_MILLISECONDS = 10_000;
const MOST_KEPT = 500;
const MOST_PER_QUERY = 30;

/** Pull request lookups, with a short cache. */
export class PullRequestLookups {
  private readonly kept = new Map<
    string,
    { at: number; answer: Promise<PullRequestLookup> }
  >();

  /** @param ports the owners, GitHub and the time */
  constructor(private readonly ports: PullRequestLookupPorts) {}

  /** The card for `reference`, or why there is none. Never rejects. */
  lookup(reference: string): Promise<PullRequestLookup> {
    const mention = PullRequestMentions.only(reference);
    if (!mention) return Promise.resolve({ found: false, reason: "unknown" });
    const key = PullRequestMentions.key(mention);
    const now = this.ports.now().getTime();
    const kept = this.kept.get(key);
    if (kept && now - kept.at < KEEP_MILLISECONDS) return kept.answer;
    const entry = { at: now, answer: this.read(mention) };
    // A failure is kept ten seconds from when it failed, and only while its
    // entry is still the one kept, so a late failure never hides a newer answer.
    void entry.answer.then((found) => {
      if (!found.found && found.reason === "unreachable")
        entry.at =
          this.ports.now().getTime() -
          KEEP_MILLISECONDS +
          KEEP_FAILURE_MILLISECONDS;
    });
    this.kept.delete(key);
    this.kept.set(key, entry);
    if (this.kept.size > MOST_KEPT) {
      const oldest = this.kept.keys().next().value;
      if (oldest !== undefined) this.kept.delete(oldest);
    }
    return entry.answer;
  }

  /** Asks GitHub for every candidate, one query for each account and each 30 owners. */
  private async read(mention: {
    owner: string | null;
    name: string;
    number: number;
  }): Promise<PullRequestLookup> {
    const known = this.ports.owners();
    const candidates: Candidate[] = (
      mention.owner ? [mention.owner] : known.owners
    ).map((owner) => ({ owner, name: mention.name }));
    if (!candidates.length) return { found: false, reason: "unknown" };
    const byLogin = new Map<string | null, Candidate[]>();
    for (const candidate of candidates) {
      const login = known.loginOf(candidate.owner);
      byLogin.set(login, [...(byLogin.get(login) ?? []), candidate]);
    }
    const queries = [...byLogin].flatMap(([login, group]) =>
      Array.from(
        { length: Math.ceil(group.length / MOST_PER_QUERY) },
        (_, i) =>
          [
            login,
            group.slice(i * MOST_PER_QUERY, (i + 1) * MOST_PER_QUERY),
          ] as const,
      ),
    );
    let answers: Awaited<ReturnType<typeof PullRequestQuery.repositories>>;
    try {
      const groups = await Promise.all(
        queries.map(async ([login, group]) =>
          PullRequestQuery.repositories(
            await this.ports.ask(
              PullRequestQuery.text(group, mention.number),
              login,
            ),
            group.length,
          ),
        ),
      );
      answers = groups.flat();
    } catch {
      return { found: false, reason: "unreachable" };
    }
    const found = answers.filter((answer) => answer !== null);
    const [only] = found;
    if (!only) return { found: false, reason: "unknown" };
    if (found.length > 1) return { found: false, reason: "ambiguous" };
    if (!only.pullRequest)
      return { found: false, reason: "not a pull request" };
    const card = PullRequestQuery.card(
      only.repository,
      only.pullRequest,
      this.ports.now(),
    );
    return card ? { found: true, card } : { found: false, reason: "unknown" };
  }
}
