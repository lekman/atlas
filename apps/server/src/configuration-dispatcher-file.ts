import { dispatchRules } from "@atlas/core";
import { z } from "zod/v4";

import {
  defaultDispatcherSettings,
  mergeMethods,
  ruleModes,
  type DispatcherSettings,
} from "./dispatcher-rules";

/** What the dispatcher file sets: the settings over the defaults, and its own name and sweep, when given. */
export interface DispatcherFileSettings {
  settings: DispatcherSettings;
  by?: string;
  sweepOpenAlerts?: boolean;
}

const RuleMode = z.enum(ruleModes);
const MergeMethod = z.enum(mergeMethods);

/**
 * The dispatcher file, kept outside the repository. Every field is
 * optional; what is left out keeps its default.
 *
 * ```json
 * {
 *   "rules": { "merge-approved": "dry", "fix-failed-checks": "on", "alert-by-severity": "on", "nudge-idle-with-work": "dry" },
 *   "mergeMethods": { "default": "squash", "example-org": "rebase", "example-org/ledger": "merge" },
 *   "maxAgeHours": 24,
 *   "sweepOpenAlerts": true,
 *   "by": "atlas-dispatcher",
 *   "idleWithWork": { "idleMinutes": 20, "goneMinutes": 10, "cooldownMinutes": 60 }
 * }
 * ```
 */
const DispatcherFile = z
  .object({
    rules: z.partialRecord(z.enum(dispatchRules), RuleMode).optional(),
    /** `default`, then entries by `owner` or `owner/name`. */
    mergeMethods: z.record(z.string().min(1).max(140), MergeMethod).optional(),
    maxAgeHours: z.number().positive().optional(),
    sweepOpenAlerts: z.boolean().optional(),
    by: z.string().min(1).max(96).optional(),
    /** The `nudge-idle-with-work` rule's thresholds, in minutes. */
    idleWithWork: z
      .object({
        idleMinutes: z.number().positive().optional(),
        goneMinutes: z.number().positive().optional(),
        cooldownMinutes: z.number().positive().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

/** Reads the dispatcher file's text into settings over the defaults. */
export function parseDispatcherFile(text: string): DispatcherFileSettings {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // biome-ignore lint/style/useErrorCause: fixed in the next commit
    throw new Error("ATLAS_DISPATCHER_FILE is not JSON");
  }
  const read = DispatcherFile.safeParse(body);
  if (!read.success)
    throw new Error(
      `ATLAS_DISPATCHER_FILE does not match its shape: ${read.error.issues
        .map((issue) => issue.path.join(".") || issue.message)
        .join(", ")}`,
    );
  const { default: defaultMethod, ...byRepository } =
    read.data.mergeMethods ?? {};
  return {
    settings: {
      rules: { ...defaultDispatcherSettings.rules, ...read.data.rules },
      defaultMergeMethod:
        defaultMethod ?? defaultDispatcherSettings.defaultMergeMethod,
      mergeMethods: Object.fromEntries(
        Object.entries(byRepository).map(([name, method]) => [
          name.toLowerCase(),
          method,
        ]),
      ),
      maxAgeHours:
        read.data.maxAgeHours ?? defaultDispatcherSettings.maxAgeHours,
      idleWithWork: {
        ...defaultDispatcherSettings.idleWithWork,
        ...read.data.idleWithWork,
      },
    },
    ...(read.data.by ? { by: read.data.by } : {}),
    ...(read.data.sweepOpenAlerts !== undefined
      ? { sweepOpenAlerts: read.data.sweepOpenAlerts }
      : {}),
  };
}
