"""Tests for herdr.py: parsing `hc` output and transcripts, and the shell script that reads a transcript.

Run with `python3 -m unittest discover -s apps/dashboard-host/tests`.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import herdr  # noqa: E402
import herdr_ask  # noqa: E402

SESSION = "0a1b2c3d-0000-4000-8000-000000000001"


class ParseQuestion(unittest.TestCase):
    def test_question_with_options(self):
        self.assertEqual(herdr.parse_question("answer: Which colour do you prefer? (Red · Blue)"),
                         {"question": "Which colour do you prefer?", "options": ["Red", "Blue"]})

    def test_text_after_a_hook_error(self):
        message = "PreToolUse hook failed: bun: command not found answer: Ship it? (Yes · No · Later)"
        self.assertEqual(herdr.parse_question(message),
                         {"question": "Ship it?", "options": ["Yes", "No", "Later"]})

    def test_brackets_without_options_stay_in_the_question(self):
        self.assertEqual(herdr.parse_question("answer: Merge the change (the second one)?"),
                         {"question": "Merge the change (the second one)?", "options": []})

    def test_a_choice_with_brackets_of_its_own(self):
        self.assertEqual(herdr.parse_question("answer: Which yard? (North (Recommended) · South)"),
                         {"question": "Which yard?", "options": ["North (Recommended)", "South"]})

    def test_no_question(self):
        self.assertIsNone(herdr.parse_question("trust this folder"))
        self.assertIsNone(herdr.parse_question("answer:   "))


class TerminalRecord(unittest.TestCase):
    def test_remote_terminal(self):
        record = herdr.terminal_record({"address": "server/t8", "agent": "claude-code", "cwd": "/Users/x/Repo/kestrel",
                                        "state": "live", "status": "done", "turn": 3, "where": "Kestrel / 1"}, "macbook")
        self.assertEqual(record["address"], "server/t8")
        self.assertEqual(record["machine"], "server")
        self.assertEqual(record["terminal"], "t8")
        self.assertEqual(record["folder"], "kestrel")
        self.assertEqual(record["session"], "Kestrel")
        self.assertEqual(record["tab"], "1")

    def test_local_terminal_gets_this_computers_name(self):
        record = herdr.terminal_record({"address": "t3", "where": "Halcyon / review"}, "macbook")
        self.assertEqual(record["address"], "macbook/t3")
        self.assertEqual(record["machine"], "macbook")
        self.assertEqual(record["space"], "Halcyon")
        self.assertEqual(record["tab"], "review")

    def test_space_name_with_a_slash(self):
        record = herdr.terminal_record({"address": "t5", "where": "Ops / Portal / 2"}, "server")
        self.assertEqual(record["space"], "Ops / Portal")
        self.assertEqual(record["tab"], "2")


def line(**fields) -> str:
    return json.dumps(fields)


class Entries(unittest.TestCase):
    def test_keeps_the_conversation_and_drops_the_rest(self):
        lines = [
            line(type="user", timestamp="t1", message={"role": "user", "content": "Fix the test"}),
            line(type="assistant", timestamp="t2", message={"content": [
                {"type": "thinking", "thinking": "hidden"},
                {"type": "tool_use", "name": "Bash", "input": {"command": "bun test", "description": "Run the tests"}},
            ]}),
            line(type="user", timestamp="t3", message={"content": [{"type": "tool_result", "content": "ok"}]}),
            line(type="assistant", timestamp="t4", message={"content": [{"type": "text", "text": "Fixed."}]}),
            line(type="system", subtype="away_summary", timestamp="t5", content="Tests pass."),
            line(type="attachment", timestamp="t6"),
            line(type="assistant", isSidechain=True, timestamp="t7", message={"content": [{"type": "text", "text": "x"}]}),
            line(type="user", isMeta=True, timestamp="t8", message={"content": "caveat"}),
            "not json",
        ]
        self.assertEqual(herdr.entries(lines), [
            {"role": "user", "at": "t1", "text": "Fix the test"},
            {"role": "tool", "at": "t2", "tool": "Bash", "text": "Run the tests"},
            {"role": "assistant", "at": "t4", "text": "Fixed."},
            {"role": "summary", "at": "t5", "text": "Tests pass."},
        ])

    def test_question_tool_shows_its_question(self):
        lines = [line(type="assistant", timestamp="t", message={"content": [{"type": "tool_use", "name": "AskUserQuestion",
                 "input": {"questions": [{"question": "Which colour?", "options": []}]}}]})]
        self.assertEqual(herdr.entries(lines)[0]["text"], "Which colour?")

    def test_long_text_is_cut(self):
        text = herdr.entries([line(type="user", timestamp="t", message={"content": "x" * 5000})])[0]["text"]
        self.assertEqual(len(text), herdr.TEXT_MAX)
        self.assertTrue(text.endswith("…"))


class DetailEntries(unittest.TestCase):
    def test_each_step_with_an_id_and_tool_calls_with_their_input_and_result(self):
        lines = [
            line(type="user", uuid="u1", timestamp="t1", message={"role": "user", "content": "Fix the test"}),
            line(type="assistant", uuid="a1", timestamp="t2", message={"content": [
                {"type": "thinking", "thinking": "Run it first."},
                {"type": "tool_use", "id": "toolu_1", "name": "Bash",
                 "input": {"command": "bun test", "description": "Run the tests"}},
            ]}),
            line(type="user", uuid="r1", timestamp="t3", message={"content": [
                {"type": "tool_result", "tool_use_id": "toolu_1", "content": [{"type": "text", "text": "1 fail"}],
                 "is_error": True}]}),
            line(type="assistant", uuid="a2", timestamp="t4", message={"content": [{"type": "text", "text": "Fixed."}]}),
            line(type="system", uuid="s1", subtype="away_summary", timestamp="t5", content="Tests pass."),
            line(type="user", uuid="m1", isMeta=True, timestamp="t6", message={"content": "caveat"}),
            line(type="assistant", uuid="x1", isSidechain=True, timestamp="t7",
                 message={"content": [{"type": "text", "text": "x"}]}),
        ]
        self.assertEqual(herdr.detail_entries(lines), [
            {"id": "u1", "role": "user", "at": "t1", "text": "Fix the test"},
            {"id": "a1:0", "at": "t2", "role": "thinking", "text": "Run it first."},
            {"id": "a1:1", "at": "t2", "role": "tool", "tool": "Bash", "text": "Run the tests", "toolUseId": "toolu_1",
             "input": '{\n  "command": "bun test",\n  "description": "Run the tests"\n}'},
            {"id": "r1:0", "at": "t3", "role": "result", "toolUseId": "toolu_1", "text": "1 fail", "isError": True},
            {"id": "a2:0", "at": "t4", "role": "assistant", "text": "Fixed."},
            {"id": "s1", "role": "summary", "at": "t5", "text": "Tests pass."},
        ])

    def test_a_reply_carries_its_id_and_output_tokens(self):
        steps = herdr.detail_entries([line(type="assistant", uuid="a", timestamp="t", message={
            "id": "msg_1", "usage": {"input_tokens": 9, "output_tokens": 420},
            "content": [{"type": "text", "text": "Done."}]})])
        self.assertEqual(steps[0]["messageId"], "msg_1")
        self.assertEqual(steps[0]["outputTokens"], 420)

    def test_long_output_keeps_its_start_and_end(self):
        output = "first line\n" + "x" * 20000 + "\nlast line"
        step = herdr.detail_entries([line(type="user", uuid="r", timestamp="t", message={"content": [
            {"type": "tool_result", "tool_use_id": "toolu_2", "content": output}]})])[0]
        self.assertLessEqual(len(step["text"]), herdr.DETAIL_OUTPUT_MAX)
        self.assertTrue(step["text"].startswith("first line"))
        self.assertTrue(step["text"].endswith("last line"))
        self.assertFalse(step["isError"])

    def test_a_local_command_and_its_output_are_user_steps(self):
        lines = [
            line(type="user", uuid="c1", timestamp="t1", message={"role": "user", "content":
                 "<command-name>/context</command-name>\n<command-message>context</command-message>\n"
                 "<command-args></command-args>"}),
            line(type="system", uuid="o1", subtype="local_command", level="info", timestamp="t2", isMeta=False,
                 content="<local-command-stdout>## Context usage\n| a | b |</local-command-stdout>",
                 commandRun={"command": "context", "args": ""}),
            line(type="system", uuid="o2", subtype="local_command", timestamp="t3", content="  "),
            line(type="system", uuid="o3", subtype="turn_duration", timestamp="t4", content="12s"),
        ]
        self.assertEqual(herdr.detail_entries(lines), [
            {"id": "c1", "role": "user", "at": "t1", "text":
             "<command-name>/context</command-name>\n<command-message>context</command-message>\n"
             "<command-args></command-args>"},
            {"id": "o1", "role": "user", "at": "t2",
             "text": "<local-command-stdout>## Context usage\n| a | b |</local-command-stdout>"},
        ])

    def test_a_long_local_command_output_keeps_its_start_and_end(self):
        output = "<local-command-stdout>## Context usage\n" + "| row |\n" * 5000 + "</local-command-stdout>"
        step = herdr.detail_entries([line(type="system", uuid="o", subtype="local_command", timestamp="t",
                                          content=output)])[0]
        self.assertLessEqual(len(step["text"]), herdr.DETAIL_TEXT_MAX)
        self.assertTrue(step["text"].startswith("<local-command-stdout>## Context usage"))
        self.assertTrue(step["text"].endswith("</local-command-stdout>"))

    def test_a_question_keeps_its_whole_input_past_a_tool_input_limit(self):
        question = {"question": "Which queue?", "header": "Queue", "multiSelect": False,
                    "options": [{"label": "Option %d" % n, "description": "d" * 300} for n in range(12)]}
        block = {"type": "tool_use", "id": "toolu_q", "name": "AskUserQuestion", "input": {"questions": [question]}}
        step = herdr.detail_entries([line(type="assistant", uuid="a", timestamp="t",
                                          message={"content": [block]})])[0]
        self.assertGreater(len(step["input"]), herdr.DETAIL_INPUT_MAX)
        self.assertEqual(json.loads(step["input"]), {"questions": [question]})
        bash = dict(block, name="Bash")
        cut = herdr.detail_entries([line(type="assistant", uuid="b", timestamp="t",
                                         message={"content": [bash]})])[0]
        self.assertLessEqual(len(cut["input"]), herdr.DETAIL_INPUT_MAX)

    def test_an_image_in_a_result_shows_as_a_word(self):
        self.assertEqual(herdr.result_text([{"type": "text", "text": "Saved"}, {"type": "image"}]), "Saved\n[image]")


class ThreadDetail(unittest.TestCase):
    """herdr_thread reads the steps for the chat only when `detail` is true."""

    def setUp(self):
        self.saved = (herdr.hc, herdr.hc_bytes, dict(herdr._local_name))
        herdr._local_name.clear()
        herdr._local_name["name"] = "macbook"
        herdr.hc = lambda *args, timeout=20: json.dumps(
            {"foreground": {"pid": 4242, "argv": ["/usr/local/bin/claude"]}})
        body = line(type="user", uuid="u1", timestamp="t1", message={"content": "Hello"}) + "\n"
        herdr.hc_bytes = lambda *args, timeout=20: (
            "%s\n/x/%s.jsonl\n%d\n0\n%s" % (SESSION, SESSION, len(body), body)).encode()

    def tearDown(self):
        herdr.hc, herdr.hc_bytes = self.saved[0], self.saved[1]
        herdr._local_name.clear()
        herdr._local_name.update(self.saved[2])

    def test_plain_steps_by_default(self):
        got = herdr.thread({"address": "server/t8"})
        self.assertEqual(got["entries"], [{"role": "user", "at": "t1", "text": "Hello"}])

    def test_steps_with_ids_when_asked(self):
        got = herdr.thread({"address": "server/t8", "detail": True})
        self.assertEqual(got["entries"], [{"id": "u1", "role": "user", "at": "t1", "text": "Hello"}])
        self.assertEqual(got["sessionId"], SESSION)
        self.assertEqual(got["from"], 0)


class LastSaid(unittest.TestCase):
    def test_the_last_message_when_nothing_was_typed_after(self):
        read = {"entries": [{"role": "user", "at": "1", "text": "go"},
                            {"role": "assistant", "at": "2", "text": "Do: 1. merge"},
                            {"role": "tool", "at": "3", "tool": "Bash", "text": "x"}]}
        self.assertEqual(herdr.last_said(read), {"at": "2", "text": "Do: 1. merge"})

    def test_nothing_once_the_reader_answered(self):
        read = {"entries": [{"role": "assistant", "at": "1", "text": "Do: 1. merge"},
                            {"role": "user", "at": "2", "text": "done"}]}
        self.assertIsNone(herdr.last_said(read))


class ShortEnds(unittest.TestCase):
    def test_keeps_the_end_of_a_long_message(self):
        text = "start " + "x" * 5000 + " Do: 1. merge it"
        cut = herdr.short_ends(text, 400)
        self.assertTrue(cut.startswith("start"))
        self.assertTrue(cut.endswith("Do: 1. merge it"))
        self.assertLessEqual(len(cut), 400)

    def test_short_text_stays(self):
        self.assertEqual(herdr.short_ends("hello", 400), "hello")


SCREEN = """ ☐ Colour

