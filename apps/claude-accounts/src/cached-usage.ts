/**
 * The usage Claude Code keeps in a folder's `.claude.json`, under
 * `cachedUsageUtilization`, from the last time it asked. It is read with
 * no session running and no credential. The file's shape is Claude Code's
 * own and not documented, so anything unexpected reads as no usage.
 */
import type { UsageLimit } from "@atlas/collector";

/** One window's share used, and when it resets. */
export interface WindowUsage {
  /** Percent of the window used, 0 to 100. */
  percent: number;
  /** When the window resets, ISO 8601. */
  resetsAt: string;
}

/** What a folder's cache says about its account's usage. */
export interface CachedUsageReport {
  /** When Claude Code read it, ISO 8601. */
  at: string;
  /** The five-hour session window, when the cache has one that has not reset. */
  session: WindowUsage | null;
  /** The weekly window for all models, when the cache has one that has not reset. */
  weekly: WindowUsage | null;
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads `cachedUsageUtilization` from a folder's `.claude.json`. */
export class CachedUsage {
  /**
   * The cached usage, or null when there is none, or when it was read for
   * another account than the one the folder is signed in to. A window that
   * has reset since is left out, as its share is no longer true.
   */
  static read(file: Json | null, now: Date): CachedUsageReport | null {
    const cache = file?.cachedUsageUtilization;
    const account = isObject(file?.oauthAccount)
      ? file.oauthAccount.accountUuid
      : undefined;
    if (!isObject(cache) || typeof cache.fetchedAtMs !== "number") return null;
    if (!account || cache.accountUuid !== account) return null;
    const limits = isObject(cache.utilization)
      ? cache.utilization.limits
      : undefined;
    const window = (kind: string): WindowUsage | null => {
      const found = Array.isArray(limits)
        ? limits.find((l) => isObject(l) && l.kind === kind)
        : undefined;
      if (!isObject(found)) return null;
      const { percent, resets_at: resetsAt } = found;
      if (
        typeof percent !== "number" ||
        !Number.isFinite(percent) ||
        percent < 0 ||
        typeof resetsAt !== "string"
      )
        return null;
      const resets = Date.parse(resetsAt);
      if (Number.isNaN(resets) || resets <= now.getTime()) return null;
      return { percent, resetsAt: new Date(resets).toISOString() };
    };
    const fetched = new Date(cache.fetchedAtMs);
    if (Number.isNaN(fetched.getTime())) return null;
    return {
      at: fetched.toISOString(),
      session: window("session"),
      weekly: window("weekly_all"),
    };
  }

  /** A window the cache shows used up, as a usage limit; the weekly one first. */
  static limit(usage: CachedUsageReport | null): UsageLimit | null {
    if (!usage) return null;
    if (usage.weekly && usage.weekly.percent >= 100)
      return { kind: "weekly", resetsAt: usage.weekly.resetsAt, at: usage.at };
    if (usage.session && usage.session.percent >= 100)
      return {
        kind: "session",
        resetsAt: usage.session.resetsAt,
        at: usage.at,
      };
    return null;
  }

  /** The shares in words, as `status` prints them: "weekly 44% used, session 16% used, as of 2026-12-30 07:30 UTC". */
  static words(usage: CachedUsageReport): string {
    const parts = [
      ...(usage.weekly
        ? [`weekly ${Math.round(usage.weekly.percent)}% used`]
        : []),
      ...(usage.session
        ? [`session ${Math.round(usage.session.percent)}% used`]
        : []),
    ];
    const at = `${usage.at.slice(0, 16).replace("T", " ")} UTC`;
    return parts.length
      ? `${parts.join(", ")}, as of ${at}`
      : `no current usage, as of ${at}`;
  }
}
