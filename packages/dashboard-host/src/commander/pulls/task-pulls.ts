import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock, Configuration } from "../../core/types";
import { type PythonDict, PythonValues } from "../python-values";
import type { GitHub } from "../types";
import { PullQueries } from "./pull-queries";
import { PullRequests } from "./pull-requests";

const TRACKER_KEY = /^[A-Z][A-Z0-9]+-\p{Nd}+\n?$/u;
const CACHE_SECONDS = 60;
const TIMEOUT_SECONDS = 25;

/**
 * `task_prs`: a task's pull requests. The ones an agent linked to it when
 * there are any; otherwise those naming its tracker key in its client's
 * organisation, or the tracker itself when it is a pull request. Open ones
 * first, then any merged or closed in the last 30 days. Each answer is kept
 * for 60 seconds, for this instance only.
 */
export class TaskPulls {
  private readonly cache = new Map<string, { at: number; value: PythonDict }>();

  /**
   * @param github `gh api graphql`
   * @param configuration clients.json's GitHub organisations
   * @param clock the cache's age and the 30-day cut-off
   */
  constructor(
    private readonly github: GitHub,
    private readonly configuration: Configuration,
    private readonly clock: Clock,
  ) {}

  /** The pull requests for {key, customer, linked}. */
  async pulls(args: PythonDict): Promise<PythonDict> {
    const key = PythonText.strip(PythonValues.text(args.key));
    const customer = PythonValues.text(args.customer);
    const linked = PythonValues.items(args.linked).filter(
      (ref) => typeof ref === "string",
    );
    const cacheKey = JSON.stringify([key, customer, linked]);
    const hit = this.cache.get(cacheKey);
    if (hit && this.seconds() - hit.at < CACHE_SECONDS) return hit.value;
    if (linked.length) return this.keep(cacheKey, await this.linked(linked));
    const match = PullRequests.REF.exec(key);
    const command = await this.command(key, customer, match);
    if (command === null)
      return {
        prs: [],
        fetchedAt: this.now(),
        note: "no tracker key to search by",
      };
    const run = await this.github.graphql(command, TIMEOUT_SECONDS);
    if (run.exitCode !== 0) throw PullRequests.failure(run.stderr);
    const data = PythonValues.either(
      PythonValues.get(JSON.parse(run.stdout), "data"),
      {},
    );
    const nodes = PullQueries.nodes(data, match !== null);
    const cutoff = this.seconds() - 30 * 86400;
    const prs: PythonDict[] = [];
    for (const node of nodes) {
      if (
        !PythonValues.truthy(node) ||
        !PythonValues.isDict(node) ||
        !Object.hasOwn(node, "number")
      )
        continue;
      const pr = PullRequests.from(node);
      const ended = PythonValues.either(pr.mergedAt, pr.closedAt);
      const open = pr.state === "open" || pr.state === "draft";
      if (
        open ||
        (PythonValues.truthy(ended) && PullRequests.seconds(ended) > cutoff)
      )
        prs.push(pr);
    }
    const out = {
      prs: PullRequests.sort(prs).slice(0, 10),
      linked: false,
      fetchedAt: this.now(),
    };
    return this.keep(cacheKey, out);
  }

  /** The `gh api graphql` arguments: one pull request by its ref, or a search for a tracker key; null for neither. */
  private async command(
    key: string,
    customer: string,
    match: RegExpExecArray | null,
  ): Promise<string[] | null> {
    if (match) return PullQueries.one(match);
    if (!TRACKER_KEY.test(key)) return null;
    const organisations = (await this.configuration.clients()).githubOrgs;
    if (!Object.hasOwn(organisations, customer)) return null;
    return PullQueries.search(key, organisations[customer] as string);
  }

  /** The task's own pull requests, as an agent linked them, whatever their state (30 at most). */
  private async linked(refs: unknown[]): Promise<PythonDict> {
    const valid = refs
      .filter(
        (ref): ref is string =>
          typeof ref === "string" && PullRequests.REF.test(ref),
      )
      .slice(0, 30);
    const query = PullRequests.linkedQuery(valid);
    const run = await this.github.graphql(
      ["-f", `query=${query}`],
      TIMEOUT_SECONDS,
    );
    const data = run.stdout
      ? PythonValues.either(
          PythonValues.get(JSON.parse(run.stdout || "{}"), "data"),
          {},
        )
      : {};
    if (run.exitCode !== 0 && !PythonValues.truthy(data))
      throw PullRequests.failure(run.stderr);
    const prs = Object.values(data as PythonDict)
      .filter(
        (value) =>
          PythonValues.truthy(value) &&
          PythonValues.truthy(PythonValues.get(value, "pullRequest")),
      )
      .map((value) => PullRequests.from((value as PythonDict).pullRequest));
    return { prs: PullRequests.sort(prs), linked: true, fetchedAt: this.now() };
  }

  private keep(cacheKey: string, value: PythonDict): PythonDict {
    this.cache.set(cacheKey, { at: this.seconds(), value });
    return value;
  }

  private now(): string {
    return Times.isoSeconds(this.clock.now());
  }

  private seconds(): number {
    return this.clock.now().getTime() / 1000;
  }
}
