import { expect, test } from "bun:test";

import { MicrosoftTokens } from "./microsoft-tokens";
import { credential, inventedMicrosoft } from "./tests/microsoft";

test("a request goes to the tenant's own address, as the person's app", async () => {
  const { asked, send } = inventedMicrosoft();
  await MicrosoftTokens.post(credential, "devicecode", { scope: "x" }, send);
  expect(asked[0]?.url.href).toBe(
    "https://login.microsoftonline.com/halcyon.example/oauth2/v2.0/devicecode",
  );
  expect(String(asked[0]?.form)).toBe("client_id=app&scope=x");
});

test("a tenant that would change the address is refused before anything is sent", async () => {
  const { asked, send } = inventedMicrosoft();
  for (const tenant of ["", "a/b", "../x", "a.", "a?b"])
    await expect(
      MicrosoftTokens.post({ ...credential, tenant }, "token", {}, send),
    ).rejects.toThrow("the tenant must be");
  expect(asked).toEqual([]);
});
