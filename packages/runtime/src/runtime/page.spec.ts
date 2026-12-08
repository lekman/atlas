import { describe, expect, it } from "bun:test";

import { createFakeRuntime } from "../fake";
import { PageHosts } from "./page";

const served = {
  document: { querySelector: () => ({ getAttribute: () => "server" }) },
  location: { origin: "https://atlas.example" },
  fetch: async () => Response.json({}),
};

describe("PageHosts.find", () => {
  it("takes window.claude when it has use", () => {
    const claude = createFakeRuntime();
    expect(PageHosts.find({ claude })).toEqual({ host: claude, options: {} });
  });

  it("skips a window.claude without use", () => {
    expect(PageHosts.find({ claude: {} })).toEqual({ host: null, options: {} });
  });

  it("takes the Atlas server's runtime, without connectors", () => {
    const page = PageHosts.find(served);
    expect(page.host).not.toBeNull();
    expect(page.options).toEqual({ connectors: false });
  });

  it("finds none on a plain page", () => {
    expect(PageHosts.find({})).toEqual({ host: null, options: {} });
    expect(PageHosts.find(null)).toEqual({ host: null, options: {} });
  });
});
