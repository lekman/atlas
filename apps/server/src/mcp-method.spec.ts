import { describe, expect, test } from "bun:test";

import { refuseMcpMethod } from "./mcp-method";

const request = (method: string, path = "/mcp") =>
  new Request(`http://atlas.test${path}`, { method });

describe("refuseMcpMethod", () => {
  test("answers GET and DELETE on /mcp with 405, allowing POST", async () => {
    for (const method of ["GET", "DELETE"]) {
      const response = refuseMcpMethod(request(method));
      expect(response?.status).toBe(405);
      expect(response?.headers.get("allow")).toBe("POST");
      expect(await response?.json()).toMatchObject({
        error: { code: -32000 },
      });
    }
  });

  test("leaves POST on /mcp, and every other path, to the API", () => {
    expect(refuseMcpMethod(request("POST"))).toBeUndefined();
    expect(refuseMcpMethod(request("GET", "/api/health"))).toBeUndefined();
  });
});