Which colour do you prefer?

  1. Red
     Select red.
❯ 2. Blue
     Select blue.
  3. Type something.
  4. Chat about this

Enter to select"""


class AnswerCall(unittest.TestCase):
    """herdr_answer: checks the waiting question with `hc get`, then hands the answers to herdr_ask."""

    def setUp(self):
        self.status = {"state": "blocked", "kind": "question", "msg": "answer: Which colour do you prefer? (Red · Blue)"}
        self.saved = (herdr.hc, herdr_ask.answer)
        self.given = []
        herdr.hc = lambda *args, timeout=20: json.dumps({"status": self.status}) if args[0] == "get" else ""
        herdr_ask.answer = lambda address, answers, **_: self.given.append((address, answers))

    def tearDown(self):
        herdr.hc, herdr_ask.answer = self.saved

    def test_a_choice_or_own_words_answers_the_one_question(self):
        got = herdr.answer({"address": "t3", "question": "Which colour do you prefer?", "choice": "Red"})
        self.assertEqual(self.given[-1], ("t3", [{"question": "Which colour do you prefer?", "picks": ["Red"], "other": ""}]))
        self.assertEqual(got["choice"], "Red")
        got = herdr.answer({"address": "t3", "question": "Which colour do you prefer?", "text": " Green "})
        self.assertEqual(self.given[-1][1][0]["other"], "Green")
        self.assertEqual(got["text"], "Green")

    def test_answers_for_every_question_of_a_call(self):
        answers = [{"question": "Which colour do you prefer?", "picks": ["Red"]},
                   {"question": "Which sizes?", "picks": ["S", "M"], "other": "XL"}]
        got = herdr.answer({"address": "t3", "question": "Which colour do you prefer?", "answers": answers})
        self.assertEqual(self.given[-1][1], [{"question": "Which colour do you prefer?", "picks": ["Red"], "other": ""},
                                             {"question": "Which sizes?", "picks": ["S", "M"], "other": "XL"}])
        self.assertTrue(got["answered"])
        self.assertNotIn("choice", got)

    def test_nothing_is_pressed_when_the_question_changed_or_no_answer_is_given(self):
        for args in ({"question": "Which size?", "choice": "Red"}, {"question": "Which colour do you prefer?"},
                     {"question": "Which colour do you prefer?", "answers": [{"picks": ["Red"]}]}):
            with self.assertRaises(herdr.HerdrError):
                herdr.answer({"address": "t3", **args})
        self.status = {"state": "working"}
        with self.assertRaisesRegex(herdr.HerdrError, "no longer waits"):
            herdr.answer({"address": "t3", "question": "Which colour do you prefer?", "choice": "Red"})
        self.assertEqual(self.given, [])


PERMISSION = """ Bash command

   git push -q

 Do you want to proceed?
 ❯ 1. Yes
   2. Yes, and don't ask again for git push commands in /work/kestrel
   3. No, and tell Claude what to do differently (esc)
