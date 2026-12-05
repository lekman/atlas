import { describe, expect, it } from "bun:test";

import { ScreenText } from "./screen-text";

describe("ScreenText.clean", () => {
  it("keeps plain text, line breaks and tabs as they are", () => {
    expect(ScreenText.clean("> ls\n\tdepot\tyard\n")).toBe(
      "> ls\n\tdepot\tyard\n",
    );
  });

  it("removes colour and cursor sequences", () => {
    expect(ScreenText.clean("\u001b[1;32m● Done\u001b[0m\u001b[2K")).toBe(
      "● Done",
    );
  });

  it("removes a title or link sequence, ended by BEL or ST", () => {
    expect(ScreenText.clean("\u001b]0;depot\u0007ok")).toBe("ok");
    expect(
      ScreenText.clean(
        "\u001b]8;;https://a.example\u001b\\link\u001b]8;;\u001b\\",
      ),
    ).toBe("link");
  });

  it("removes DCS, SOS, PM and APC sequences with their payload", () => {
    expect(ScreenText.clean("before\u001bPpayload\u001b\\after")).toBe(
      "beforeafter",
    );
    for (const opener of ["X", "^", "_"])
      expect(ScreenText.clean(`a\u001b${opener}hidden\u0007b`)).toBe("ab");
  });

  it("removes every other control character, C1 and DEL included", () => {
    expect(ScreenText.clean("a\u0000b\u0007c\u0008d\u007fe\u009bf")).toBe(
      "abcdef",
    );
  });

  it("turns carriage returns into line breaks", () => {
    expect(ScreenText.clean("one\r\ntwo\rthree")).toBe("one\ntwo\nthree");
  });

  it("leaves markup as the characters it is", () => {
    expect(ScreenText.clean("<img src=x onerror=alert(1)>")).toBe(
      "<img src=x onerror=alert(1)>",
    );
  });
});

describe("ScreenText.read", () => {
  it("reads the host's answer and cleans its text", () => {
    expect(
      ScreenText.read({
        address: "server/t8",
        text: "\u001b[31m> \u001b[0m",
        complete: true,
        how: "screen",
        fetchedAt: "2026-10-19T09:30:00Z",
      }),
    ).toEqual({
      address: "server/t8",
      text: "> ",
      complete: true,
      fetchedAt: "2026-10-19T09:30:00Z",
    });
  });

  it("counts a screen as complete unless the host says it is not", () => {
    expect(ScreenText.read({ address: "t3", text: "" })?.complete).toBe(true);
    expect(
      ScreenText.read({ address: "t3", text: "", complete: false })?.complete,
    ).toBe(false);
  });

  it("refuses anything without an address and text", () => {
    expect(ScreenText.read(null)).toBeNull();
    expect(ScreenText.read({ address: "t3" })).toBeNull();
    expect(ScreenText.read({ text: "x" })).toBeNull();
  });
});
