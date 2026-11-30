"""Atlas's event log for the Star Map: a wait for the next events after a sequence.

The console asks with the sequence it has seen (the map's dataset says where to start). The host reads the
Atlas server's GET /api/events?after=<sequence> about once a second until something new arrives or the wait
runs out, and answers with the events the map draws: messages between agents, events from outside systems,
status changes, and small craft launched and returned. `last` is the sequence to ask after next time.
"""

import time

# The events the Star Map draws. Everything else still moves `last` on, so the console never asks twice.
MAP_TYPES = frozenset({"agent-message", "external", "status-change", "agent-launched", "agent-returned"})
WAIT_MAX = 25.0
KEEP = 50


def events(args: dict, get_json, sleep=time.sleep, clock=time.monotonic) -> dict:
    """Waits up to `wait` seconds for events after `after`, then answers {events, last}."""
    after = args.get("after")
    if not isinstance(after, int) or isinstance(after, bool) or after < 0:
        raise RuntimeError("after must be the sequence the map started from, or the last answer's last")
    wait = args.get("wait") if isinstance(args.get("wait"), (int, float)) else 0
    deadline = clock() + max(0.0, min(float(wait), WAIT_MAX))
    while True:
        rows = get_json(f"/api/events?after={after}")
        rows = [r for r in rows if isinstance(r, dict) and isinstance(r.get("sequence"), int)] if isinstance(rows, list) else []
        if rows or clock() >= deadline:
            drawn = [r for r in rows if isinstance(r.get("event"), dict) and r["event"].get("type") in MAP_TYPES]
            return {"events": drawn[-KEEP:], "last": max((r["sequence"] for r in rows), default=after)}
        sleep(1.0)
