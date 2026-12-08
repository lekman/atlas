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
            {"title": "Planning", "start": "2026-12-08T13:00:00.000Z", "end": "2026-12-08T14:00:00.000Z", "allDay": False, "location": " Room 4 ", "attendees": ["Ada Byrne", " ", "team@example.com", 7]},
            {"title": "Offsite", "start": "2026-12-09", "end": "2026-12-10", "allDay": True, "location": None},
            {"title": "Declined: Review", "start": "2026-12-08T09:00:00.000Z", "end": "2026-12-08T10:00:00.000Z", "allDay": False},
            {"title": "", "start": "2026-12-10T08:00:00.000Z", "end": "2026-12-10T08:30:00.000Z", "allDay": False},
        ])
        self.assertEqual(got, [
            {"customer": "halcyon", "title": "Planning", "start": "2026-12-08T13:00:00+00:00", "end": "2026-12-08T14:00:00+00:00", "allDay": False, "location": "Room 4", "attendees": ["Ada Byrne", "team@example.com"]},
            {"customer": "halcyon", "title": "Offsite", "start": "2026-12-09T00:00:00", "end": "2026-12-10T00:00:00", "allDay": True, "location": None, "attendees": []},
            {"customer": "halcyon", "title": "(no title)", "start": "2026-12-10T08:00:00+00:00", "end": "2026-12-10T08:30:00+00:00", "allDay": False, "location": None, "attendees": []},
        ])

    def test_keeps_at_most_fifty_names_each_cut_to_120_characters(self):
        names = sync_events.attendee_names(["x" * 200] + ["Name %d" % i for i in range(60)])
        self.assertEqual(len(names), 50)
        self.assertEqual(len(names[0]), 120)
        self.assertEqual(sync_events.attendee_names(None), [])

    def test_runs_events_ts_beside_the_configured_cli_for_the_account(self):
        path = config("/opt/toolkit/packages/calendar/src/day.ts")
        which = sync_events.shutil.which
        sync_events.shutil.which = lambda name: "/stub/bin/bun"
        try:
            cmd = sync_events.graph_command("halcyon", START, END, path)
        finally:
            sync_events.shutil.which = which
            os.unlink(path)
        self.assertEqual(cmd, ["/stub/bin/bun", "/opt/toolkit/packages/calendar/src/events.ts", "--account", "halcyon",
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


class DeadlineTest(unittest.TestCase):
    def run_main(self, feeds, feed_fn):
        clock = [0.0]
        tmp = tempfile.mkdtemp()
        feeds_path, out_path = os.path.join(tmp, "feeds.json"), os.path.join(tmp, "events.json")
        with open(feeds_path, "w") as f:
            json.dump(feeds, f)
        original = sync_events.graph_feed
        sync_events.graph_feed = lambda customer, account, start, end, timeout: feed_fn(customer, timeout, clock)
        try:
            sync_events.main(["sync_events.py", feeds_path, out_path], clock=lambda: clock[0])
        finally:
            sync_events.graph_feed = original
        with open(out_path) as f:
            return json.load(f)

    def test_a_slow_feed_marks_itself_and_later_feeds_not_ok_and_the_file_is_still_written(self):
        timeouts = {}

        def feed(customer, timeout, clock):
            timeouts[customer] = timeout
            if customer == "halcyon":
                return [{"customer": customer, "title": "Planning", "start": "2026-12-08T13:00:00+00:00",
                         "end": "2026-12-08T14:00:00+00:00", "allDay": False, "location": None}]
            clock[0] += sync_events.BUDGET_SECONDS  # this feed uses up the time, then fails
            raise TimeoutError()

        doc = self.run_main({"halcyon": {"graph": "halcyon"}, "kestrel": {"graph": "kestrel"},
                             "larchwood": {"graph": "larchwood"}}, feed)
        self.assertEqual(doc["feeds"]["halcyon"], {"ok": True, "events": 1})
        self.assertEqual(doc["feeds"]["kestrel"], {"ok": False, "error": "TimeoutError"})
        self.assertEqual(doc["feeds"]["larchwood"], {"ok": False, "error": "Timeout"})
        self.assertNotIn("larchwood", timeouts)
        self.assertEqual([i["title"] for i in doc["items"]], ["Planning"])

    def test_a_feed_gets_no_more_than_the_time_left(self):
        timeouts = {}

        def feed(customer, timeout, clock):
            timeouts[customer] = timeout
            clock[0] += sync_events.BUDGET_SECONDS - 20  # leaves 20 s for the next feed
            return []

        self.run_main({"halcyon": {"graph": "halcyon"}, "kestrel": {"graph": "kestrel"}}, feed)
        self.assertEqual(timeouts, {"halcyon": sync_events.GRAPH_TIMEOUT, "kestrel": 20})


if __name__ == "__main__":
    unittest.main()
