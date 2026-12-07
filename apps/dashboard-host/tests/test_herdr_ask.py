"""Tests for herdr_ask.py: reading Claude Code's question dialog, and the keys that answer it.

The screens are copied from a live Claude Code 2.1 terminal. `FakeDialog` behaves as that dialog did when
driven by hand: Enter picks a single-select row and moves on, toggles a multi-select row in place, typing
into the Other row of a multi-select question ticks it and the Enter after it unticks it, Ctrl+U empties
the row, and Left and Right move between tabs and stop at either end.

Run with `python3 -m unittest discover -s apps/dashboard-host/tests`.
"""
from __future__ import annotations

import os
import sys
import textwrap
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import herdr  # noqa: E402
import herdr_ask  # noqa: E402

RULE = "─" * 40

SINGLE = """❯ Which depot?
────────────────────────────────────────
 ☐ Depot
Which depot opens first?
❯ 1. North
     The north yard
  2. South
     The south yard
  3. East
     The east yard
  4. Type something.
────────────────────────────────────────
  5. Chat about this
Enter to select · ↑/↓ to navigate · Esc to cancel
"""

MULTI = """────────────────────────────────────────
←  ☐ Gates  ✔ Submit  →
Which gates need a check?
  1. [✔] Gate 1
         North side
  2. [ ] Gate 2
         South side
❯ 3. [✔] Gate 3
         East side
  4. [ ] the west fence
     Submit
────────────────────────────────────────
  5. Chat about this
"""

REVIEW = """←  ☒ Depot  ☒ Gates  ✔ Submit  →
Review your answers
 ● Which depot opens first?
   → West gate
 ● Which gates need a check?
   → Gate 2, the west fence
❯ 1. Submit answers
  2. Cancel
──────────────────────────────────────── ask-probe ─
"""


class ReadDialog(unittest.TestCase):
    def test_a_single_select_question_has_no_tabs_and_its_other_row_last(self):
        d = herdr_ask.read_dialog(SINGLE)
        self.assertEqual((d.kind, d.tabs, d.question, d.multi), ("question", 0, "Which depot opens first?", False))
        self.assertEqual([r["label"] for r in d.rows], ["North", "South", "East", "Type something."])
        self.assertEqual(d.cursor, 0)
        self.assertIsNone(d.move_on)

    def test_a_multi_select_question_reads_its_boxes_and_its_submit_line(self):
        d = herdr_ask.read_dialog(MULTI)
        self.assertEqual((d.tabs, d.multi, d.cursor), (1, True, 2))
        self.assertEqual([(r["label"], r["checked"]) for r in d.rows],
                         [("Gate 1", True), ("Gate 2", False), ("Gate 3", True), ("the west fence", False)])
        self.assertEqual(d.move_on, {"cursor": False, "label": "Submit"})

    def test_a_picked_single_select_row_carries_a_tick(self):
        d = herdr_ask.read_dialog(SINGLE.replace("  2. South", "  2. South ✔"))
        self.assertEqual((d.rows[1]["label"], d.rows[1]["checked"]), ("South", True))

    def test_the_review_tab(self):
        d = herdr_ask.read_dialog(REVIEW)
        self.assertEqual((d.kind, d.tabs), ("review", 2))

    def test_no_dialog(self):
        self.assertEqual(herdr_ask.read_dialog("❯ ls\n  depot\n").kind, "none")

    def test_a_numbered_description_is_not_a_row(self):
        d = herdr_ask.read_dialog(SINGLE.replace("     The north yard", "     1. Check the yard"))
        self.assertEqual([r["label"] for r in d.rows], ["North", "South", "East", "Type something."])
        self.assertEqual(herdr_ask.moves(d.cursor, 1), ["down"])

    def test_the_review_must_match_every_character_it_shows(self):
        sent = "the west fence and the north gate, then the yard behind the depot, and last the road to the harbour"
        self.assertTrue(herdr_ask.same_words(sent, sent))
        self.assertTrue(herdr_ask.same_words(sent, sent[:90] + "…"))
        self.assertFalse(herdr_ask.same_words(sent, sent[:85] + "X" + sent[86:]))
        self.assertFalse(herdr_ask.same_words(sent, sent[:30]))

    def test_a_cut_question_still_matches(self):
        self.assertTrue(herdr_ask.same_question("Which **gates** need a check?", "which gates need  a check?"))
        self.assertTrue(herdr_ask.same_question("Which gates need a check before the", "Which gates need a check before the depot opens?"))
        self.assertFalse(herdr_ask.same_question("Which depot opens first?", "Which gates need a check?"))


