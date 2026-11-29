import { describe, expect, it } from "bun:test";

import { renderToString } from "react-dom/server";

import { LabelOverlay } from "./LabelOverlay.view";

describe("LabelOverlay", () => {
  it("names each body with its real term, hidden from screen readers", () => {
    const html = renderToString(
      <LabelOverlay
        labels={[
          {
            id: "p",
            kind: "planet",
            text: "Billing",
            detail: "planet · workstream",
            x: 1,
            y: 2,
            opacity: 1,
          },
        ]}
      />,
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("Billing");
    expect(html).toContain("planet · workstream");
  });
});
