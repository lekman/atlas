/** Work done side by side, as the Python host did it with a thread pool. */
export class Parallel {
  /**
   * `fn` for every item, at most `limit` at a time, with the answers in the
   * items' order. A rejection rejects the whole map, as `pool.map` raised.
   */
  static async map<T, R>(
    items: readonly T[],
    limit: number,
    fn: (item: T) => Promise<R>,
  ): Promise<R[]> {
    const answers: R[] = new Array(items.length);
    let next = 0;
    const worker = async () => {
      while (next < items.length) {
        const at = next++;
        answers[at] = await fn(items[at] as T);
      }
    };
    const workers = Array.from(
      { length: Math.max(1, Math.min(limit, items.length)) },
      worker,
    );
    await Promise.all(workers);
    return answers;
  }
}
