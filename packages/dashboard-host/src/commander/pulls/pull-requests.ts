// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { PythonJson } from "../../core/python-json";
import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import { type PythonDict, PythonValues } from "../python-values";

const OPEN = ["open", "draft"];

/** A pull request from GitHub's GraphQL answer, in the shape the console draws. */
export class PullRequests {
  /** The fields asked of each pull request. */
  static readonly FIELDS =
    `number title url state isDraft createdAt updatedAt mergedAt closedAt additions deletions changedFiles
  author { login } repository { nameWithOwner } mergeable mergeStateStatus reviewDecision
  commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
  reviewThreads(first: 100) { nodes { isResolved comments(last: 1) { nodes { author { login } } } } }`;

  /** owner/repository#number, with Python's word characters and digits. */
  static readonly REF =
    /^([\p{L}\p{N}_.-]+)\/([\p{L}\p{N}_.-]+)#(\p{Nd}+)\n?$/u;

  /** One pull request node, mapped: its state, checks, review and the threads that wait on its author. */
  static from(node: unknown): PythonDict {
    const get = (key: string) => PythonValues.get(node, key);
    const author = PythonValues.get(
      PythonValues.either(get("author"), {}),
      "login",
    );
    const threads = PythonValues.items(
      PythonValues.get(PythonValues.either(get("reviewThreads"), {}), "nodes"),
    ).filter(
      (thread) => !PythonValues.truthy(PythonValues.get(thread, "isResolved")),
    );
    const commit = PythonValues.either(
      PythonValues.get(PullRequests.first(get("commits")), "commit"),
      {},
    );
    const state = PythonValues.item(node, "state") as string;
    const rollup = PythonValues.either(
      PythonValues.get(commit, "statusCheckRollup"),
      {},
    );
    const review = PythonValues.text(get("reviewDecision")).toLowerCase();
    return {
      repo: PythonValues.item(
        PythonValues.item(node, "repository"),
        "nameWithOwner",
      ),
      number: PythonValues.item(node, "number"),
      title: PythonValues.item(node, "title"),
      url: PythonValues.item(node, "url"),
      state:
        PythonValues.truthy(get("isDraft")) && state === "OPEN"
          ? "draft"
          : state.toLowerCase(),
      createdAt: get("createdAt"),
      updatedAt: get("updatedAt"),
      mergedAt: get("mergedAt"),
      closedAt: get("closedAt"),
      author,
      additions: get("additions"),
      deletions: get("deletions"),
      files: get("changedFiles"),
      conflicts: get("mergeable") === "CONFLICTING",
      mergeState: get("mergeStateStatus"),
      checks: (
        PythonValues.either(PythonValues.get(rollup, "state"), "none") as string
      ).toLowerCase(),
      review: review || null,
      unresolved: threads.length,
      awaiting: threads.filter(
        (thread) => PullRequests.lastAuthor(thread) !== author,
      ).length,
    };
  }

  /** Open and draft first, then the most recently updated. Python's sort, so stable. */
  static sort(prs: PythonDict[]): PythonDict[] {
    const keyed = prs.map((pr) => ({
      pr,
      closed: !OPEN.includes(pr.state as string),
      updated: PullRequests.seconds(pr.updatedAt),
    }));
    keyed.sort(
      (a, b) => Number(a.closed) - Number(b.closed) || b.updated - a.updated,
    );
    return keyed.map((entry) => entry.pr);
  }

  /** Seconds since 1970 of a GitHub time; Python's error for a missing one. */
  static seconds(value: unknown): number {
    if (typeof value !== "string")
      throw new Error(
        `'${PythonValues.typeName(value)}' object has no attribute 'replace'`,
      );
    const seconds = Times.epochSeconds(value.replaceAll("Z", "+00:00"));
    if (Number.isNaN(seconds))
      throw new Error(`Invalid isoformat string: '${value}'`);
    return seconds;
  }

  /** One GraphQL query for linked pull requests: p0, p1, … each a repository's pull request. */
  static linkedQuery(refs: readonly string[]): string {
    const parts = refs.map((ref, index) => {
      const [, owner = "", name = "", number = ""] =
        PullRequests.REF.exec(ref) ?? [];
      return `p${index}: repository(owner: ${PythonJson.dumps(owner)}, name: ${PythonJson.dumps(name)}) { pullRequest(number: ${number}) { ${PullRequests.FIELDS} } }`;
    });
    return `{${parts.join(" ")}}`;
  }

  /** The last line gh wrote to stderr, as the failure's words. */
  static failure(stderr: string): Error {
    const lines = PythonText.splitLines(PythonText.strip(stderr));
    return new Error(
      `GitHub didn't answer: ${PythonText.cut(lines.at(-1) ?? "gh failed", 200)}`,
    );
  }

  /** `((x or {}).get("nodes") or [{}])[0]`. */
  private static first(value: unknown): unknown {
    const nodes = PythonValues.get(PythonValues.either(value, {}), "nodes");
    return PythonValues.truthy(nodes)
      ? PythonValues.at(PythonValues.iterate(nodes), 0)
      : {};
  }

  /** Who wrote a thread's last comment. */
  private static lastAuthor(thread: unknown): unknown {
    const comment = PullRequests.first(PythonValues.get(thread, "comments"));
    return PythonValues.get(
      PythonValues.either(PythonValues.get(comment, "author"), {}),
      "login",
    );
  }
}
