import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import atlas_events  # noqa: E402


def row(sequence, kind):
    return {"sequence": sequence, "receivedAt": "2026-10-19T09:00:00Z", "event": {"type": kind}}


class Clock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now

    def sleep(self, seconds):
        self.now += seconds


class EventsTest(unittest.TestCase):
    def test_answers_with_the_events_the_map_draws_and_where_to_ask_next(self):
        got = atlas_events.events({"after": 4}, lambda path: [row(5, "agent-message"), row(6, "dispatch"), row(7, "external")])
        self.assertEqual([r["sequence"] for r in got["events"]], [5, 7])
        self.assertEqual(got["last"], 7)

    def test_waits_for_new_events_then_answers(self):
        clock = Clock()
        answers = iter([[], [], [row(9, "status-change")]])
        asked = []
        got = atlas_events.events({"after": 8, "wait": 10}, lambda path: asked.append(path) or next(answers), clock.sleep, clock)
        self.assertEqual(asked[0], "/api/events?after=8")
        self.assertEqual(got, {"events": [row(9, "status-change")], "last": 9})
        self.assertEqual(clock.now, 2.0)

    def test_answers_nothing_new_once_the_wait_runs_out(self):
        clock = Clock()
        got = atlas_events.events({"after": 3, "wait": 3}, lambda path: [], clock.sleep, clock)
        self.assertEqual(got, {"events": [], "last": 3})

    def test_refuses_a_missing_or_negative_sequence(self):
        for bad in ({}, {"after": -1}, {"after": "4"}, {"after": True}):
            with self.assertRaises(RuntimeError):
                atlas_events.events(bad, lambda path: [])


if __name__ == "__main__":
    unittest.main()
