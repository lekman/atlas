import http.server
import sys
import threading
import time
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


def atlas(stats):
    """A stand-in for the Atlas server: the dataset, and stats as given (an exception is raised)."""
    def get(path, headers=None, timeout=10):
        if path == "/api/dataset":
            if headers is not None:
                headers["x-atlas-sequence"] = "42"
            return dict(DATASET)
        if path == "/api/stats":
            if isinstance(stats, Exception):
                raise stats
            return stats
        raise AssertionError(f"unexpected path {path}")
    return get


class AtlasMapTest(unittest.TestCase):
    def run_map(self, stats, day=None):
        def within(path, seconds):
            assert path == "/api/day" and seconds == dashboard_mcp.DAY_DEADLINE_SECONDS
            if isinstance(day, Exception):
                raise day
            return day
        with mock.patch.object(dashboard_mcp, "_atlas_get", atlas(stats)), \
                mock.patch.object(dashboard_mcp, "_atlas_get_within", within), \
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

        def within(path, seconds):
            time.sleep(0.3)
            return {"date": "2026-12-07", "day": DAY}
        with mock.patch.object(dashboard_mcp, "_atlas_get", atlas(STATS)), \
                mock.patch.object(dashboard_mcp, "_atlas_get_within", within), \
                mock.patch.object(dashboard_mcp, "DAY_DEADLINE_SECONDS", 0.05), \
                mock.patch.object(tasks_source, "config", lambda: {"clients": {}}):
            started = time.monotonic()
            got = dashboard_mcp.atlas_map({})
        self.assertIsNone(got["day"])
        self.assertEqual(got["stats"], STATS)
        self.assertLess(time.monotonic() - started, 0.25)

    def test_describes_the_stats_in_the_tool_list(self):
        tool = next(t for t in dashboard_mcp.TOOLS if t["name"] == "atlas_map")
        self.assertIn("stats", tool["description"])
        self.assertIn("estimatedBefore", tool["description"])
        self.assertIn("day report", tool["description"])


class DribbleHandler(http.server.BaseHTTPRequestHandler):
    """Answers with valid chunks of one byte every 20 ms, so no socket wait ever times out and only the whole
    deadline can end the request."""
    def do_GET(self):  # noqa: N802 - the name http.server calls
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Transfer-Encoding", "chunked")
        self.end_headers()
        try:
            for _ in range(400):
                self.wfile.write(b"1\r\n \r\n")
                self.wfile.flush()
                time.sleep(0.02)
        except OSError:
            pass

    def log_message(self, *args):
        pass


class WholeDeadlineTest(unittest.TestCase):
    def test_cuts_off_an_answer_that_keeps_dribbling(self):
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), DribbleHandler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_address[1]}"
        try:
            with mock.patch.object(dashboard_mcp, "_atlas_url", lambda: url):
                started = time.monotonic()
                with self.assertRaisesRegex(RuntimeError, r"curl exit 28\)"):
                    dashboard_mcp._atlas_get_within("/api/day", 0.5)
                self.assertLess(time.monotonic() - started, 1.5)
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
