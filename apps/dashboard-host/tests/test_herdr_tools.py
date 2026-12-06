"""Tests for herdr_commands.py and herdr_upload.py: the slash menu's list and the files sent with a message.

Run with `python3 -m unittest discover -s apps/dashboard-host/tests`.
"""
from __future__ import annotations

import base64
import io
import json
import os
import subprocess
import sys
import tarfile
import tempfile
import unittest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import herdr  # noqa: E402
import herdr_commands  # noqa: E402
import herdr_upload  # noqa: E402

SESSION = "0a1b2c3d-0000-4000-8000-000000000002"


def write(path: str, text: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


class CommandsScript(unittest.TestCase):
    """Runs the script that lists commands against a made-up home folder and project."""

    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        home = self.home.name
        account = os.path.join(home, ".claude")
        project = os.path.join(home, "work", "depot")
        write(os.path.join(account, "sessions", "77.json"),
              json.dumps({"pid": 77, "sessionId": SESSION, "cwd": project}, separators=(",", ":")))
        write(os.path.join(account, "commands", "deploy.md"),
              "---\ndescription: Deploy the depot\n---\nSECRET BODY\n")
        write(os.path.join(account, "skills", "notes", "SKILL.md"),
              "---\nname: notes\ndescription: >\n  Write meeting notes\n---\nBODY\n")
        write(os.path.join(project, ".claude", "commands", "check.md"), "No front matter at all\n")
        plugin = os.path.join(account, "plugins", "cache", "kit", "git", "1.0.0")
        write(os.path.join(plugin, "skills", "commit", "SKILL.md"),
              "---\nname: commit\ndescription: \"Commit the changes\"\n---\nBODY\n")
        off = os.path.join(account, "plugins", "cache", "kit", "off", "1.0.0")
        write(os.path.join(off, "skills", "hidden", "SKILL.md"), "---\nname: hidden\n---\n")
        write(os.path.join(account, "plugins", "installed_plugins.json"), json.dumps({"plugins": {
            "git@kit": [{"installPath": plugin}], "off@kit": [{"installPath": off}]}}, indent=2))
        write(os.path.join(account, "settings.json"),
              json.dumps({"enabledPlugins": {"git@kit": True, "off@kit": False}}, indent=2))

    def tearDown(self):
        self.home.cleanup()

    def run_script(self) -> str:
        run = subprocess.run(["/bin/sh", "-c", herdr_commands.COMMANDS_SCRIPT, "sh", "77"], capture_output=True,
                             env={"HOME": self.home.name, "PATH": "/usr/bin:/bin"})
        return run.stdout.decode()

    def test_lists_user_project_and_enabled_plugin_commands(self):
        found = {c["name"]: c for c in herdr_commands.parse(self.run_script())}
        self.assertEqual(found["/deploy"], {"name": "/deploy", "description": "Deploy the depot", "source": "user"})
        self.assertEqual(found["/notes"]["description"], "Write meeting notes")
        self.assertEqual(found["/check"]["source"], "project")
        self.assertEqual(found["/git:commit"], {"name": "/git:commit", "description": "Commit the changes",
                                                "source": "plugin"})
        self.assertNotIn("/off:hidden", found)
        self.assertEqual(found["/clear"]["source"], "built-in")

    def test_reads_compact_plugin_records_as_indented_ones(self):
        indented = herdr_commands.parse(self.run_script())
        path = os.path.join(self.home.name, ".claude", "plugins", "installed_plugins.json")
        with open(path) as f:
            records = json.load(f)
        write(path, json.dumps(records, separators=(",", ":")))
        self.assertEqual(herdr_commands.parse(self.run_script()), indented)
        self.assertNotIn("/git:hidden", [c["name"] for c in indented])

    def test_reads_out_nothing_but_names_and_descriptions(self):
        out = self.run_script()
        self.assertNotIn("SECRET", out)
        self.assertNotIn("BODY", out)
        self.assertNotIn("No front matter", out)


class CommandsParse(unittest.TestCase):
    def test_skips_names_that_are_not_plain(self):
        found = herdr_commands.parse("user\t../x\t\t\nuser\tok-name\t\tFine\n")
        names = [c["name"] for c in found]
        self.assertIn("/ok-name", names)
        self.assertNotIn("/../x", names)

    def test_built_in_commands_without_a_machine(self):
        self.assertIn("/compact", [c["name"] for c in herdr_commands.parse("")])


def encoded(data: bytes) -> str:
    return base64.b64encode(data).decode()


class UploadNames(unittest.TestCase):
    def test_a_name_never_leaves_the_folder(self):
        for given in ("../../etc/passwd", "/etc/passwd", "..\\..\\x.txt", "..", ".hidden", "a/../../b.txt"):
            name = herdr_upload.safe_name(given)
            self.assertNotIn("/", name)
            self.assertNotIn("\\", name)
            self.assertFalse(name.startswith("."))
            self.assertNotIn("..", name)

    def test_plain_names_stay_and_odd_ones_are_plain(self):
        self.assertEqual(herdr_upload.safe_name("yard plan (v2).pdf"), "yard_plan_v2_.pdf")
        self.assertEqual(herdr_upload.safe_name("notes.md"), "notes.md")
        self.assertEqual(herdr_upload.safe_name(""), "file")
        self.assertTrue(herdr_upload.safe_name("x" * 300 + ".png").endswith(".png"))
        self.assertLessEqual(len(herdr_upload.safe_name("x" * 300 + ".png")), herdr_upload.NAME_MAX)

    def test_repeated_long_names_stay_within_the_limit(self):
        for name in ("a" * 96 + ".txt", "a" * 100, "a." + "b" * 97):
            got = herdr_upload.decode([{"name": name, "data": encoded(b"1")}] * 12)
            names = [n for n, _ in got]
            self.assertEqual(len(set(names)), 12)
            self.assertTrue(all(len(n) <= herdr_upload.NAME_MAX for n in names), names)
            herdr_upload.archive(got)

    def test_repeated_names_get_a_number(self):
        got = herdr_upload.decode([{"name": "a.txt", "data": encoded(b"1")}, {"name": "a.txt", "data": encoded(b"2")}])
        self.assertEqual([n for n, _ in got], ["a.txt", "a-2.txt"])


class UploadCaps(unittest.TestCase):
    def test_one_file_over_its_limit(self):
        big = encoded(b"x" * (herdr_upload.FILE_MAX + 1))
        with self.assertRaisesRegex(herdr.HerdrError, "10 MB limit for one file"):
            herdr_upload.decode([{"name": "big.bin", "data": big}])

    def test_all_files_over_the_message_limit(self):
        nine = encoded(b"x" * (9 * 2**20))
        with self.assertRaisesRegex(herdr.HerdrError, "25 MB limit for one message"):
            herdr_upload.decode([{"name": "%d.bin" % i, "data": nine} for i in range(3)])

    def test_too_many_files_and_bad_data(self):
        with self.assertRaises(herdr.HerdrError):
            herdr_upload.decode([{"name": "a", "data": ""}] * (herdr_upload.FILES_MAX + 1))
        with self.assertRaisesRegex(herdr.HerdrError, "base64"):
            herdr_upload.decode([{"name": "a.txt", "data": "not base64!"}])
        with self.assertRaises(herdr.HerdrError):
            herdr_upload.decode([])


class UploadScript(unittest.TestCase):
    """Runs the upload script with a made-up temporary folder."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = os.path.realpath(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def run_script(self, files: list[tuple[str, bytes]]) -> subprocess.CompletedProcess:
        return subprocess.run(["/bin/sh", "-c", herdr_upload.UPLOAD_SCRIPT, "sh", "server-t8"],
                              input=herdr_upload.archive(files), capture_output=True,
                              env={"TMPDIR": self.root, "PATH": "/usr/bin:/bin"})

    def test_writes_each_file_into_a_new_folder(self):
        run = self.run_script([("a.txt", b"alpha"), ("b.png", b"\x89PNG")])
        self.assertEqual(run.returncode, 0, run.stderr)
        folder = run.stdout.decode().strip()
        self.assertTrue(folder.startswith(os.path.join(self.root, "atlas-uploads", "server-t8", "up.")))
        with open(os.path.join(folder, "a.txt"), "rb") as f:
            self.assertEqual(f.read(), b"alpha")
        self.assertEqual(sorted(os.listdir(folder)), ["a.txt", "b.png"])
        self.assertNotEqual(self.run_script([("a.txt", b"x")]).stdout.decode().strip(), folder)

    def test_refuses_a_linked_upload_folder(self):
        outside = os.path.join(self.root, "outside")
        os.makedirs(outside)
        os.symlink(outside, os.path.join(self.root, "atlas-uploads"))
        run = self.run_script([("a.txt", b"x")])
        self.assertEqual(run.returncode, 4)
        self.assertEqual(os.listdir(outside), [])

    def test_refuses_a_linked_terminal_folder(self):
        outside = os.path.join(self.root, "outside")
        os.makedirs(outside)
        os.makedirs(os.path.join(self.root, "atlas-uploads"))
        os.symlink(outside, os.path.join(self.root, "atlas-uploads", "server-t8"))
        self.assertEqual(self.run_script([("a.txt", b"x")]).returncode, 4)
        self.assertEqual(os.listdir(outside), [])

    def test_the_archive_holds_only_plain_files_at_its_top(self):
        with tarfile.open(fileobj=io.BytesIO(herdr_upload.archive([("a.txt", b"1")]))) as tar:
            members = tar.getmembers()
        self.assertEqual([(m.name, m.isreg(), m.mode) for m in members], [("a.txt", True, 0o600)])


class Upload(unittest.TestCase):
    """herdr_upload runs one `hc exec` on the terminal's machine, and returns where each file landed."""

    def setUp(self):
        self.saved = (herdr_upload.hc_with_input, dict(herdr._local_name))
        herdr._local_name.clear()
        herdr._local_name["name"] = "macbook"
        self.ran = []

        def fake(args, data, timeout):
            self.ran.append(args)
            return subprocess.CompletedProcess(args, 0, b"/tmp/x/atlas-uploads/server-t8/up.Ab12Cd\n", b"")
        herdr_upload.hc_with_input = fake

    def tearDown(self):
        herdr_upload.hc_with_input = self.saved[0]
        herdr._local_name.clear()
        herdr._local_name.update(self.saved[1])

    def test_returns_each_path(self):
        got = herdr_upload.upload({"address": "server/t8", "files": [{"name": "../a.txt", "data": encoded(b"1")}]})
        self.assertEqual(got["paths"], ["/tmp/x/atlas-uploads/server-t8/up.Ab12Cd/a.txt"])
        self.assertEqual(self.ran[0][:4], ["exec", "-i", "--on", "server"])

    def test_an_answer_from_elsewhere_is_an_error(self):
        herdr_upload.hc_with_input = lambda args, data, timeout: subprocess.CompletedProcess(args, 0, b"/etc\n", b"")
        with self.assertRaises(herdr.HerdrError):
            herdr_upload.upload({"address": "server/t8", "files": [{"name": "a.txt", "data": encoded(b"1")}]})


if __name__ == "__main__":
    unittest.main()
