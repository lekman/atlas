"""Tests for herdr_ask.py on the question dialog as Claude Code 2.1.340 and later draw it.

The screens are copied from live 2.1.340 and 2.1.345 terminals. `NewerDialog` behaves as that dialog did
when driven by hand: the keys work as in the older dialog, except that own words typed into a multi-select
question stay ticked and move on to Next, and that one question alone is sent without a review.
"""
from __future__ import annotations

import json
import os
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import test_herdr_ask as older  # noqa: E402
import herdr  # noqa: E402
import herdr_ask  # noqa: E402

RULE = "─" * 40

TABS = RULE + """
  Ask  Gate   Checks   Submit

  │ Which gate opens first? The yard team has asked for both gates to be tested before the
  │ first delivery arrives.
  ❯ 1. North gate (Recommended)
       Faces the yard, and opens
       before the first delivery.
    2. South gate
       1. Faces the road
    3. Type something else

  ↑/↓ to navigate · ←/→ to switch · Enter to select · Esc to cancel
""" + RULE + "\n"

MULTI = RULE + """
  Ask  Gate ✔   Checks ✔   Submit

  Which checks run?
    1. [✔] Smoke
           Quick check that the main paths work
    2. [ ] Load
           Checks behaviour under expected traffic
  ❯ 3. [ ] Type something else
       Next

  ↑/↓ to navigate · Enter to confirm · ctrl+g to edit in VS Code · Esc to cancel
"""

ALONE = RULE + """
  Ask · Gate order

  Which gate opens first?
  ❯ 1. North gate
    2. South gate ✔
    3. Type something else

  ↑/↓ to navigate · enter to select · esc to cancel
"""

REVIEW = RULE + """
  Ask  Gate ✔   Checks ✔   Submit

  Gate:    North gate
  Checks:  Smoke, Load, "my own,
           long words"

  ❯ 1. Submit answers
    2. Cancel

  ↑/↓ to navigate · ←/→ to switch · Enter to select · Esc to cancel
"""


class ReadNewerDialog(unittest.TestCase):
    def test_a_question_behind_tabs(self):
        d = herdr_ask.read_dialog(TABS)
        self.assertEqual((d.kind, d.tabs, d.headers, d.multi, d.cursor), ("question", 2, ["Gate", "Checks"], False, 0))
        self.assertTrue(d.question.startswith("Which gate opens first? The yard"))
        self.assertTrue(d.question.endswith("before the first delivery arrives."))
        self.assertEqual([(r["label"], r["description"]) for r in d.rows],
                         [("North gate (Recommended)", "Faces the yard, and opens before the first delivery."),
                          ("South gate", "1. Faces the road"), ("Type something else", "")])

    def test_a_multi_select_question(self):
        d = herdr_ask.read_dialog(MULTI)
        self.assertEqual((d.headers, d.multi, d.cursor), (["Gate", "Checks"], True, 2))
        self.assertEqual([r["checked"] for r in d.rows], [True, False, False])
        self.assertEqual(d.move_on, {"cursor": False, "label": "Next"})

    def test_one_question_alone_has_no_tabs(self):
        d = herdr_ask.read_dialog(ALONE)
        self.assertEqual((d.kind, d.tabs, d.question), ("question", 0, "Which gate opens first?"))
        self.assertEqual((d.rows[1]["label"], d.rows[1]["checked"]), ("South gate", True))

    def test_the_review(self):
        d = herdr_ask.read_dialog(REVIEW)
        self.assertEqual((d.kind, d.tabs), ("review", 2))
        self.assertEqual(herdr_ask.ask_review(d), ["North gate", 'Smoke, Load, "my own, long words"'])

    def test_words_like_the_dialog_are_no_dialog(self):
        for screen in ("  Ask · Gate\n  ❯ 1. North\n", RULE + "\n  Ask · Gate\n  ❯ 1. North\n",
                       "Ask  the team  first\n  1. North\n  x · Esc to cancel\n"):
            self.assertEqual(herdr_ask.read_dialog(screen).kind, "none")

    def test_the_question_for_the_card(self):
        shown = herdr_ask.screen_question(MULTI)
        self.assertEqual((shown["question"], shown["multiSelect"]), ("Which checks run?", True))
        self.assertEqual(shown["options"][0], {"label": "Smoke", "description": "Quick check that the main paths work"})
        self.assertIsNone(herdr_ask.screen_question(REVIEW))
        self.assertIsNone(herdr_ask.screen_question(older.SINGLE))


