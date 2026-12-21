// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import {
  type CommanderRequest,
  pickUpdate,
  type RequestAction,
} from "@atlas/ui/sidebar";

import { CommanderArgs } from "./commander-args";
import { CommanderFailures } from "./commander-failures";
import { type CommanderDeps, CommanderInbox } from "./commander-inbox";

/** What a request is about: a ref, a title, and the answer it carries. */
export interface RequestSubject {
  ref: string;
  title: string;
  answer?: CommanderRequest["answer"];
  /** Keeps its failures on its own record: never queued in the phone inbox, and never the shared error. */
  own?: boolean;
}

/** Why a request that keeps its own failures cannot go: it never goes through the inbox. */
const NO_HOST = "This needs the dashboard host on your Mac.";

/** Sends Commander requests through the local server, or through the phone inbox. */
export class CommanderSend {
  /** Marks a request failed, with the reason it shows. */
  static fail(deps: CommanderDeps, id: string, summary: string): void {
    deps.patch(id, {
      state: "failed",
      updatedAt: new Date().toISOString(),
      summary,
    });
  }

  /**
   * Sends one request: to the local server where the page has one, else to
   * the phone inbox. Its record is kept from the moment it is sent, under
   * the id this resolves to.
   */
  static async request(
    deps: CommanderDeps,
    subject: RequestSubject,
    action: RequestAction,
    tool: string,
    buildArgs: (id: string) => Record<string, unknown>,
  ): Promise<string> {
    const id = CommanderArgs.id();
    const now = new Date().toISOString();
    const { ref, title } = subject;
    deps.setError(null);
    deps.update(
      (held) => ({
        ...held,
        [id]: {
          id,
          ref,
          action,
          title,
          ...(subject.answer ? { answer: subject.answer } : {}),
          state: "sending",
          summary: "",
          worker: null,
          requestedAt: now,
          updatedAt: now,
        },
      }),
      false,
    );
    const args = buildArgs(id);
    const viaInbox = () =>
      CommanderInbox.queue(
        deps,
        { id, ref, action, title },
        tool,
        args,
        "In the inbox; the Mac mini picks it up within a minute.",
      );
    if (!deps.runtime.present) {
      if (subject.own) CommanderSend.fail(deps, id, NO_HOST);
      else await viaInbox();
      return id;
    }
    try {
      const answer = (await deps.runtime.call("host:dashboard", tool, args, {
        cache: false,
      })) as { request?: Record<string, unknown> } | null;
      const got = pickUpdate(answer?.request ?? {});
      deps.patch(id, {
        ...got,
        state: got.state ?? "received",
        id,
        ref,
        title,
      });
    } catch (err) {
      const refusal = CommanderFailures.refused(err, action);
      if (subject.own && refusal.kind !== "failed") {
        const why = refusal.kind === "error" ? refusal.message : NO_HOST;
        CommanderSend.fail(deps, id, why);
        return id;
      }
      if (refusal.kind === "inbox") {
        await viaInbox();
        return id;
      }
      if (refusal.kind === "error") {
        deps.update(({ [id]: _gone, ...rest }) => rest, false);
        deps.setError(refusal.message);
        return id;
      }
      CommanderSend.fail(deps, id, refusal.summary);
    }
    return id;
  }
}