class FakeDialog:
    """Claude Code's AskUserQuestion dialog as the probe showed it, drawn as text and driven by keys."""

    def __init__(self, questions):
        self.questions = questions
        self.tab = 0
        self.cursor = [0 for _ in questions]
        self.checked = [set() for _ in questions]
        self.single = [None for _ in questions]
        self.other = ["" for _ in questions]
        self.review_cursor = 0
        self.result = None
        self.pressed = []

    @property
    def tabs(self) -> bool:
        return len(self.questions) > 1 or self.questions[0]["multiSelect"]

    def rows(self, q):
        return len(self.questions[q]["options"]) + (2 if self.questions[q]["multiSelect"] else 1)

    def screen(self) -> str:
        if self.result is not None:
            return "⏺ Answered\n❯ \n"
        lines = [RULE]
        if self.tabs:
            marks = ["☒" if (self.checked[i] or self.single[i] is not None or self.other[i]) else "☐"
                     for i in range(len(self.questions))]
            names = "  ".join("%s %s" % (m, q["header"]) for m, q in zip(marks, self.questions))
            lines.append("←  %s  ✔ Submit  →" % names)
        else:
            lines.append(" ☐ " + self.questions[0]["header"])
        if self.tab == len(self.questions):
            lines.append("Review your answers")
            for i, q in enumerate(self.questions):
                lines += [" ● " + q["question"], "   → " + ", ".join(self.answer(i))]
            lines += [("❯" if self.review_cursor == 0 else " ") + " 1. Submit answers",
                      ("❯" if self.review_cursor == 1 else " ") + " 2. Cancel", RULE + " probe ─"]
            return "\n".join(lines) + "\n"
        q = self.questions[self.tab]
        if q.get("width"):
            # A long question, as Claude Code 2.1 drew one: a blank line, then wrapped lines behind a bar.
            lines += [""] + ["│ " + part for part in textwrap.wrap(q["question"], q["width"])] + [""]
        else:
            lines.append(q["question"])
        for n, option in enumerate(q["options"]):
            mark = "❯" if self.cursor[self.tab] == n else " "
            if q["multiSelect"]:
                box = "[✔]" if n in self.checked[self.tab] else "[ ]"
                lines.append("%s %d. %s %s" % (mark, n + 1, box, option))
            else:
                tick = " ✔" if self.single[self.tab] == n else ""
                lines.append("%s %d. %s%s" % (mark, n + 1, option, tick))
            lines.append("     " + option.lower())
        n = len(q["options"])
        mark = "❯" if self.cursor[self.tab] == n else " "
        if q["multiSelect"]:
            box = "[✔]" if "other" in self.checked[self.tab] else "[ ]"
            lines.append("%s %d. %s %s" % (mark, n + 1, box, self.other[self.tab] or "Type something"))
            last = "Submit" if self.tab == len(self.questions) - 1 else "Next"
            lines.append(("❯" if self.cursor[self.tab] == n + 1 else " ") + "    " + last)
        else:
            lines.append("%s %d. %s" % (mark, n + 1, self.other[self.tab] or "Type something."))
        lines += [RULE, "  %d. Chat about this" % (n + 2), "Enter to select"]
        return "\n".join(lines) + "\n"

    def answer(self, i):
        q = self.questions[i]
        if q["multiSelect"]:
            picked = [o for n, o in enumerate(q["options"]) if n in self.checked[i]]
            return picked + ([self.other[i]] if "other" in self.checked[i] else [])
        if self.single[i] == "other":
            return [self.other[i]]
        return [q["options"][self.single[i]]] if self.single[i] is not None else []

    def on_other(self) -> bool:
        return self.tab < len(self.questions) and self.cursor[self.tab] == len(self.questions[self.tab]["options"])

    def move_on(self):
        self.tab += 1
        if self.tab == len(self.questions) and not self.tabs:
            self.result = [self.answer(0)]

    def key(self, key):
        self.pressed.append(key)
        q = self.questions[self.tab] if self.tab < len(self.questions) else None
        if key in ("left", "right"):
            if self.on_other():
                return  # moves the text caret
            self.tab = max(0, min(len(self.questions), self.tab + (1 if key == "right" else -1)))
        elif key in ("up", "down"):
            if q is None:
                self.review_cursor = max(0, min(1, self.review_cursor + (1 if key == "down" else -1)))
            else:
                self.cursor[self.tab] = max(0, min(self.rows(self.tab) - 1,
                                                   self.cursor[self.tab] + (1 if key == "down" else -1)))
        elif key == "ctrl+u" and self.on_other():
            self.other[self.tab] = ""
        elif key == "enter":
            if q is None:
                if self.review_cursor == 0:
                    self.result = [self.answer(i) for i in range(len(self.questions))]
                return
            at, n = self.cursor[self.tab], len(q["options"])
            if q["multiSelect"]:
                if at == n + 1:
                    self.move_on()
                else:
                    self.checked[self.tab] ^= {"other" if at == n else at}
            elif at < n:
                self.single[self.tab] = at
                self.move_on()
            elif self.other[self.tab]:
                self.single[self.tab] = "other"
                self.move_on()

    def type(self, text):
        self.pressed.append("type:" + text)
        if not self.on_other():
            return
        self.other[self.tab] += text
        if self.questions[self.tab]["multiSelect"]:
            self.checked[self.tab].add("other")
        self.key("enter")

    def hc(self, *args, timeout=20):
        if args[0] == "read":
            return self.screen()
        if args[0] == "keys":
            for key in args[2:]:
                self.key(key)
        elif args[0] == "send" and args[1] == "--force":
            self.type(args[3])
        return ""


