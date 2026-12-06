/**
 * How the sidebar's routes read a body and answer: JSON both ways, and a
 * refusal in the shape the server runtime reads (a runtime error code and
 * a sentence).
 */

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

/** An answer the server runtime reads: a runtime error code and a sentence. */
export function refusal(status: number, code: string, error: string): Response {
  return new Response(JSON.stringify({ code, error }), {
    status,
    headers: jsonHeaders,
  });
}

/** A JSON answer that no cache keeps. */
export function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: jsonHeaders });
}

/** A body of at most `limit` bytes, parsed; or the refusal to send. */
export async function readJson(
  request: Request,
  limit: number,
): Promise<{ body: unknown } | { refused: Response }> {
  // A JSON content type makes a cross-site request send a preflight, which
  // this server never answers.
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json"))
    return {
      refused: refusal(415, "tool_error", "send the body as application/json"),
    };
  // A declared length over the limit is refused before the body is read.
  if (Number(request.headers.get("content-length") ?? 0) > limit)
    return { refused: refusal(413, "tool_error", "the body is too large") };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > limit)
    return { refused: refusal(413, "tool_error", "the body is too large") };
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { refused: refusal(400, "tool_error", "the body is not JSON") };
  }
}
