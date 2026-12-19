// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import {
  type SessionScreen,
  type TerminalSource,
  Transcript,
} from "@atlas/ui/console";
import { useEffect, useRef, useState } from "react";

import { InTurn } from "./in-turn";
import { ScreenPoll, ScreenPoller, type ScreenResult } from "./screen-poll";
import { type ChatRead, TranscriptPoll } from "./transcript-poll";
import { usePageVisible } from "./usePageVisible";

/** Nothing read yet. */
const WAITING: SessionScreen = { text: null, state: "waiting" };

/** The page's timers. */
const pageTimers = {
  set: (run: () => void, ms: number) => setTimeout(run, ms),
  clear: (handle: unknown) =>
    clearTimeout(handle as ReturnType<typeof setTimeout>),
  now: () => Date.now(),
};

/**
 * An agent's terminal, read through the dashboard host by one poller at
 * the pace `ScreenPace` sets, with backoff on errors. By default it reads
 * the Claude transcript behind the terminal (`herdr_thread`), each read
 * asking only for what was written since the last; with `wantScreen`, or
 * when the host says the terminal has no Claude transcript, it reads the
 * plain screen (`herdr_screen`) instead. Never both. It reads only while
 * `showing` is true and the page is visible. Leaving the Terminal view
 * forgets that a terminal had no transcript, so the next visit tries
 * again. Reads take turns, and nothing is stored.
 */
export function useAgentTerminal(
  runtime: Runtime,
  address: string | null,
  showing: boolean,
  wantScreen = false,
) {
  const [screen, setScreen] = useState({ address, read: WAITING });
  const [chat, setChat] = useState<{ address: string | null; read: ChatRead }>({
    address,
    read: TranscriptPoll.WAITING,
  });
  const [missing, setMissing] = useState<string | null>(null);
  // The chat as last read, for the next read's cursor; the state is for drawing.
  const latest = useRef(chat);
  const poller = useRef<ScreenPoller | null>(null);
  const [turns] = useState(() => new InTurn());
  const visible = usePageVisible();
  const on = Boolean(address) && showing && visible;
  const source: TerminalSource =
    wantScreen || (address !== null && missing === address) ? "screen" : "chat";
  // Forgotten when the view goes, or another terminal opens, so the next visit tries the transcript again.
  useEffect(() => {
    if (!on) setMissing(null);
  }, [on, address]);
  useEffect(() => {
    if (!on || !address) return;
    const call = (tool: string, args: Record<string, unknown>) =>
      runtime.call("host:dashboard", tool, args, { cache: false });
    const chatOf = () =>
      latest.current.address === address
        ? latest.current.read
        : TranscriptPoll.WAITING;
    const reading =
      source === "chat"
        ? new ScreenPoller(
            (signal) => {
              const args = Transcript.args(address, chatOf().book);
              return turns
                .run(() => call("herdr_thread", args), signal)
                .then((value) => ({ value, after: args.after }));
            },
            (result: ScreenResult) => {
              const none = !result.ok && TranscriptPoll.missing(result.error);
              latest.current = {
                address,
                read: none
                  ? TranscriptPoll.WAITING
                  : TranscriptPoll.next(chatOf(), result),
              };
              setChat(latest.current);
              if (none) setMissing(address);
            },
            pageTimers,
            TranscriptPoll.good,
          )
        : new ScreenPoller(
            (signal) =>
              turns.run(
                () =>
                  call("herdr_screen", { address, lines: ScreenPoll.HISTORY }),
                signal,
              ),
            (result) =>
              setScreen((before) => ({
                address,
                read: ScreenPoll.next(
                  before.address === address ? before.read : WAITING,
                  result,
                ),
              })),
            pageTimers,
          );
    poller.current = reading;
    reading.start();
    return () => {
      reading.stop();
      poller.current = null;
    };
  }, [runtime, address, on, source, turns]);
  return {
    /** What the Terminal view draws now. */
    source,
    /** Whether the terminal has no Claude transcript, so the screen shows. */
    noTranscript: address !== null && missing === address,
    /** The screen of this address as last read; waiting before the first read. */
    screen: screen.address === address ? screen.read : WAITING,
    /** The conversation of this address as last read. */
    chat: TranscriptPoll.view(
      chat.address === address ? chat.read : TranscriptPoll.WAITING,
    ),
    /** Reads again at once, as after a line was sent. */
    refresh: () => poller.current?.now(),
  };
}
