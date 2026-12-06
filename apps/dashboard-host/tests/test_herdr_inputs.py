"""Tests for herdr_inputs.py and its use in herdr.detail_entries: the inputs the chat draws are sent whole up to
a cap, and cut at a line break past it.

Run with `python3 -m unittest discover -s apps/dashboard-host/tests`.
"""
from __future__ import annotations

import json
import os
import sys
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import herdr  # noqa: E402
import herdr_inputs  # noqa: E402

CAP = herdr_inputs.WHOLE_INPUT_MAX


def numbered(count: int, word: str = "line") -> str:
    return "".join("%s %d of the queue file\n" % (word, n) for n in range(count))


def call(uuid: str, name: str, data: dict) -> str:
    return json.dumps({"type": "assistant", "uuid": uuid, "timestamp": "t", "message": {
        "content": [{"type": "tool_use", "id": "toolu_" + uuid, "name": name, "input": data}]}})


class Fit(unittest.TestCase):
    def test_an_input_under_the_cap_is_sent_whole(self):
        data = {"file_path": "/work/depot/queues.ts", "old_string": numbered(200), "new_string": numbered(201)}
        text, cut = herdr_inputs.fit("Edit", data, CAP)
        self.assertGreater(len(text), herdr.DETAIL_INPUT_MAX)
        self.assertEqual(json.loads(text), data)
        self.assertEqual(cut, [])

    def test_an_edit_past_the_cap_keeps_the_start_of_each_text_at_a_line_break(self):
        old, new = numbered(3000), numbered(3000, "row")
        data = {"file_path": "/work/depot/queues.ts", "old_string": old, "new_string": new, "replace_all": False}
        text, cut = herdr_inputs.fit("Edit", data, CAP)
        got = json.loads(text)
        self.assertLessEqual(len(text), CAP)
        self.assertEqual(cut, ["/old_string", "/new_string"])
        self.assertTrue(old.startswith(got["old_string"]) and got["old_string"].endswith("\n"))
        self.assertTrue(new.startswith(got["new_string"]) and got["new_string"].endswith("\n"))
        self.assertGreater(len(text), CAP - 100)
        self.assertEqual((got["file_path"], got["replace_all"]), ("/work/depot/queues.ts", False))

    def test_a_short_text_keeps_whole_and_leaves_its_room_to_the_long_one(self):
        data = {"file_path": "/work/depot/queues.ts", "old_string": "const a = 1;\n", "new_string": numbered(4000)}
        text, cut = herdr_inputs.fit("Edit", data, CAP)
        got = json.loads(text)
        self.assertEqual(cut, ["/new_string"])
        self.assertEqual(got["old_string"], "const a = 1;\n")
        self.assertGreater(herdr_inputs.encoded(got["new_string"]), CAP - 200)

    def test_a_multi_edit_names_each_text_it_cut(self):
        edits = [{"old_string": "a\n", "new_string": "b\n"}, {"old_string": numbered(4000), "new_string": "c\n"}]
        text, cut = herdr_inputs.fit("MultiEdit", {"file_path": "/work/depot/a.ts", "edits": edits}, CAP)
        got = json.loads(text)
        self.assertEqual(cut, ["/edits/1/old_string"])
        self.assertEqual(got["edits"][0], edits[0])
        self.assertEqual(got["edits"][1]["new_string"], "c\n")
        self.assertLessEqual(len(text), CAP)

    def test_a_write_keeps_the_start_of_its_content(self):
        content = numbered(5000)
        text, cut = herdr_inputs.fit("Write", {"file_path": "/work/depot/a.ts", "content": content}, CAP)
        self.assertEqual(cut, ["/content"])
        self.assertTrue(content.startswith(json.loads(text)["content"]))
        self.assertLessEqual(len(text), CAP)

    def test_escapes_count_toward_the_cap(self):
        content = '"quoted"\t\\\n' * 9000
        text, cut = herdr_inputs.fit("Write", {"file_path": "/work/depot/a.txt", "content": content}, CAP)
        self.assertEqual(cut, ["/content"])
        self.assertLessEqual(len(text), CAP)
        self.assertGreater(len(text), CAP - 100)

    def test_a_first_line_longer_than_the_room_is_cut_inside_it(self):
        content = "x" * (CAP * 2)
        text, cut = herdr_inputs.fit("Write", {"file_path": "/work/depot/a.min.js", "content": content}, CAP)
        self.assertEqual(cut, ["/content"])
        self.assertLessEqual(len(text), CAP)
        self.assertGreater(len(json.loads(text)["content"]), CAP - 100)

    def test_a_first_line_full_of_escapes_keeps_as_much_as_fits(self):
        text, cut = herdr_inputs.fit("Write", {"file_path": "/work/depot/a.json", "content": '"' * (CAP * 2)}, CAP)
        self.assertEqual(cut, ["/content"])
        self.assertLessEqual(len(text), CAP)
        self.assertGreater(len(json.loads(text)["content"]), CAP // 2 - 100)

    def test_a_todo_list_whose_first_item_does_not_fit_is_not_drawn(self):
        todos = [{"content": "x" * CAP, "status": "pending", "activeForm": "Doing"}]
        self.assertIsNone(herdr_inputs.fit("TodoWrite", {"todos": todos}, CAP))

    def test_a_todo_list_keeps_its_first_items(self):
        todos = [{"content": "Step %d %s" % (n, "x" * 200), "status": "pending", "activeForm": "Doing"}
                 for n in range(600)]
        text, cut = herdr_inputs.fit("TodoWrite", {"todos": todos}, CAP)
        kept = json.loads(text)["todos"]
        self.assertEqual(cut, ["/todos"])
        self.assertEqual(kept, todos[:len(kept)])
        self.assertLessEqual(len(text), CAP)
        self.assertGreater(len(kept), 100)

    def test_an_input_with_no_text_to_cut_does_not_fit(self):
        self.assertIsNone(herdr_inputs.fit("Edit", {"file_path": "/x" * CAP}, CAP))
        self.assertIsNone(herdr_inputs.fit("Write", {"file_path": "/x" * CAP, "content": "a"}, CAP))

    def test_shares_split_the_room_and_pass_on_what_a_short_text_leaves(self):
        self.assertEqual(herdr_inputs.shares([10, 500, 500], 300), [10, 145, 145])
        self.assertEqual(herdr_inputs.shares([10, 20], 300), [10, 20])


class DetailEntriesDraw(unittest.TestCase):
    def test_a_large_edit_is_sent_whole_and_a_bash_command_is_still_cut(self):
        data = {"file_path": "/work/depot/queues.ts", "old_string": numbered(100), "new_string": numbered(120)}
        bash = {"command": "echo " + "a" * 5000}
        edit, other = herdr.detail_entries([call("a", "Edit", data), call("b", "Bash", bash)])
        self.assertEqual(json.loads(edit["input"]), data)
        self.assertNotIn("inputCut", edit)
        self.assertLessEqual(len(other["input"]), herdr.DETAIL_INPUT_MAX)

    def test_an_edit_past_the_cap_names_its_cut_texts(self):
        data = {"file_path": "/work/depot/queues.ts", "old_string": numbered(3000), "new_string": numbered(3000)}
        step = herdr.detail_entries([call("a", "Edit", data)])[0]
        self.assertEqual(step["inputCut"], ["/old_string", "/new_string"])
        self.assertLessEqual(len(step["input"]), CAP)
        json.loads(step["input"])

    def test_a_page_spends_its_share_on_the_newest_calls(self):
        data = {"file_path": "/work/depot/a.ts", "content": numbered(3000)}
        steps = herdr.detail_entries([call("w%d" % n, "Write", data) for n in range(8)])
        sizes = [len(s["input"]) for s in steps]
        self.assertLessEqual(sum(sizes), herdr_inputs.WHOLE_INPUT_PAGE + herdr.DETAIL_INPUT_MAX * len(steps))
        self.assertLessEqual(sizes[0], herdr.DETAIL_INPUT_MAX)
        self.assertGreater(sizes[-1], CAP - 200)
        for step in steps:
            self.assertEqual(step["inputCut"], ["/content"])
            json.loads(step["input"])


if __name__ == "__main__":
    unittest.main()