"""


class Permission(unittest.TestCase):
    """herdr_answer on a permission prompt: the prompt checked against Herdr's message, then a row pressed."""

    def setUp(self):
        self.pressed = []
        self.saved = (herdr.hc, herdr_ask.PAUSE)
        herdr_ask.PAUSE = 0
        herdr.hc = lambda *args, timeout=20: PERMISSION if args[0] == "read" else self.pressed.append(args[2:])

    def tearDown(self):
        herdr.hc, herdr_ask.PAUSE = self.saved

    def test_approve_picks_the_plain_yes(self):
        got = herdr.answer_permission("t3", {"msg": "Approve Bash: git push -q"}, "Approve Bash: git push -q", "Approve")
        self.assertEqual(self.pressed, [("enter",)])
        self.assertEqual(got["choice"], "Approve")

    def test_a_row_is_picked_by_its_label(self):
        got = herdr.answer_permission("t3", {"msg": "Approve Bash: git push -q"}, "Approve Bash: git push -q",
                                      "Yes, and don't ask again for git push commands in /work/kestrel")
        self.assertEqual(self.pressed, [("down", "enter")])
        self.assertTrue(got["choice"].startswith("Yes, and don't ask again"))

    def test_own_words_go_on_the_row_that_takes_them(self):
        got = herdr.answer_permission("t3", {"msg": "Approve Bash: git push -q"}, "Approve Bash: git push -q",
                                      None, " Push to the fork instead ")
        self.assertEqual(self.pressed, [("down", "down"), ("t3", "Push to the fork instead")])
        self.assertEqual(got["text"], "Push to the fork instead")

    def test_a_command_that_holds_answer_is_still_a_permission_prompt(self):
        status = {"state": "blocked", "kind": "permission", "msg": "Approve Bash: echo 'answer: Ready? (a · b)'"}
        herdr.hc = lambda *args, timeout=20: PERMISSION if args[0] == "read" else json.dumps({"status": status})
        detail = herdr.blocked_detail("t3")
        self.assertEqual(detail["kind"], "permission")
        self.assertNotIn("question", detail)
        self.assertEqual(detail["options"][0], "Yes")

    def test_reject_presses_escape(self):
        herdr.answer_permission("t3", {"msg": "Approve Bash: git push -q"}, "Approve Bash: git push -q", "reject")
        self.assertEqual(self.pressed, [("esc",)])

    def test_nothing_is_pressed_when_the_prompt_changed_or_the_choice_is_not_there(self):
        with self.assertRaises(herdr.HerdrError):
            herdr.answer_permission("t3", {"msg": "Approve Bash: rm notes.md"}, "Approve Bash: git push -q", "Approve")
        with self.assertRaises(herdr.HerdrError):
            herdr.answer_permission("t3", {"msg": "Approve Bash: git push -q"}, "Approve Bash: git push -q", "Maybe")
        with self.assertRaises(herdr.HerdrError):
            herdr.answer_permission("t3", {"msg": "Approve Bash: git push -q"}, "Approve Bash: git push -q", None)
        self.assertEqual(self.pressed, [])


