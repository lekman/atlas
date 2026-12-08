/**
 * The event stream from the server, kept open for the page's life.
 *
 * A browser stops for good when a reconnect gets an error status, as a
 * proxy answers while the server restarts. The stream is then reopened,
 * waiting a little longer each time.
 */

/** EventSource.CLOSED, written out so tests need no browser. */
const closedState = 2;
/** How long to wait before reopening a closed stream, doubling up to the longest. */
const firstPause = 1000;
const longestPause = 30_000;

/** What the stream calls for each kind of message it carries. */
export interface StreamListeners {
  /** An event, with its sequence as the message's `lastEventId`. */
  atlas(message: MessageEvent<string>): void;
  /** The task database changed. */
  refresh(): void;
  /** The build of the server that answered. */
  build(message: MessageEvent<string>): void;
}

/**
 * Opens a stream and keeps it open until the returned function is called.
 * `open` is called again for each reopen, so it can start from the last
 * event the page has.
 */
export function followStream(
  open: () => EventSource,
  listeners: StreamListeners,
): () => void {
  let stream = open();
  let retry: ReturnType<typeof setTimeout> | undefined;
  let pause = firstPause;
  let stopped = false;
  const opened = () => {
    pause = firstPause;
  };
  const failed = () => {
    if (stopped || stream.readyState !== closedState) return;
    detach(stream);
    stream.close();
    retry = setTimeout(() => {
      if (stopped) return;
      stream = open();
      attach(stream);
    }, pause);
    pause = Math.min(pause * 2, longestPause);
  };
  const handlers: [string, EventListener][] = [
    ["atlas", listeners.atlas as EventListener],
    ["refresh", () => listeners.refresh()],
    ["build", listeners.build as EventListener],
    ["open", opened],
    ["error", failed],
  ];
  function attach(target: EventSource) {
    for (const [type, handler] of handlers)
      target.addEventListener(type, handler);
  }
  function detach(target: EventSource) {
    for (const [type, handler] of handlers)
      target.removeEventListener(type, handler);
  }
  attach(stream);
  return () => {
    stopped = true;
    clearTimeout(retry);
    detach(stream);
    stream.close();
  };
}