class NewerDialog(older.FakeDialog):
    """The dialog as 2.1.340 draws it."""

    @property
    def tabs(self) -> bool:
        return len(self.questions) > 1

    def screen(self) -> str:
        if self.result is not None:
            return "⏺ Answered Claude's questions:\n❯ \n"
        marks = [q["header"] + (" ✔" if self.answer(i) else "") for i, q in enumerate(self.questions)]
        head = "  Ask  %s   Submit" % "   ".join(marks) if self.tabs else "  Ask · " + self.questions[0]["header"]
        lines = [RULE, head, ""]
        foot = ["", "  ↑/↓ to navigate · Esc to cancel", RULE]
        if self.tab == len(self.questions):
            for i, q in enumerate(self.questions):
                own = self.other[i] if "other" in self.checked[i] or self.single[i] == "other" else None
                words = [json.dumps(w) if w == own else w for w in self.answer(i)]
                lines.append("  %s:    %s" % (q["header"], ", ".join(words) or "Not answered"))
            lines += ["", "  %s 1. Submit answers" % ("❯" if self.review_cursor == 0 else " "),
                      "  %s 2. Cancel" % ("❯" if self.review_cursor == 1 else " ")]
            return "\n".join(lines + foot) + "\n"
        q = self.questions[self.tab]
        lines.append("  " + q["question"])
        at, n = self.cursor[self.tab], len(q["options"])
        for i, label in enumerate([*q["options"], self.other[self.tab] or "Type something else"]):
            box = ("[✔] " if (i if i < n else "other") in self.checked[self.tab] else "[ ] ") if q["multiSelect"] else ""
            tick = " ✔" if self.single[self.tab] == i else ""
            lines.append("  %s %d. %s%s%s" % ("❯" if at == i else " ", i + 1, box, label, tick))
            if i < n:
                lines.append("         about " + label)
        if q["multiSelect"]:
            lines.append("  %s    %s" % ("❯" if at == n + 1 else " ", "Next" if self.tabs else "Submit"))
        return "\n".join(lines + foot) + "\n"

    def type(self, text):
        if self.on_other() and self.questions[self.tab]["multiSelect"]:
            self.pressed.append("type:" + text)
            self.other[self.tab] += text
            self.checked[self.tab].add("other")
            self.cursor[self.tab] += 1
            return
        super().type(text)


DEPOT, GATES = older.DEPOT, older.GATES


def given(question, *picks, other=""):
    return {"question": question["question"], "picks": list(picks), "other": other}


