/**
 * How the HTTP API answers: JSON that is never cached, the problem shape
 * every refusal uses, and the JSON bodies it reads.
 */

/** The most a posted body may weigh. Events are a sentence, not a document. */
export const maximumBodyBytes = 64 * 1024;

/** The last event the dataset in a response already holds. */
export const sequenceHeader = "x-atlas-sequence";

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

/** A JSON response that is never cached or sniffed. */
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

/** A refusal: the status, a message, and the details when there are any. */
export function problem(
  status: number,
  message: string,
  details?: unknown,
): Response {
  return json({ error: message, ...(details ? { details } : {}) }, status);
}

/** A JSON body of at most `maximumBodyBytes`, or the problem response. */
export async function jsonBody(
  request: Request,
): Promise<{ body: unknown } | { problem: Response }> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json"))
    return { problem: problem(415, "send the body as application/json") };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maximumBodyBytes)
    return { problem: problem(413, "the body is too large") };
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { problem: problem(400, "the body is not JSON") };
  }
}
