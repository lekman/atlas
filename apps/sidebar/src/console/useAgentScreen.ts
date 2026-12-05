import type { Runtime } from "@atlas/runtime";
import type { SessionScreen } from "@atlas/ui/console";
import { useEffect, useRef, useState } from "react";

import { InTurn } from "./in-turn";
import { ScreenPoll, ScreenPoller } from "./screen-poll";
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
 * An agent's terminal screen, read through the dashboard host's
 * `herdr_screen` at the pace `ScreenPace` sets, with backoff on errors. It
 * reads only while `showing` is true (the Terminal view is on screen) and the page is
 * visible, and stops as soon as either turns false. Reads take turns, so
 * a poller started again waits for the last one's read to come back, and
 * a read still waiting its turn when its poller stops never starts. The
 * screen is never stored: it is live or it is nothing.
 */
export function useAgentScreen(
  runtime: Runtime,
  address: string | null,
  showing: boolean,
) {
  const [read, setRead] = useState<{
    address: string | null;
    screen: SessionScreen;
  }>({ address, screen: WAITING });
  const poller = useRef<ScreenPoller | null>(null);
  const [turns] = useState(() => new InTurn());
  const visible = usePageVisible();
  const on = Boolean(address) && showing && visible;
  useEffect(() => {
    if (!on || !address) return;
    const reading = new ScreenPoller(
      (signal) =>
        turns.run(
          () =>
            runtime.call(
              "host:dashboard",
              "herdr_screen",
              { address, lines: ScreenPoll.HISTORY },
              { cache: false },
            ),
          signal,
        ),
      (result) =>
        setRead((before) => ({
          address,
          screen: ScreenPoll.next(
            before.address === address ? before.screen : WAITING,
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
  }, [runtime, address, on, turns]);
  return {
    /** The screen of this address as last read; waiting before the first read. */
    screen: read.address === address ? read.screen : WAITING,
    /** Reads the screen again at once, as after a line was sent. */
    refresh: () => poller.current?.now(),
  };
}
