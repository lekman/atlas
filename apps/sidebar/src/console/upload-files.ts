/** One file as `herdr_upload` takes it: its name and its bytes in base64. */
export interface UploadFile {
  name: string;
  data: string;
}

/** The bytes btoa takes at a time, so a large file never builds one huge argument list. */
const CHUNK = 0x8000;

/**
 * Files attached to a message, on their way to the dashboard host's
 * `herdr_upload`, which writes them beside the agent and answers where
 * each landed. All files go in one call.
 */
export class UploadFiles {
  /** How long an upload waits for the host, in milliseconds: 25 MB over a slow link. */
  static readonly WAIT = 120_000;

  /** Bytes in base64. */
  static base64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += CHUNK)
      binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
    return btoa(binary);
  }

  /** The files as the host takes them. */
  static async encode(
    files: readonly { name: string; arrayBuffer(): Promise<ArrayBuffer> }[],
  ): Promise<UploadFile[]> {
    return Promise.all(
      files.map(async (f) => ({
        name: f.name,
        data: UploadFiles.base64(new Uint8Array(await f.arrayBuffer())),
      })),
    );
  }

  /** Where each file landed, from the host's answer, or null when the answer says nothing of it. */
  static paths(answer: unknown, count: number): string[] | null {
    const paths = (answer as { paths?: unknown } | null)?.paths;
    if (!Array.isArray(paths) || paths.length !== count) return null;
    return paths.every((p) => typeof p === "string" && p.startsWith("/"))
      ? (paths as string[])
      : null;
  }
}
