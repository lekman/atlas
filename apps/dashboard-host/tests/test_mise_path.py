import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dashboard_mcp  # noqa: E402


class MisePathTest(unittest.TestCase):
    def test_path_first(self):
        found = dashboard_mcp.mise_path(which=lambda _: "/somewhere/mise", exists=lambda _: True)
        self.assertEqual(found, "/somewhere/mise")

    def test_homebrew_when_not_on_path(self):
        # A host started by an app has no login PATH; Homebrew's mise is still found.
        found = dashboard_mcp.mise_path(which=lambda _: None, exists=lambda p: p == "/opt/homebrew/bin/mise")
        self.assertEqual(found, "/opt/homebrew/bin/mise")

    def test_own_installer_place_first(self):
        own = os.path.expanduser("~/.local/bin/mise")
        found = dashboard_mcp.mise_path(which=lambda _: None, exists=lambda _: True)
        self.assertEqual(found, own)

    def test_a_relative_path_entry_becomes_absolute(self):
        # The sync runs in a temporary folder, where bin/mise would not resolve.
        found = dashboard_mcp.mise_path(which=lambda _: "bin/mise", exists=lambda _: True)
        self.assertEqual(found, os.path.abspath("bin/mise"))

    def test_missing_says_so(self):
        with self.assertRaisesRegex(RuntimeError, "mise not found"):
            dashboard_mcp.mise_path(which=lambda _: None, exists=lambda _: False)

    def test_uv_exec_runs_through_mise(self):
        original = dashboard_mcp.mise_path
        dashboard_mcp.mise_path = lambda: "/opt/homebrew/bin/mise"
        try:
            command = dashboard_mcp.uv_exec()
        finally:
            dashboard_mcp.mise_path = original
        self.assertEqual(command[:3], ["/opt/homebrew/bin/mise", "exec", "uv@0.11.28"])
        self.assertEqual(command[-1], "python")


if __name__ == "__main__":
    unittest.main()
