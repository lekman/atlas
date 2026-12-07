import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import dashboard_mcp  # noqa: E402
import tasks_source  # noqa: E402

DATASET = {"clients": [{"id": "kestrel"}], "items": [
    {"id": "open-one", "state": "doing", "summary": "left out", "history": [{"on": "2026-12-01"}]},
    {"id": "done-one", "state": "done"},
]}
DAY = {"version": 1, "date": "2026-12-07", "brief": {"planned": []}}
STATS = {"asOf": "2026-12-03T15:00:00.000Z", "pilot": {"level": 3, "xp": 300}, "systems": []}


def atlas(stats, day=None):
    """A stand-in for the Atlas server: the dataset, and stats and the day's answer as given (an exception is raised)."""
    def get(path, headers=None, timeout=10, whole=None):
        if path == "/api/dataset":
            if headers is not None:
                headers["x-atlas-sequence"] = "42"
            return dict(DATASET)
        if path == "/api/stats":
            if isinstance(stats, Exception):
                raise stats
            return stats
        if path == "/api/day":
            assert timeout == dashboard_mcp.DAY_DEADLINE_SECONDS, "the day has its own short deadline"
            assert whole == dashboard_mcp.DAY_DEADLINE_SECONDS, "the deadline covers the whole request"
            if isinstance(day, Exception):
                raise day
            return day
        raise AssertionError(f"unexpected path {path}")
    return get


class AtlasMapTest(unittest.TestCase):
    def run_map(self, stats, day=None):
        with mock.patch.object(dashboard_mcp, "_atlas_get", atlas(stats, day)), \
                mock.patch.object(tasks_source, "config", lambda: {"clients": {"kestrel": "k"}}):
            return dashboard_mcp.atlas_map({})

    def test_adds_the_stats_beside_the_dataset(self):
        got = self.run_map(STATS)
        self.assertEqual(got["stats"], STATS)
        self.assertEqual(got["sequence"], 42)
        self.assertEqual([i["id"] for i in got["dataset"]["items"]], ["open-one"])

    def test_gives_null_stats_when_atlas_cannot_answer_them(self):
        for failure in (RuntimeError("Atlas answered HTTP 503"), ValueError("not JSON"), ["a list"], {"error": "no pilot"}):
            got = self.run_map(failure)
            self.assertIsNone(got["stats"])
            self.assertEqual(got["systems"], {"kestrel": "k"})

    def test_adds_today_from_the_day_report(self):
        got = self.run_map(STATS, {"date": "2026-12-07", "day": DAY})
        self.assertEqual(got["day"], DAY)

    def test_gives_null_day_when_there_is_none_or_atlas_cannot_answer(self):
        for answer in (None, {"date": "2026-12-07", "day": None}, RuntimeError("Atlas answered HTTP 503"),
                       ["a list"], {"day": {"no": "date"}}):
            got = self.run_map(STATS, answer)
            self.assertIsNone(got["day"])
            self.assertEqual(got["stats"], STATS)

    def test_leaves_out_a_day_that_takes_longer_than_its_deadline(self):
        import time
        slow = atlas(STATS, {"date": "2026-12-07", "day": DAY})

        def get(path, headers=None, timeout=10, whole=None):
            if path == "/api/day":
                time.sleep(0.3)
            return slow(path, headers, timeout, whole)
        with mock.patch.object(dashboard_mcp, "_atlas_get", get), \
                mock.patch.object(dashboard_mcp, "DAY_DEADLINE_SECONDS", 0.05), \
                mock.patch.object(tasks_source, "config", lambda: {"clients": {}}):
            started = time.monotonic()
            got = dashboard_mcp.atlas_map({})
        self.assertIsNone(got["day"])
        self.assertEqual(got["stats"], STATS)
        self.assertLess(time.monotonic() - started, 0.25)

    def test_cuts_off_an_answer_that_keeps_dribbling(self):
        import time

        class Dribble:
            def __init__(self):
                self.parts = 0

            def read1(self, size):
                self.parts += 1
                time.sleep(0.02)
                return b" " if self.parts < 100 else b""

        started = time.monotonic()
        with self.assertRaises(TimeoutError):
            dashboard_mcp._read_within(Dribble(), 0.1)
        self.assertLess(time.monotonic() - started, 0.5)

    def test_reads_a_whole_answer_within_its_deadline(self):
        class Quick:
            def __init__(self):
                self.parts = [b'{"a"', b": 1}", b""]

            def read1(self, size):
                return self.parts.pop(0)

        self.assertEqual(dashboard_mcp._read_within(Quick(), 1), b'{"a": 1}')

    def test_describes_the_stats_in_the_tool_list(self):
        tool = next(t for t in dashboard_mcp.TOOLS if t["name"] == "atlas_map")
        self.assertIn("stats", tool["description"])
        self.assertIn("estimatedBefore", tool["description"])
        self.assertIn("day report", tool["description"])


if __name__ == "__main__":
    unittest.main()
