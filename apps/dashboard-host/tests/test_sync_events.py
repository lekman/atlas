import datetime as dt
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import sync_events  # noqa: E402

START, END = dt.date(2026, 12, 7), dt.date(2026, 12, 22)


def config(cli):
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
    json.dump({"cli": cli}, f)
    f.close()
    return f.name


class GraphFeedTest(unittest.TestCase):
    def test_maps_events_to_the_fields_the_ics_path_writes(self):
        got = sync_events.graph_items("halcyon", [
            {"title": "Planning", "start": "2026-12-08T13:00:00.000Z", "end": "2026-12-08T14:00:00.000Z", "allDay": False, "location": " Room 4 "},
            {"title": "Offsite", "start": "2026-12-09", "end": "2026-12-10", "allDay": True, "location": None},
            {"title": "Declined: Review", "start": "2026-12-08T09:00:00.000Z", "end": "2026-12-08T10:00:00.000Z", "allDay": False},
            {"title": "", "start": "2026-12-10T08:00:00.000Z", "end": "2026-12-10T08:30:00.000Z", "allDay": False},
        ])
        self.assertEqual(got, [
            {"customer": "halcyon", "title": "Planning", "start": "2026-12-08T13:00:00+00:00", "end": "2026-12-08T14:00:00+00:00", "allDay": False, "location": "Room 4"},
            {"customer": "halcyon", "title": "Offsite", "start": "2026-12-09T00:00:00", "end": "2026-12-10T00:00:00", "allDay": True, "location": None},
            {"customer": "halcyon", "title": "(no title)", "start": "2026-12-10T08:00:00+00:00", "end": "2026-12-10T08:30:00+00:00", "allDay": False, "location": None},
        ])

    def test_runs_events_ts_beside_the_configured_cli_for_the_account(self):
        path = config("/opt/toolkit/packages/calendar/src/day.ts")
        try:
            cmd = sync_events.graph_command("halcyon", START, END, path)
        finally:
            os.unlink(path)
        self.assertEqual(cmd[1:], ["/opt/toolkit/packages/calendar/src/events.ts", "--account", "halcyon",
                                   "--from", "2026-12-07", "--to", "2026-12-22"])

    def test_a_failed_run_raises_so_the_feed_reports_not_ok(self):
        failed = lambda *a, **k: SimpleNamespace(returncode=1, stdout="", stderr="events: Not signed in")
        original = sync_events.graph_command
        sync_events.graph_command = lambda account, start, end: ["bun", "events.ts"]
        try:
            with self.assertRaisesRegex(RuntimeError, "Not signed in"):
                sync_events.graph_feed("halcyon", "halcyon", START, END, run=failed)
        finally:
            sync_events.graph_command = original

    def test_a_good_run_returns_the_mapped_events(self):
        out = json.dumps([{"title": "Planning", "start": "2026-12-08T13:00:00.000Z", "end": "2026-12-08T14:00:00.000Z", "allDay": False}])
        ok = lambda *a, **k: SimpleNamespace(returncode=0, stdout=out, stderr="")
        original = sync_events.graph_command
        sync_events.graph_command = lambda account, start, end: ["bun", "events.ts"]
        try:
            got = sync_events.graph_feed("halcyon", "halcyon", START, END, run=ok)
        finally:
            sync_events.graph_command = original
        self.assertEqual([e["title"] for e in got], ["Planning"])


if __name__ == "__main__":
    unittest.main()
