#!/usr/bin/env python3
"""Fetch customer calendar feeds (feeds.json) and write the next two weeks of
events for the Day Board. Feed URLs never leave this machine; only event
fields (customer, title, start, end, all-day, location) are written out.

A feed is an ICS link, or {"graph": "<account>"} for a mailbox read through
Microsoft Graph by the ai-toolkit calendar package (packages/calendar). That
package's events.ts sits beside the "cli" named in ~/.claude/calendar.json.

Usage: python3 sync_events.py <feeds.json> <out.json>
Needs: icalendar, recurring-ical-events (pip install --user icalendar recurring-ical-events)
"""
import json, os, shutil, subprocess, sys, time, datetime as dt, urllib.request

UTC = dt.timezone.utc
SKIP_PREFIX = ("canceled:", "cancelled:", "declined:")
CALENDAR_CONFIG = os.path.expanduser("~/.claude/calendar.json")
# The dashboard host's Refresh (sync-now.ts) stops this script after 150 s. Every feed shares a budget
# below that, so a slow feed marks itself not ok and events.json is still written.
BUDGET_SECONDS = 120
ICS_TIMEOUT = 60
GRAPH_TIMEOUT = 45
MIN_SECONDS = 5  # a feed with less time left than this is skipped as timed out
# launchd gives a background process only the system path, so look in the usual places too.
# Two weeks of meetings must fit the 2 MiB stored document: 20 names of 80 characters is 1.6 KB a meeting.
ATTENDEES_MAX = 20
ATTENDEE_NAME_MAX = 80
BUN_PLACES = ("/opt/homebrew/bin/bun", "/usr/local/bin/bun", os.path.expanduser("~/.bun/bin/bun"))


def to_utc(v, tzname=None):
    if isinstance(v, dt.datetime):
        return (v if v.tzinfo else v.replace(tzinfo=UTC)).astimezone(UTC)
    return None


def ics_items(customer, url, start, end, timeout=ICS_TIMEOUT):
    import icalendar, recurring_ical_events

    url = url.replace("webcal://", "https://", 1)
    raw = urllib.request.urlopen(url, timeout=timeout).read()
    cal = icalendar.Calendar.from_ical(raw)
    items = []
    for ev in recurring_ical_events.of(cal).between(start, end):
        title = str(ev.get("SUMMARY", "") or "").strip() or "(no title)"
        if str(ev.get("STATUS", "")).upper() == "CANCELLED" or title.lower().startswith(SKIP_PREFIX):
            continue
        s, e = ev.get("DTSTART").dt, (ev.get("DTEND").dt if ev.get("DTEND") else None)
        all_day = not isinstance(s, dt.datetime)
        if all_day:
            s_iso = dt.datetime.combine(s, dt.time()).isoformat()
            e_iso = dt.datetime.combine(e or s + dt.timedelta(days=1), dt.time()).isoformat()
        else:
            su = to_utc(s); eu = to_utc(e) if isinstance(e, dt.datetime) else su
            s_iso, e_iso = su.isoformat(), eu.isoformat()
        loc = str(ev.get("LOCATION", "") or "").strip()
        items.append({"customer": customer, "title": title[:200], "start": s_iso, "end": e_iso,
                      "allDay": all_day, "location": loc[:120] or None})
    return items


def graph_command(account, start, end, config_path=CALENDAR_CONFIG):
    """The events.ts command for an account, from the calendar package's configured cli path."""
    cli = json.load(open(config_path, encoding="utf-8")).get("cli")
    if not cli:
        raise RuntimeError(f"no cli in {config_path}")
    bun = shutil.which("bun") or next((p for p in BUN_PLACES if os.path.exists(p)), None)
    if not bun:
        raise RuntimeError("bun not found")
    events = os.path.join(os.path.dirname(cli), "events.ts")
    return [bun, events, "--account", account, "--from", start.isoformat(), "--to", end.isoformat()]


def graph_items(customer, events):
    """Map events.ts output to the fields the ICS path writes, UTC times or midnight for all-day dates, plus the attendees' names."""
    items = []
    for ev in events:
        title = str(ev.get("title") or "").strip() or "(no title)"
        if title.lower().startswith(SKIP_PREFIX):
            continue
        all_day = bool(ev.get("allDay"))
        if all_day:
            s_iso = dt.datetime.combine(dt.date.fromisoformat(ev["start"][:10]), dt.time()).isoformat()
            e_iso = dt.datetime.combine(dt.date.fromisoformat(ev["end"][:10]), dt.time()).isoformat()
        else:
            s_iso = dt.datetime.fromisoformat(ev["start"].replace("Z", "+00:00")).astimezone(UTC).isoformat()
            e_iso = dt.datetime.fromisoformat(ev["end"].replace("Z", "+00:00")).astimezone(UTC).isoformat()
        loc = str(ev.get("location") or "").strip()
        items.append({"customer": customer, "title": title[:200], "start": s_iso, "end": e_iso,
                      "allDay": all_day, "location": loc[:120] or None,
                      "attendees": attendee_names(ev.get("attendees"))})
    return items


def attendee_names(raw):
    """The invited people's names, as events.ts gives them: text only, each cut to 80 characters, at most 20."""
    if not isinstance(raw, list):
        return []
    names = [a.strip()[:ATTENDEE_NAME_MAX] for a in raw if isinstance(a, str) and a.strip()]
    return names[:ATTENDEES_MAX]


def graph_feed(customer, account, start, end, run=subprocess.run, timeout=GRAPH_TIMEOUT):
    out = run(graph_command(account, start, end), capture_output=True, text=True, timeout=timeout)
    if out.returncode != 0:
        raise RuntimeError((out.stderr or "events.ts failed").strip()[:200])
    return graph_items(customer, json.loads(out.stdout))


def main(argv=None, clock=time.monotonic):
    argv = argv or sys.argv
    deadline = clock() + BUDGET_SECONDS
    feeds = json.load(open(argv[1], encoding="utf-8"))
    today = dt.date.today()
    start, end = today - dt.timedelta(days=1), today + dt.timedelta(days=15)
    items, status = [], {}
    for customer, feed in feeds.items():
        if customer.startswith("_") or not feed:
            continue
        left = deadline - clock()
        if left < MIN_SECONDS:
            status[customer] = {"ok": False, "error": "Timeout"}
            continue
        try:
            if isinstance(feed, dict) and feed.get("graph"):
                got = graph_feed(customer, feed["graph"], start, end, timeout=min(GRAPH_TIMEOUT, left))
            else:
                got = ics_items(customer, feed, start, end, timeout=min(ICS_TIMEOUT, left))
            items += got
            status[customer] = {"ok": True, "events": len(got)}
        except Exception as ex:  # report per feed, keep the others
            status[customer] = {"ok": False, "error": type(ex).__name__}
    items.sort(key=lambda x: x["start"])
    doc = {"syncedAt": dt.datetime.now(UTC).isoformat(timespec="seconds"), "feeds": status, "items": items}
    json.dump(doc, open(argv[2], "w", encoding="utf-8"), ensure_ascii=False)
    print(json.dumps(status), len(items), "events")


if __name__ == "__main__":
    main()
