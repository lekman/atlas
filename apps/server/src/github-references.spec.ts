import { describe, expect, test } from "bun:test";

import {
  issueUrl,
  parseGithubUrl,
  pullRequestUrl,
  referenceKey,
} from "./github-references";

describe("GitHub addresses", () => {
  test("read an issue or a pull request, in lower case", () => {
    expect(
      parseGithubUrl("https://github.com/Example-Org/Sample-App/issues/7"),
    ).toEqual({ repository: "example-org/sample-app", number: 7 });
    expect(
      parseGithubUrl("https://github.com/example-org/sample-app/pull/12/"),
    ).toEqual({ repository: "example-org/sample-app", number: 12 });
    expect(
      parseGithubUrl("https://www.github.com/example-org/sample-app/pull/12"),
    ).toEqual({ repository: "example-org/sample-app", number: 12 });
  });

  test("give nothing for another host or another kind of page", () => {
    for (const url of [
      "https://github.example/example-org/sample-app/issues/7",
      "http://github.com/example-org/sample-app/issues/7",
      "https://github.com/example-org/sample-app/pull/12/files",
      "https://github.com/example-org/sample-app/discussions/3",
      "https://github.com/example-org/sample-app/issues/0",
      "https://github.com/example-org/sample-app/issues/7x",
      "not an address",
      "",
    ])
      expect(parseGithubUrl(url)).toBeUndefined();
  });

  test("compare by a lower-case key", () => {
    expect(referenceKey("Example-Org/Sample-App", 7)).toBe(
      "example-org/sample-app#7",
    );
  });

  test("build issue and pull request addresses", () => {
    expect(issueUrl("example-org/sample-app", 7)).toBe(
      "https://github.com/example-org/sample-app/issues/7",
    );
    expect(pullRequestUrl("example-org/sample-app", 12)).toBe(
      "https://github.com/example-org/sample-app/pull/12",
    );
  });
});
