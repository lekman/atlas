/**
 * Work that runs one piece at a time, in the order it was asked for, as the
 * Python host's `threading.Lock` serialised it. A failure reaches its own
 * caller only, and the next piece still runs.
 */
export class SerialWork {
  private running: Promise<void> = Promise.resolve();

  /** Runs `work` once everything asked for before it has finished. */
  async run<T>(work: () => Promise<T>): Promise<T> {
    const before = this.running;
    let release: () => void = () => undefined;
    this.running = new Promise<void>((resolve) => {
      release = resolve;
    });
    await before;
    try {
      return await work();
    } finally {
      release();
    }
  }
}
