"""Tests for herdr_match.py: a long question as Claude Code draws it still matches the question asked, and
another question does not.

The screen copies the layout of a live Claude Code 2.1 dialog: a blank line under the header, then the
question wrapped behind bars. Its words are invented.

Run with `python3 -m unittest discover -s apps/dashboard-host/tests`.
"""
from __future__ import annotations

import os
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import herdr_ask  # noqa: E402
import herdr_match  # noqa: E402

ASKED = ('Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit messages; '
         "the current files are clean. The depot check lacks those words, so it passes. How should Halcyon Labs "
         "fix it? (Confidence high on the facts; the choice is about how much risk to take on a shared map.)")

SCREEN = """────────────────────────────────────────
 ☐ Depot words

│ Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit messages; the
│ current files are clean. The depot check lacks those words, so it passes. How should Halcyon Labs fix it?
│ (Confidence high on the facts; the choice is about how much risk to take on a shared map.)

❯ 1. Rewrite history (Recommended)
     Replaces the words in every commit, then pushes the map again. Every commit ID changes; each copy
     must be reset.
  2. New commits only
     Checks only the commits of each change from now on.
  3. Leave it
     No change.
  4. Type something.
────────────────────────────────────────
  5. Chat about this
"""


class ScreenText(unittest.TestCase):
    def test_bars_and_markers_go_and_the_lines_join(self):
        self.assertEqual(herdr_match.screen_text(["│ First part", "", "┃  and the rest │", "❯ last"]),
                         "First part and the rest last")

    def test_quotes_dashes_case_and_spaces_compare_alike(self):
        self.assertEqual(herdr_match.squash("Say “alpha” — or ‘beta’"),
                         herdr_match.squash("say \"alpha\" - or 'beta'"))


class SameQuestion(unittest.TestCase):
    def test_a_long_question_wrapped_behind_bars_matches(self):
        dialog = herdr_ask.read_dialog(SCREEN)
        self.assertEqual(dialog.kind, "question")
        self.assertEqual(dialog.rows[0]["label"], "Rewrite history (Recommended)")
        self.assertTrue(herdr_match.same_question(dialog.question, ASKED))

    def test_curly_quotes_in_the_asked_question_match(self):
        dialog = herdr_ask.read_dialog(SCREEN)
        curly = ASKED.replace('"alpha"', "“alpha”").replace('"beta"', "“beta”")
        self.assertTrue(herdr_match.same_question(dialog.question, curly))

    def test_a_word_wrapped_inside_still_matches(self):
        self.assertTrue(herdr_match.same_question("Old harbour-map com\nmits (public)", "Old harbour-map commits (public)"))

    def test_a_question_cut_on_the_screen_matches(self):
        self.assertTrue(herdr_match.same_question(ASKED[:70] + "…", ASKED))
        self.assertTrue(herdr_match.same_question(ASKED[:70], ASKED))

    def test_a_long_shared_start_matches_when_the_ends_are_drawn_apart(self):
        self.assertTrue(herdr_match.same_question(ASKED[:120] + " [link]", ASKED))

    def test_the_same_short_question_ending_in_dots_matches(self):
        self.assertTrue(herdr_match.same_question("Continue...", "Continue..."))
        self.assertTrue(herdr_match.same_question("Continue…", "Continue…"))

    def test_another_question_is_refused(self):
        dialog = herdr_ask.read_dialog(SCREEN)
        other = ASKED.replace("Old harbour-map commits", "New ferry-route tags")
        self.assertFalse(herdr_match.same_question(dialog.question, other))
        self.assertFalse(herdr_match.same_question(dialog.question, "Which depot opens first?"))

    def test_a_short_shared_start_is_not_enough(self):
        self.assertFalse(herdr_match.same_question("Old harbour", ASKED))
        self.assertFalse(herdr_match.same_question("Old harbour-map commits (public) contain gamma", ASKED))

    def test_an_empty_side_never_matches(self):
        self.assertFalse(herdr_match.same_question("", ASKED))
        self.assertFalse(herdr_match.same_question("│ ─────", ASKED))


if __name__ == "__main__":
    unittest.main()
