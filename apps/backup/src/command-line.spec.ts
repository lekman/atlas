import { expect, test } from "bun:test";

import { CommandLine } from "./command-line";

test("quotes inside an argument hold its spaces, and a lone quote is kept", () => {
  expect(
    CommandLine.split(`a -s backup" key" --x='1 2' "" "it's" don't`),
  ).toEqual(["a", "-s", "backup key", "--x=1 2", "", "it's", "don't"]);
});

test("a quoted argument stays whole and nothing is expanded", () => {
  expect(CommandLine.split(`security -s "two words" 'a b' $HOME`)).toEqual([
    "security",
    "-s",
    "two words",
    "a b",
    "$HOME",
  ]);
});