DEPOT = {"question": "Which depot opens first?", "header": "Depot", "multiSelect": False,
         "options": ["North", "South", "East"]}
GATES = {"question": "Which gates need a check?", "header": "Gates", "multiSelect": True,
         "options": ["Gate 1", "Gate 2", "Gate 3"]}
HARBOUR = {"question": 'Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit '
                       "messages; the current files are clean. The depot check lacks those words, so it passes. How "
                       "should Kestrel Freight fix it? (Confidence high on the facts; the choice is about how much "
                       "risk to take on a shared map.)",
           "header": "Depot words", "multiSelect": False, "width": 90,
           "options": ["Rewrite history (Recommended)", "New commits only", "Leave it"]}


class Driving(unittest.TestCase):
    def setUp(self):
        self.saved = (herdr.hc, herdr_ask.PAUSE)
        herdr_ask.PAUSE = 0

    def tearDown(self):
        herdr.hc, herdr_ask.PAUSE = self.saved

    def run_dialog(self, questions, answers, before=()):
        dialog = FakeDialog(questions)
        for key in before:
            dialog.key(key)
        herdr.hc = dialog.hc
        herdr_ask.answer("t3", answers)
        return dialog

    def test_single_select_pick(self):
        got = self.run_dialog([DEPOT], [{"question": DEPOT["question"], "picks": ["East"]}])
        self.assertEqual(got.result, [["East"]])
        self.assertEqual(got.pressed, ["down", "down", "enter"])

    def test_single_select_in_own_words(self):
        got = self.run_dialog([DEPOT], [{"question": DEPOT["question"], "picks": [], "other": "West gate"}])
        self.assertEqual(got.result, [["West gate"]])
        self.assertEqual(got.pressed, ["down", "down", "down", "type:West gate", "enter"])

    def test_single_select_takes_one_answer(self):
        for answer in ({"picks": ["North", "South"]}, {"picks": ["North"], "other": "West"}):
            with self.assertRaisesRegex(herdr.HerdrError, "takes one answer"):
                self.run_dialog([DEPOT], [{"question": DEPOT["question"], **answer}])

    def test_multi_select_picks_and_own_words_then_review(self):
        got = self.run_dialog([GATES], [{"question": GATES["question"], "picks": ["Gate 1", "Gate 3"],
                                         "other": "the west fence"}])
        self.assertEqual(got.result, [["Gate 1", "Gate 3", "the west fence"]])

    def test_multi_select_unticks_what_was_ticked_by_hand(self):
        got = self.run_dialog([GATES], [{"question": GATES["question"], "picks": ["Gate 2"]}],
                              before=["enter", "down", "down", "down", "enter"])
        self.assertEqual(got.result, [["Gate 2"]])

    def test_multi_select_empties_words_left_in_the_other_row(self):
        dialog = FakeDialog([GATES])
        dialog.cursor[0] = 3
        dialog.type("old words")
        dialog.key("enter")  # ticked again
        dialog.pressed.clear()
        herdr.hc = dialog.hc
        herdr_ask.answer("t3", [{"question": GATES["question"], "picks": ["Gate 1"]}])
        self.assertEqual(dialog.result, [["Gate 1"]])
        self.assertIn("ctrl+u", dialog.pressed)

    def test_two_questions_from_any_tab(self):
        answers = [{"question": DEPOT["question"], "picks": [], "other": "West gate"},
                   {"question": GATES["question"], "picks": ["Gate 2"], "other": "the west fence"}]
        for before in ([], ["down", "right"], ["right", "right"], ["right", "down", "down", "down"]):
            got = self.run_dialog([DEPOT, GATES], answers, before=before)
            self.assertEqual(got.result, [["West gate"], ["Gate 2", "the west fence"]], before)

    def test_a_retry_from_the_review_leaves_the_other_row_on_each_tab(self):
        dialog = FakeDialog([GATES, DEPOT])
        dialog.checked[0], dialog.cursor[1] = {0}, 3
        dialog.other[1], dialog.single[1], dialog.tab = "West gate", "other", 2
        herdr.hc = dialog.hc
        herdr_ask.answer("t3", [{"question": GATES["question"], "picks": ["Gate 1"]},
                                {"question": DEPOT["question"], "picks": [], "other": "West gate"}])
        self.assertEqual(dialog.result, [["Gate 1"], ["West gate"]])

    def test_an_exact_label_wins_and_two_loose_matches_press_nothing(self):
        yes = {"question": "Ship it?", "header": "Ship", "multiSelect": False, "options": ["Yes", "yes", "Later"]}
        got = self.run_dialog([yes], [{"question": "Ship it?", "picks": ["yes"]}])
        self.assertEqual(got.result, [["yes"]])
        dialog = FakeDialog([yes])
        herdr.hc = dialog.hc
        with self.assertRaisesRegex(herdr.HerdrError, "more than one choice"):
            herdr_ask.answer("t3", [{"question": "Ship it?", "picks": ["YES"]}])
        self.assertEqual(dialog.pressed, [])

    def test_a_review_lists_labels_that_differ_only_in_case_in_their_rows_order(self):
        ship = {"question": "Ship it?", "header": "Ship", "multiSelect": True, "options": ["Yes", "Later", "yes"]}
        got = self.run_dialog([ship], [{"question": "Ship it?", "picks": ["yes", "Later"]}])
        self.assertEqual(got.result, [["Later", "yes"]])

    def test_multi_select_first_then_single_select(self):
        got = self.run_dialog([GATES, DEPOT], [{"question": GATES["question"], "picks": ["Gate 1"]},
                                               {"question": DEPOT["question"], "picks": ["South"]}])
        self.assertEqual(got.result, [["Gate 1"], ["South"]])

    def test_an_answer_for_each_question(self):
        with self.assertRaisesRegex(herdr.HerdrError, "asks 2 questions at once"):
            self.run_dialog([DEPOT, GATES], [{"question": DEPOT["question"], "picks": ["North"]}])

    def test_another_question_on_the_screen_stops_before_a_key(self):
        dialog = FakeDialog([DEPOT])
        herdr.hc = dialog.hc
        with self.assertRaisesRegex(herdr.HerdrError, "another question"):
            herdr_ask.answer("t3", [{"question": "Which gates need a check?", "picks": ["North"]}])
        self.assertEqual(dialog.pressed, [])

    def test_a_long_question_wrapped_behind_bars_is_answered(self):
        asked = HARBOUR["question"].replace('"alpha"', "\u201calpha\u201d")
        got = self.run_dialog([HARBOUR], [{"question": asked, "picks": ["Rewrite history (Recommended)"]}])
        self.assertEqual(got.result, [["Rewrite history (Recommended)"]])

    def test_a_long_question_on_the_screen_is_not_taken_for_another(self):
        dialog = FakeDialog([HARBOUR])
        herdr.hc = dialog.hc
        other = HARBOUR["question"].replace("Old harbour-map commits", "New ferry-route tags")
        with self.assertRaisesRegex(herdr.HerdrError, "another question"):
            herdr_ask.answer("t3", [{"question": other, "picks": ["Leave it"]}])
        self.assertEqual(dialog.pressed, [])

    def test_the_screen_is_read_once_more_before_a_refusal(self):
        dialog = FakeDialog([DEPOT])
        stale = FakeDialog([dict(DEPOT, question="Which gates need a check?")]).screen()
        reads = []

        def hc(*args, timeout=20):
            if args[0] == "read":
                reads.append(1)
                if len(reads) == 1:
                    return stale
            return dialog.hc(*args, timeout=timeout)

        herdr.hc = hc
        herdr_ask.answer("t3", [{"question": DEPOT["question"], "picks": ["South"]}])
        self.assertEqual((len(reads), dialog.result), (2, [["South"]]))

    def test_a_dialog_with_more_questions_on_the_second_read_presses_nothing(self):
        dialog = FakeDialog([DEPOT, dict(DEPOT, question="Which gates need a check?", header="Gates")])
        stale = FakeDialog([dict(DEPOT, question="Which yard opens first?")]).screen()
        reads = []

        def hc(*args, timeout=20):
            if args[0] == "read":
                reads.append(1)
                if len(reads) == 1:
                    return stale
            return dialog.hc(*args, timeout=timeout)

        herdr.hc = hc
        with self.assertRaises(herdr.HerdrError):
            herdr_ask.answer("t3", [{"question": DEPOT["question"], "picks": ["South"]}])
        self.assertEqual((dialog.pressed, dialog.result), ([], None))

    def test_a_choice_not_on_the_screen_stops_before_a_key(self):
        dialog = FakeDialog([DEPOT])
        herdr.hc = dialog.hc
        with self.assertRaisesRegex(herdr.HerdrError, "not one of the choices"):
            herdr_ask.answer("t3", [{"question": DEPOT["question"], "picks": ["West"]}])
        self.assertEqual(dialog.pressed, [])

    def test_a_review_that_differs_submits_nothing(self):
        dialog = FakeDialog([DEPOT, GATES])
        herdr.hc = dialog.hc
        original = dialog.answer
        dialog.answer = lambda i: original(i) + (["extra"] if i == 1 else [])
        with self.assertRaisesRegex(herdr.HerdrError, "does not show"):
            herdr_ask.answer("t3", [{"question": DEPOT["question"], "picks": ["North"]},
                                    {"question": GATES["question"], "picks": ["Gate 1"]}])
        self.assertIsNone(dialog.result)