class Screen(unittest.TestCase):
    """herdr_screen: `hc read --json` for one terminal, with its history lines."""

    def setUp(self):
        self.ran = []
        self.saved = (herdr.hc, dict(herdr._local_name))
        herdr._local_name.clear()
        herdr._local_name["name"] = "macbook"
        self.answer = json.dumps({"complete": True, "how": "screen", "text": "> ls\n  depot\n> "})

        def fake(*args, timeout=20):
            self.ran.append((args, timeout))
            return self.answer
        herdr.hc = fake

    def tearDown(self):
        herdr.hc = self.saved[0]
        herdr._local_name.clear()
        herdr._local_name.update(self.saved[1])

    def test_reads_a_remote_screen(self):
        got = herdr.screen({"address": "server/t8"})
        self.assertEqual(self.ran, [(("read", "server/t8", "--json"), 10)])
        self.assertEqual(got["address"], "server/t8")
        self.assertEqual(got["machine"], "server")
        self.assertEqual(got["terminal"], "t8")
        self.assertEqual(got["text"], "> ls\n  depot\n> ")
        self.assertTrue(got["complete"])
        self.assertEqual(got["lines"], 0)

    def test_a_local_address_loses_this_computers_name_for_hc_and_keeps_it_in_the_answer(self):
        got = herdr.screen({"address": "macbook/t3"})
        self.assertEqual(self.ran[0][0], ("read", "t3", "--json"))
        self.assertEqual(got["address"], "macbook/t3")

    def test_history_lines_are_passed_and_capped(self):
        herdr.screen({"address": "t3", "lines": 200})
        herdr.screen({"address": "t3", "lines": 5000})
        herdr.screen({"address": "t3", "lines": -4})
        herdr.screen({"address": "t3", "lines": True})
        self.assertEqual([r[0] for r in self.ran], [
            ("read", "t3", "--lines", "200", "--json"),
            ("read", "t3", "--lines", "1000", "--json"),
            ("read", "t3", "--json"),
            ("read", "t3", "--json"),
        ])

    def test_a_bad_address_runs_nothing(self):
        for address in ("", "t3; rm -rf /", "-x", "a/b/c", None):
            with self.assertRaises(herdr.HerdrError):
                herdr.screen({"address": address})
        self.assertEqual(self.ran, [])

    def test_an_answer_without_text_is_an_error(self):
        self.answer = json.dumps({"complete": True})
        with self.assertRaises(herdr.HerdrError):
            herdr.screen({"address": "t3"})
        self.answer = "not json"
        with self.assertRaises(herdr.HerdrError):
            herdr.screen({"address": "t3"})

    def test_a_long_screen_keeps_its_end(self):
        self.answer = json.dumps({"text": "x" * (herdr.SCREEN_TEXT_MAX + 10) + "end"})
        text = herdr.screen({"address": "t3"})["text"]
        self.assertEqual(len(text), herdr.SCREEN_TEXT_MAX)
        self.assertTrue(text.endswith("end"))


