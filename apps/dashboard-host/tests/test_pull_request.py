import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dashboard_mcp  # noqa: E402


class PullRequestTest(unittest.TestCase):
    def test_asks_the_atlas_server_for_the_card(self):
        asked = []

        def get(path, headers=None, timeout=10):
            asked.append(path)
            return {"found": False, "reason": "unknown"}

        with mock.patch.object(dashboard_mcp, "_atlas_get", get):
            got = dashboard_mcp.pull_request({"reference": " halcyon-labs/yard#4 "})
        self.assertEqual(got, {"found": False, "reason": "unknown"})
        self.assertEqual(asked, ["/api/pull-requests?reference=halcyon-labs%2Fyard%234"])

    def test_refuses_an_empty_or_a_long_reference(self):
        for reference in ("", "a" * 201):
            with self.assertRaises(RuntimeError):
                dashboard_mcp.pull_request({"reference": reference})

    def test_is_listed_with_a_closed_schema(self):
        tool = next(t for t in dashboard_mcp.TOOLS if t["name"] == "pull_request")
        self.assertFalse(tool["inputSchema"]["additionalProperties"])
        self.assertEqual(tool["inputSchema"]["required"], ["reference"])


if __name__ == "__main__":
    unittest.main()
