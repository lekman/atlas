// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { askKey } from "@atlas/ui/sidebar";

import { CommanderArgs } from "./commander-args";
import type { CommanderDeps } from "./commander-inbox";
import { CommanderSend } from "./commander-send";
import type { Commander } from "./useCommander";
import { WaitingRefresh } from "./waiting-refresh";

/** The requests a person makes from a task, a tracker item or an ask. */
export type CommanderActionSet = Pick<
  Commander,
  "send" | "plan" | "triage" | "intention" | "planTracker" | "answer"
>;

/** Commander's actions, each one request over the records `deps` keeps. */
export class CommanderActions {
  /** The actions for one set of records. */
  static of(deps: CommanderDeps): CommanderActionSet {
    return {
      send: async (item, action) => {
        if (!item.ref) return;
        await CommanderSend.request(
          deps,
          { ref: item.ref, title: item.title },
          action,
          "commander_send",
          (id) => CommanderArgs.send(item, action, id),
        );
      },
      plan: async (item) => {
        if (!item.ref) return;
        await CommanderSend.request(
          deps,
          { ref: item.ref, title: item.title },
          "plan",
          "commander_plan",
          (id) => CommanderArgs.plan(item, id),
        );
      },
      triage: async (count) => {
        if (!deps.runtime.present) {
          deps.setError(
            "Triage works in the Claude desktop app on your Mac, with the local dashboard server running.",
          );
          return;
        }
        await CommanderSend.request(
          deps,
          {
            ref: "triage",
            title: `Triage ${count} ungraded task${count === 1 ? "" : "s"}`,
          },
          "triage",
          "commander_triage",
          (id) => ({ id }),
        );
      },
      intention: async (day) => {
        await CommanderSend.request(
          deps,
          {
            ref: `intention:${day}`,
            title: "Set today's intention",
            own: true,
          },
          "intention",
          "commander_intention",
          (id) => ({ id, day }),
        );
      },
      planTracker: async (item) => {
        await CommanderSend.request(
          deps,
          { ref: `${item.system}:${item.key}`, title: item.title },
          "plan",
          "commander_plan",
          (id) => CommanderArgs.tracker(item, id),
        );
      },
      answer: async (item, answer) => {
        const ref = askKey(item);
        if (!ref) return false;
        const own = await CommanderSend.request(
          deps,
          { ref, title: item.ask ?? item.title ?? "", answer },
          "answer",
          "commander_answer",
          (id) => CommanderArgs.answer(item, ref, answer, id),
        );
        // This request's own record, read from the live copy: a newer
        // request for the same ask must not answer for it.
        const sent = deps.held()[own];
        const went = sent?.action === "answer" && sent.state !== "failed";
        // An answer or a dismiss changes what waits, so read it again now.
        if (went) WaitingRefresh.notify();
        return went;
      },
    };
  }
}