class ScreenWithoutHerdr(unittest.TestCase):
    def test_says_herdr_is_not_installed(self):
        saved = herdr.HC
        herdr.HC = "/nonexistent/hc"
        try:
            with self.assertRaisesRegex(herdr.HerdrError, "isn't installed"):
                herdr.screen({"address": "t3"})
        finally:
            herdr.HC = saved


class Events(unittest.TestCase):
    def test_snapshot_then_changes(self):
        seen = {}
        herdr.apply_event({"seq": 1, "terminals": [
            {"address": "t6", "state": "live", "status": {"state": "idle"}}]}, seen)
        before = herdr.status_digest(list(seen.values()))
        herdr.apply_event({"method": "event", "params": {
            "terminal": "t6", "type": "status", "data": {"status": {"state": "blocked", "msg": "answer: Go? (Yes · No)"}}}}, seen)
        after = herdr.status_digest(list(seen.values()))
        self.assertNotEqual(before, after)
        self.assertEqual(seen["t6"]["status"]["state"], "blocked")

    def test_a_working_message_is_not_a_change(self):
        one = herdr.status_digest([{"address": "t1", "state": "live", "status": {"state": "working", "msg": "a"}}])
        two = herdr.status_digest([{"address": "t1", "state": "live", "status": {"state": "working", "msg": "b"}}])
        self.assertEqual(one, two)

    def test_other_lines_are_ignored(self):
        self.assertFalse(herdr.apply_event({"method": "hello"}, {}))


