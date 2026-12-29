/** Runs delivery passes one at a time, on demand and on a timer. */
import {
  type DeliveryContext,
  deliveryPass,
  failureName,
} from "./question-delivery";

/** Runs and schedules delivery passes. */
export interface DeliveryScheduler {
  /** Runs a pass after any pass in progress. Never rejects. */
  deliver(): Promise<void>;
  /** Runs `deliver` every `seconds` until `stop`. */
  start(seconds: number): void;
  stop(): void;
}

/** Creates a scheduler that passes over `context`. */
export function createDeliveryScheduler(
  context: DeliveryContext,
): DeliveryScheduler {
  let timer: ReturnType<typeof setInterval> | undefined;
  let running: Promise<void> | undefined;
  const scheduler: DeliveryScheduler = {
    deliver() {
      // One pass at a time; a call during a pass waits for that pass, then runs.
      const next = (running ?? Promise.resolve())
        .then(() => deliveryPass(context))
        .catch((error: unknown) => {
          context.log(`question delivery failed (${failureName(error)})`);
        });
      running = next;
      return next;
    },
    start(seconds) {
      if (timer) return;
      timer = setInterval(() => void scheduler.deliver(), seconds * 1000);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
  };
  return scheduler;
}