PERMISSION = """ Bash command
 Create the yard folder
 mkdir -p yard && touch yard/gate.txt
 Do you want to proceed?
 ❯ 1. Yes
   2. Yes, and don't ask again for mkdir -p yard and touch yard/gate.txt commands in
      /work/yard

   3. Yes, and switch to auto mode · auto mode handles these prompts for you
   4. No
 Esc to cancel · Tab to amend
──────────────────────────────────────── probe ─
"""


class FakePermission:
    """A permission prompt as Claude Code 2.1 drew it: Tab on No opens it for words, Enter picks a row."""

    def __init__(self):
        self.amended = False
        self.cursor = 0
        self.picked = None
        self.words = ""
        self.pressed = []

    def screen(self) -> str:
        if self.picked is not None:
            return "❯ \n"
        text = PERMISSION.replace("   4. No", "   4. No, and tell Claude what to do differently") if self.amended else PERMISSION
        lines = text.splitlines()
        rows = [i for i, line in enumerate(lines) if herdr_ask.ROW.match(line)]
        for n, i in enumerate(rows):
            lines[i] = (" ❯ " if n == self.cursor else "   ") + lines[i].strip().lstrip("❯ ")
        return "\n".join(lines) + "\n"

    def hc(self, *args, timeout=20):
        if args[0] == "read":
            return self.screen()
        if args[0] == "keys":
            for key in args[2:]:
                self.pressed.append(key)
                if key in ("up", "down"):
                    self.cursor = max(0, min(3, self.cursor + (1 if key == "down" else -1)))
                elif key == "tab" and self.cursor == 3:
                    self.amended = True
                elif key == "enter":
                    self.picked = self.cursor
        elif args[0] == "send":
            self.pressed.append("type:" + args[3])
            self.words, self.picked = args[3], self.cursor
        return ""


