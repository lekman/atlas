import type { Send } from "../types";

export const credential = {
  tenant: "halcyon.example",
  clientId: "app",
  refreshToken: "first",
};

/** An invented Microsoft that answers each token request with the next of `tokens`, then with a fresh sign-in. */
export function inventedMicrosoft(tokens: object[] = []) {
  const asked: { url: URL; form: URLSearchParams; headers: Headers }[] = [];
  let made = 0;
  const send: Send = async (address, init) => {
    const url = new URL(address);
    const form = new URLSearchParams(String(init.body ?? ""));
    asked.push({ url, form, headers: new Headers(init.headers) });
    if (url.pathname.endsWith("/devicecode"))
      return Response.json({
        device_code: "secret",
        user_code: "HALC7YON",
        verification_uri: "https://login.example/device",
        expires_in: 20,
        interval: 5,
      });
    if (url.pathname.endsWith("/token")) {
      const next = tokens.shift();
      if (next) return Response.json(next, { status: 400 });
      made += 1;
      return Response.json({
        access_token: `access ${made}`,
        refresh_token: `refresh ${made}`,
        expires_in: 3600,
      });
    }
    return Response.json(
      url.pathname.endsWith("/calendar")
        ? { owner: { address: "robin@halcyon.example" } }
        : { value: [{ id: "1", subject: "Stand-up" }] },
    );
  };
  return { asked, send };
}
