import { describe, expect, it } from "bun:test";

import { scriptText, styleText, woff2Only } from "./inline";

describe("inline bundle", () => {
  it("keeps a closing script tag inside code from ending the element", () => {
    expect(scriptText('a("</script>")')).toBe('a("<\\/script>")');
    expect(scriptText('a("</SCRIPT>")')).toBe('a("<\\/script>")');
    expect(scriptText("x<!--y")).toBe("x<\\!--y");
  });

  it("writes the replacement character as an escape that means the same in code", () => {
    const mark = String.fromCharCode(0xfffd);
    const code = `[\`${mark}\`, "${mark}", /${mark}/.source]`;
    const safe = scriptText(code);
    expect(safe).not.toContain(mark);
    expect(safe).toBe('[`\\uFFFD`, "\\uFFFD", /\\uFFFD/.source]');
    const [template, string, pattern] = new Function(`return ${safe}`)();
    expect(template).toBe(mark);
    expect(string).toBe(mark);
    expect(new RegExp(pattern).test(mark)).toBe(true);
  });

  it("writes the replacement character in CSS as a CSS escape", () => {
    const mark = String.fromCharCode(0xfffd);
    const safe = styleText(`a::after{content:"${mark}x"}`);
    expect(safe).not.toContain(mark);
    expect(safe).toBe('a::after{content:"\\fffd x"}');
  });

  it("keeps the meaning of a replacement character that was already escaped", () => {
    const mark = String.fromCharCode(0xfffd);
    expect(styleText(`a::after{content:"\\${mark}"}`)).toBe(
      'a::after{content:"\\fffd "}',
    );
    expect(styleText(`a::after{content:"\\\\${mark}"}`)).toBe(
      'a::after{content:"\\\\\\fffd "}',
    );
    const [escaped, afterSlash] = new Function(
      `return ${scriptText(`["\\${mark}", "\\\\${mark}"]`)}`,
    )();
    expect(escaped).toBe(mark);
    expect(afterSlash).toBe(`\\${mark}`);
  });

  it("keeps a closing style tag inside CSS from ending the element", () => {
    expect(styleText('a::after{content:"</style>"}')).toBe(
      'a::after{content:"<\\/style>"}',
    );
  });
});

describe("woff2Only", () => {
  it("drops the WOFF fallback and keeps the WOFF2 source", () => {
    const face =
      'src:url(./files/a-400.woff2) format("woff2"), url(./files/a-400.woff) format("woff");';
    expect(woff2Only(face)).toBe(
      'src:url(./files/a-400.woff2) format("woff2");',
    );
  });
});