class ThreadScript(unittest.TestCase):
    """Runs the transcript script against a made-up home folder."""

    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        account = os.path.join(self.home.name, ".claude-second")
        os.makedirs(os.path.join(account, "sessions"))
        os.makedirs(os.path.join(account, "projects", "-Users-x-Repo-kestrel"))
        with open(os.path.join(account, "sessions", "4242.json"), "w") as f:
            json.dump({"pid": 4242, "sessionId": SESSION, "cwd": "/Users/x/Repo/kestrel"}, f, separators=(",", ":"))
        self.transcript = os.path.join(account, "projects", "-Users-x-Repo-kestrel", SESSION + ".jsonl")
        with open(self.transcript, "w") as f:
            f.write("first\nsecond\nthird\n")

    def tearDown(self):
        self.home.cleanup()

    def run_script(self, pid: str, after: int, most: int) -> subprocess.CompletedProcess:
        return subprocess.run(["/bin/sh", "-c", herdr.THREAD_SCRIPT, "sh", pid, str(after), str(most)],
                              capture_output=True, env={"HOME": self.home.name, "PATH": "/usr/bin:/bin"})

    def read(self, after: int, most: int) -> list[str]:
        return self.run_script("4242", after, most).stdout.decode().split("\n", 4)

    def test_reads_from_the_cursor(self):
        out = self.read(6, 1000)
        self.assertEqual(out[0], SESSION)
        self.assertEqual(out[1], self.transcript)
        self.assertEqual(out[2:4], ["19", "6"])
        self.assertEqual(out[4], "second\nthird\n")

    def test_a_cut_starts_one_byte_early(self):
        # The last 6 bytes are "third\n"; the byte before them is the newline that ends "second".
        out = self.read(0, 6)
        self.assertEqual(out[3], "12")
        self.assertEqual(out[4], "\nthird\n")

    def test_a_cursor_past_the_end_starts_again(self):
        out = self.read(500, 1000)
        self.assertEqual(out[2:], ["19", "0", "first\nsecond\nthird\n"])

    def test_nothing_new(self):
        self.assertEqual(self.read(19, 1000)[2:], ["19", "19", ""])

    def test_unknown_process(self):
        run = self.run_script("1", 0, 1000)
        self.assertEqual(run.returncode, 3)
        self.assertEqual(run.stdout, b"")


