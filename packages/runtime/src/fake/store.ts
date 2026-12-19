// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
/** The fake's data store: documents in memory, and every listener told about each write. */
import type { DbApi, DocSnapshot } from "../types";

/** An in-memory store that behaves like the VS Code shim's. */
export class FakeStore {
  /** A deep copy through JSON, so the page never shares objects with the store. `undefined` reads as `null`. */
  static copy(data: unknown): unknown {
    return data === undefined || data === null
      ? null
      : (JSON.parse(JSON.stringify(data)) as unknown);
  }

  /** The document at `path` as `docs` holds it now. */
  static snapshot(docs: Map<string, unknown>, path: string): DocSnapshot {
    const data = docs.get(path);
    return {
      id: path,
      exists: data !== undefined && data !== null,
      data: () => FakeStore.copy(data),
    };
  }

  /** A store over `docs`, which it changes in place. */
  static create(docs: Map<string, unknown>): DbApi {
    const listeners = new Map<string, Set<(s: DocSnapshot) => void>>();
    const snap = (path: string) => FakeStore.snapshot(docs, path);
    const notify = (path: string) => {
      for (const fn of [...(listeners.get(path) ?? [])]) fn(snap(path));
    };
    return {
      doc(path) {
        return {
          get: async () => snap(path),
          set: async (data) => {
            docs.set(path, FakeStore.copy(data));
            notify(path);
          },
          delete: async () => {
            docs.delete(path);
            notify(path);
          },
          onSnapshot(onNext) {
            let set = listeners.get(path);
            if (!set) listeners.set(path, (set = new Set()));
            set.add(onNext);
            queueMicrotask(() => {
              if (set.has(onNext)) onNext(snap(path));
            });
            return () => {
              set.delete(onNext);
            };
          },
        };
      },
    };
  }
}