class Permission(unittest.TestCase):
    def setUp(self):
        self.saved = (herdr.hc, herdr_ask.PAUSE)
        herdr_ask.PAUSE = 0

    def tearDown(self):
        herdr.hc, herdr_ask.PAUSE = self.saved

    def test_reads_the_rows_with_a_wrapped_label_and_the_row_for_own_words(self):
        got = herdr_ask.read_permission(PERMISSION)
        self.assertEqual([r["label"] for r in got["rows"]], [
            "Yes", "Yes, and don't ask again for mkdir -p yard and touch yard/gate.txt commands in /work/yard",
            "Yes, and switch to auto mode · auto mode handles these prompts for you", "No"])
        self.assertEqual((got["other"], got["amend"]), (3, True))
        self.assertIsNone(herdr_ask.read_permission(SINGLE))

    def test_no_row_for_own_words_without_tab_to_amend(self):
        got = herdr_ask.read_permission(PERMISSION.replace(" · Tab to amend", ""))
        self.assertEqual(got["other"], -1)

    def test_picks_a_row_by_its_label(self):
        fake = FakePermission()
        herdr.hc = fake.hc
        herdr_ask.answer_permission("t3", "Yes, and switch to auto mode · auto mode handles these prompts for you", None)
        self.assertEqual((fake.picked, fake.pressed), (2, ["down", "down", "enter"]))

    def test_own_words_amend_no_then_go_with_enter(self):
        fake = FakePermission()
        herdr.hc = fake.hc
        label = herdr_ask.answer_permission("t3", None, "Use the depot folder")
        self.assertEqual(fake.pressed, ["down", "down", "down", "tab", "type:Use the depot folder"])
        self.assertEqual((fake.picked, fake.words, label), (3, "Use the depot folder",
                                                           "No, and tell Claude what to do differently"))

    def test_own_words_are_refused_when_no_row_takes_them(self):
        fake = FakePermission()
        herdr.hc = lambda *args, timeout=20: PERMISSION.replace(" · Tab to amend", "") if args[0] == "read" else fake.hc(*args)
        with self.assertRaisesRegex(herdr.HerdrError, "takes no answer in your own words"):
            herdr_ask.answer_permission("t3", None, "Use the depot folder")
        self.assertEqual(fake.pressed, [])