class CompleteLines(unittest.TestCase):
    def test_from_the_cursor_keeps_every_line(self):
        self.assertEqual(herdr.complete_lines(b"a\nb\n", 10, 10), (b"a\nb\n", 10, 14))

    def test_a_cut_on_a_line_start_keeps_the_first_line(self):
        self.assertEqual(herdr.complete_lines(b"\nthird\n", 12, 0), (b"third\n", 13, 19))

    def test_a_cut_inside_a_line_drops_its_part(self):
        self.assertEqual(herdr.complete_lines(b"ond\nthird\n", 9, 0), (b"third\n", 13, 19))

    def test_a_line_still_being_written_waits_for_the_next_read(self):
        self.assertEqual(herdr.complete_lines(b"a\n{\"half", 10, 10), (b"a\n", 10, 12))

    def test_a_cut_with_no_newline_reads_nothing(self):
        self.assertEqual(herdr.complete_lines(b"middle", 5, 0), (b"", 11, 11))


class Send(unittest.TestCase):
    """herdr_send: reads the terminal's state with `hc get`, then pastes the text with `hc send`."""

    def setUp(self):
        self.ran = []
        self.state = "idle"
        self.kind, self.msg = None, None
        self.saved = herdr.hc

        def fake(*args, timeout=20):
            self.ran.append(args)
            if args[0] == "get":
                return json.dumps({"address": "t3", "status": {"app": "claude-code", "state": self.state,
                                                               "kind": self.kind, "msg": self.msg}})
            return json.dumps({"started": True, "status": "idle", "turn": 1}) if args[0] == "send" else ""
        herdr.hc = fake

    def tearDown(self):
        herdr.hc = self.saved

    def test_sends_to_an_agent_that_is_idle_done_or_working(self):
        for state in ("idle", "done", "working"):
            self.ran.clear()
            self.state = state
            got = herdr.send({"address": "macbook/t3", "text": "  move the depot next  "})
            self.assertTrue(got["sent"])
            self.assertEqual(self.ran[-1], ("send", "macbook/t3", "move the depot next", "--json"))

    def test_keeps_line_breaks_for_one_pasted_message(self):
        herdr.send({"address": "t3", "text": "first\nsecond\n"})
        self.assertEqual(self.ran[-1], ("send", "t3", "first\nsecond", "--json"))

    def test_refuses_a_prompt_it_cannot_read_and_types_nothing(self):
        self.state = "blocked"
        self.kind, self.msg = "permission", "Approve Bash: git push -q"
        with self.assertRaisesRegex(herdr.HerdrError, "waits on a prompt Atlas cannot read; answer it from its card"):
            herdr.send({"address": "t3", "text": "yes"})
        self.assertEqual([r[0] for r in self.ran], ["get", "read"])

    def test_gives_a_permission_prompt_the_words_on_its_row_for_them(self):
        self.state = "blocked"
        self.kind, self.msg = "permission", "Approve Bash: git push -q"
        saved, pause = herdr.hc, herdr_ask.PAUSE
        herdr_ask.PAUSE = 0
        herdr.hc = lambda *args, timeout=20: PERMISSION if args[0] == "read" else saved(*args, timeout=timeout)
        try:
            got = herdr.send({"address": "t3", "text": "Push to the fork instead"})
        finally:
            herdr.hc, herdr_ask.PAUSE = saved, pause
        self.assertTrue(got["sent"])
        self.assertEqual(got["text"], "Push to the fork instead")
        self.assertEqual(self.ran[-1], ("send", "--force", "t3", "Push to the fork instead"))

    def test_answers_a_waiting_question_in_own_words(self):
        self.state = "blocked"
        self.kind, self.msg = "question", "answer: Which depot opens first? (North · South)"
        given = []
        saved = herdr_ask.answer
        herdr_ask.answer = lambda address, answers, **_: given.append((address, answers))
        try:
            got = herdr.send({"address": "t3", "text": " Open the west gate first "})
        finally:
            herdr_ask.answer = saved
        self.assertEqual(given, [("t3", [{"question": "Which depot opens first?", "picks": [],
                                          "other": "Open the west gate first"}])])
        self.assertTrue(got["sent"])
        self.assertTrue(got["asAnswer"])
        self.assertNotIn("send", [r[0] for r in self.ran])

    def test_refuses_a_terminal_with_no_agent_state(self):
        self.state = None
        with self.assertRaisesRegex(herdr.HerdrError, "not running an agent"):
            herdr.send({"address": "t3", "text": "ls"})
        self.assertEqual([r[0] for r in self.ran], ["get"])

    def test_never_forces_so_hc_refuses_an_agent_that_blocked_after_the_read(self):
        herdr.send({"address": "t3", "text": "go"})
        self.assertNotIn("--force", self.ran[-1])

    def test_an_answer_that_ran_out_of_time_is_unsure_not_refused(self):
        self.state = "blocked"
        self.kind, self.msg = "question", "answer: Which depot opens first? (North · South)"
        saved = herdr_ask.answer

        def slow(address, answers, **_):
            raise herdr.HerdrTimeout("hc send took longer than 15 seconds")
        herdr_ask.answer = slow
        try:
            got = herdr.send({"address": "t3", "text": "West gate"})
        finally:
            herdr_ask.answer = saved
        self.assertIsNone(got["sent"])
        self.assertTrue(got["unsure"])

    def stop_send(self, screen):
        """hc send runs past HELD_WAIT and is stopped; `hc read` then shows `screen`."""
        waits = []

        def held(*args, timeout=20):
            self.ran.append(args)
            if args[0] == "get":
                return json.dumps({"status": {"state": "idle"}})
            if args[0] == "read":
                return screen
            waits.append(timeout)
            raise herdr.HerdrTimeout("hc send took longer than 10 seconds")
        herdr.hc = held
        return waits

    def test_a_send_held_behind_a_draft_is_held_not_sent(self):
        """hc send waits while a person has a draft in the box; Atlas stops it, which types nothing."""
        waits = self.stop_send("\u276f Earlier prompt\n\n\u2500\u2500\u2500\n\u276f half a sentence\n\u2500\u2500\u2500\n")
        got = herdr.send({"address": "t3", "text": "go"})
        self.assertIs(got["sent"], False)
        self.assertTrue(got["held"])
        self.assertEqual(got["reason"], "someone is typing in that terminal")
        self.assertEqual(waits, [herdr.HELD_WAIT])

    def test_a_stopped_send_with_an_empty_box_is_unsure_not_held(self):
        """Herdr may have typed it just before the stop: Enter empties the box, so Retry could send twice."""
        for screen in ("\u276f go\n\u2500\u2500\u2500\n\u276f \n\u2500\u2500\u2500\n", "$ \n"):
            self.stop_send(screen)
            got = herdr.send({"address": "t3", "text": "go"})
            self.assertIsNone(got["sent"])
            self.assertTrue(got["unsure"])
            self.assertNotIn("held", got)

    def test_a_send_herdr_did_not_say_it_typed_is_unsure(self):
        for out in ('{"started": null, "status": null, "turn": 0}', "", "not json"):
            def answer(*args, timeout=20, out=out):
                if args[0] == "get":
                    return json.dumps({"status": {"state": "idle"}})
                return out
            herdr.hc = answer
            got = herdr.send({"address": "t3", "text": "go"})
            self.assertIsNone(got["sent"])
            self.assertTrue(got["unsure"])
            self.assertNotIn("held", got)

    def test_sends_a_long_message_whole_and_refuses_one_over_the_limit(self):
        text = "x" * 4000 + "\n\n@/tmp/atlas-uploads/t3/up.A/notes.md"
        herdr.send({"address": "t3", "text": text})
        self.assertEqual(self.ran[-1], ("send", "t3", text, "--json"))
        self.ran.clear()
        with self.assertRaisesRegex(herdr.HerdrError, "over 8000 characters"):
            herdr.send({"address": "t3", "text": "x" * (herdr.SEND_MAX + 1)})
        self.assertEqual(self.ran, [])

    def test_a_bad_address_or_no_text_runs_nothing(self):
        for args in ({"address": "t3; rm -rf /", "text": "x"}, {"address": "t3", "text": "  "}):
            with self.assertRaises(herdr.HerdrError):
                herdr.send(args)
        self.assertEqual(self.ran, [])


if __name__ == "__main__":
    unittest.main()