class DrivingNewer(unittest.TestCase):
    def setUp(self):
        self.saved = (herdr.hc, herdr_ask.PAUSE)
        herdr_ask.PAUSE = 0

    def tearDown(self):
        herdr.hc, herdr_ask.PAUSE = self.saved

    def dialog(self, *questions, before=()):
        dialog = NewerDialog(list(questions))
        for key in before:
            dialog.key(key)
        herdr.hc = dialog.hc
        return dialog

    def test_one_question_alone(self):
        d = self.dialog(DEPOT)
        herdr_ask.answer("t3", [given(DEPOT, "South")], one_by_one=True)
        self.assertEqual(d.result, [["South"]])

    def test_one_multi_select_question_alone_has_no_review(self):
        d = self.dialog(GATES)
        herdr_ask.answer("t3", [given(GATES, "Gate 2", other='the "west" fence')], one_by_one=True)
        self.assertEqual(d.result, [["Gate 2", 'the "west" fence']])

    def test_every_question_of_a_call_at_once(self):
        d = self.dialog(DEPOT, GATES)
        herdr_ask.answer("t3", [given(DEPOT, other="West"), given(GATES, "Gate 1", "Gate 3", other='the "west" fence')])
        self.assertEqual(d.result, [["West"], ["Gate 1", "Gate 3", 'the "west" fence']])

    def test_one_question_at_a_time_submits_after_the_last(self):
        d = self.dialog(DEPOT, GATES)
        herdr_ask.answer("t3", [given(DEPOT, "North")], one_by_one=True)
        self.assertIsNone(d.result)
        self.assertEqual(herdr_ask.screen_question(d.screen())["question"], GATES["question"])
        herdr_ask.answer("t3", [given(GATES, "Gate 2")], one_by_one=True)
        self.assertEqual(d.result, [["North"], ["Gate 2"]])

    def test_the_question_is_found_on_another_tab(self):
        d = self.dialog(DEPOT, GATES, before=("right", "right"))
        herdr_ask.answer("t3", [given(DEPOT, "East")], one_by_one=True)
        self.assertEqual((d.result, d.tab, d.single[0]), (None, 1, 2))

    def test_the_last_question_first_goes_back_to_the_one_left_out(self):
        d = self.dialog(DEPOT, GATES, before=("right",))
        herdr_ask.answer("t3", [given(GATES, "Gate 2")], one_by_one=True)
        self.assertEqual((d.result, d.tab), (None, 0))
        herdr_ask.answer("t3", [given(DEPOT, "North")], one_by_one=True)
        self.assertEqual(d.result, [["North"], ["Gate 2"]])

    def test_questions_that_start_the_same_are_told_apart(self):
        start = "Should the nightly deployment use the production credentials when deploying to the "
        east, west = ({**DEPOT, "question": start + end, "options": ["Yes", "No"]} for end in ("east region?", "west region?"))
        d = self.dialog(east, west)
        herdr_ask.answer("t3", [given(west, "Yes")], one_by_one=True)
        self.assertEqual((d.result, d.tab, d.single[1]), (None, 0, 0))
        self.assertFalse(d.answer(0))
        d = self.dialog(east, west)
        with self.assertRaisesRegex(herdr.HerdrError, "more than one"):
            herdr_ask.answer("t3", [given({"question": start.strip()}, "Yes")], one_by_one=True)
        self.assertNotIn("enter", d.pressed)

    def test_an_answer_the_review_shows_on_another_row_is_not_submitted(self):
        one, two = DEPOT, {**DEPOT, "question": "And the second delivery?", "header": "Second"}
        d = self.dialog(one, two)
        herdr_ask.answer("t3", [given(one, "North")], one_by_one=True)
        key, slipped = d.key, []

        def slip(name):
            # The cursor moves between the read and the first enter.
            if name == "enter" and not slipped:
                slipped.append(name)
                key("down")
            key(name)

        d.key = slip
        with self.assertRaisesRegex(herdr.HerdrError, "does not show 'North'"):
            herdr_ask.answer("t3", [given(two, "North")], one_by_one=True)
        self.assertIsNone(d.result)

    def test_a_question_on_no_tab_picks_nothing(self):
        d = self.dialog(DEPOT, GATES)
        with self.assertRaisesRegex(herdr.HerdrError, "another question"):
            herdr_ask.answer("t3", [given(older.HARBOUR, "Leave it")], one_by_one=True)
        self.assertNotIn("enter", d.pressed)

    def test_one_answer_to_several_questions_needs_the_card(self):
        d = self.dialog(DEPOT, GATES)
        with self.assertRaisesRegex(herdr.HerdrError, "asks 2 questions"):
            herdr_ask.answer("t3", [given(DEPOT, "North")])
        self.assertEqual(d.pressed, [])


class BlockedOnANewerDialog(unittest.TestCase):
    """What the card gets when the transcript does not hold the waiting call."""

    def setUp(self):
        self.saved = (herdr.hc, herdr.waiting_questions)
        status = {"state": "blocked", "kind": "question", "msg": "answer: Which gate opens first? (North · South)"}
        herdr.hc = lambda *args, timeout=20: MULTI if args[0] == "read" else json.dumps({"status": status})

    def tearDown(self):
        herdr.hc, herdr.waiting_questions = self.saved

    def test_the_card_shows_the_question_on_the_screen(self):
        herdr.waiting_questions = lambda address: None
        detail = herdr.blocked_detail("t3")
        self.assertEqual((detail["question"], detail["options"]), ("Which checks run?", ["Smoke", "Load"]))
        self.assertEqual([q["question"] for q in detail["questions"]], ["Which checks run?"])

    def test_the_transcript_wins_when_it_holds_the_call(self):
        call = [{"question": "Which gate opens first?", "header": "", "multiSelect": False, "options": []}]
        herdr.waiting_questions = lambda address: call
        detail = herdr.blocked_detail("t3")
        self.assertEqual((detail["question"], detail["questions"]), ("Which gate opens first?", call))


if __name__ == "__main__":
    unittest.main()