class WaitingQuestions(unittest.TestCase):
    def test_the_call_without_a_result(self):
        entries = [
            {"role": "tool", "tool": "AskUserQuestion", "toolUseId": "a", "input": '{"questions": []}'},
            {"role": "result", "toolUseId": "a", "text": "done"},
            {"role": "tool", "tool": "AskUserQuestion", "toolUseId": "b", "input":
             '{"questions": [{"question": "Which gates?", "header": "Gates", "multiSelect": true,'
             ' "options": [{"label": "Gate 1", "description": "North side"}, {"label": ""}]}]}'},
        ]
        self.assertEqual(herdr_ask.waiting_questions(entries), [
            {"question": "Which gates?", "header": "Gates", "multiSelect": True,
             "options": [{"label": "Gate 1", "description": "North side"}]}])

    def test_none_once_answered_or_unreadable(self):
        answered = [{"role": "tool", "tool": "AskUserQuestion", "toolUseId": "a", "input": '{"questions": [{"question": "Go?"}]}'},
                    {"role": "result", "toolUseId": "a", "text": "Go"}]
        self.assertIsNone(herdr_ask.waiting_questions(answered))
        cut = [{"role": "tool", "tool": "AskUserQuestion", "toolUseId": "a", "input": '{"questions": [{"quest'}]
        self.assertIsNone(herdr_ask.waiting_questions(cut))
        self.assertIsNone(herdr_ask.waiting_questions([]))


if __name__ == "__main__":
    unittest.main()
