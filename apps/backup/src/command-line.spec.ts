import { expect, test } from "bun:test";

import { CommandLine } from "./command-line";

test("a quoted argument stays whole and nothing is expanded", () => {
  expect(CommandLine.split(`security -s "two words" 'a b' $HOME`)).toEqual([
    "security",
    "-s",
    "two words",
    "a b",
    "$HOME",
  ]);
});
