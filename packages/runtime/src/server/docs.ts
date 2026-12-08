/** The server runtime's `db`: stored documents kept in the Atlas server's SQLite. */
import type { DbApi, DocSnapshot } from "../types";
import type { DocFollowers } from "./follow";
import type { ServerRequest, StoredAnswer } from "./types";

/** Reads and writes stored documents through the server. */
export class ServerDocs {
  /** The route for the stored document at `path`. */
  static route(path: string): string {
    return `/api/sidebar/doc?path=${encodeURIComponent(path)}`;
  }

  /** A snapshot that hands out its own copy of `data`. */
  static snapshot(path: string, exists: boolean, data: unknown): DocSnapshot {
    const copy = exists ? (JSON.parse(JSON.stringify(data)) as unknown) : null;
    return { id: path, exists, data: () => copy } satisfies DocSnapshot;
  }

  /** Reads the document at `path`; a missing field reads as absent or version 0. */
  static async read(
    request: ServerRequest,
    path: string,
  ): Promise<StoredAnswer> {
    const answer = (await request(
      "GET",
      ServerDocs.route(path),
    )) as StoredAnswer;
    return {
      exists: answer.exists === true,
      data: answer.data ?? null,
      version: typeof answer.version === "number" ? answer.version : 0,
    };
  }

  /** The `db` the runtime hands out; each write tells the document's followers. */
  static create(request: ServerRequest, followers: DocFollowers): DbApi {
    return {
      doc(path) {
        return {
          async get() {
            const answer = await ServerDocs.read(request, path);
            return ServerDocs.snapshot(path, answer.exists, answer.data);
          },
          async set(data) {
            const exists = data !== undefined && data !== null;
            // Followers see the value as sent, whatever the caller changes later.
            const sent = exists
              ? (JSON.parse(JSON.stringify(data)) as unknown)
              : null;
            const { version } = (await request(
              "PUT",
              ServerDocs.route(path),
              data,
            )) as { version: number };
            followers.saw(path, version);
            followers.tell(path, exists, sent);
            return null;
          },
          async delete() {
            const { version } = (await request(
              "DELETE",
              ServerDocs.route(path),
            )) as { version: number };
            followers.saw(path, version);
            followers.tell(path, false, null);
            return null;
          },
          onSnapshot(onNext, onError) {
            followers.add(path, onNext);
            ServerDocs.read(request, path).then(
              (answer) => followers.first(path, onNext, answer),
              (error: unknown) => {
                if (followers.has(path, onNext)) onError?.(error);
              },
            );
            return () => followers.remove(path, onNext);
          },
        };
      },
    };
  }
}
