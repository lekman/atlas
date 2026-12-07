"""Admin's finance pack, read from this machine for Radar's Finance area.

The day report names the pack in ~/.claude/commander/day.json as `adminPack`, a path with "{date}" in it.
Admin writes one pack a day, as a .json file or as a Markdown note with a ```json block when the vault does not
sync .json. This module reads the newest pack of the last two weeks and keeps only the fields Radar draws.

The pack is real money. It is read when the console asks and never stored, sent to the Atlas server or logged:
a failure is logged in general words, never with the pack's text or path.
"""
from __future__ import annotations

import json
import os
import re
from datetime import date, timedelta

DAYS_BACK = 14
MONTHS_CHARTED = 12
MONTHS_OF_HOURS = 6


def config_path() -> str:
    """The day report's configuration file; COMMANDER_DAY_CONFIG overrides it, for tests."""
    return os.environ.get("COMMANDER_DAY_CONFIG") or os.path.expanduser("~/.claude/commander/day.json")


def _template() -> str | None:
    """The pack's path with "{date}" in it, or None when the configuration names none."""
    try:
        with open(config_path(), encoding="utf-8") as f:
            value = json.load(f).get("adminPack")
    except (OSError, ValueError, AttributeError):
        return None
    return value if isinstance(value, str) and value.strip() else None


def parse(text: str) -> dict | None:
    """A pack from JSON text, or from the first ```json block of a Markdown note."""
    block = re.search(r"```json\s*\n([\s\S]*?)\n```", text)
    for source in (text, block.group(1) if block else None):
        if not source:
            continue
        try:
            value = json.loads(source)
        except ValueError:
            continue
        if isinstance(value, dict):
            return value
    return None


def _read_day(template: str, day: date) -> tuple[dict | None, bool]:
    """(the pack of one day, from its .json file or the .md note beside it, or None; whether a file of that day
    was there but could not be read as a pack)."""
    path = os.path.expanduser(template.replace("{date}", day.isoformat()))
    unreadable = False
    for candidate in (path, re.sub(r"\.json$", ".md", path)):
        if not os.path.exists(candidate):
            continue
        try:
            with open(candidate, encoding="utf-8") as f:
                pack = parse(f.read())
        except (OSError, UnicodeError):  # an unreadable file falls back to the day before, and says so
            pack = None
        if pack is not None:
            return pack, False
        unreadable = True
    return None, unreadable


def _rows(value, keys: tuple[str, ...]) -> list:
    """The objects of a list, each with only the keys given."""
    return [{k: row[k] for k in keys if k in row} for row in value if isinstance(row, dict)] \
        if isinstance(value, list) else []


def _last_months(rows: list, count: int) -> list:
    """The rows of the last `count` months the rows name."""
    months = sorted({str(r.get("month")) for r in rows if r.get("month")})[-count:]
    return [r for r in rows if str(r.get("month")) in months]


def trim(pack: dict) -> dict:
    """Only what Radar draws: the figures, movements, forecast, bank, equity check and the months."""
    forecast = pack.get("forecast") if isinstance(pack.get("forecast"), dict) else {}
    bank = pack.get("bank") if isinstance(pack.get("bank"), dict) else None
    equity = pack.get("equity") if isinstance(pack.get("equity"), dict) else {}
    return {
        "date": pack.get("date"),
        "readAt": pack.get("readAt"),
        "profitUnit": pack.get("profitUnit"),
        "tiles": _rows(pack.get("tiles"), ("k", "v", "s")),
        "movements": _rows(pack.get("movements"), ("date", "what", "amount")),
        "movementsNote": pack.get("movementsNote"),
        "forecast": {"title": forecast.get("title"), "note": forecast.get("note"),
                     "rows": _rows(forecast.get("rows"), ("client", "loggedHours", "estimateHours", "amount"))},
        "bank": {"total": bank.get("total"), "accounts": _rows(bank.get("accounts"), ("name", "amount"))}
        if bank else None,
        "equity": {k: equity.get(k) for k in ("checkPassed", "cashAfterTax", "nextTaxDue") if k in equity},
        "profitByMonth": _rows(pack.get("profitByMonth"), ("month", "amount"))[-MONTHS_CHARTED:],
        "bankByMonth": _rows(pack.get("bankByMonth"), ("month", "balance", "amount"))[-MONTHS_CHARTED:],
        "hoursByMonth": _last_months(_rows(pack.get("hoursByMonth"), ("month", "client", "hours")), MONTHS_OF_HOURS),
    }


def read(today: date) -> dict:
    """{pack, fetchedFor, newerUnreadable}: the newest pack of the last two weeks, trimmed, or a null pack when
    there is none. newerUnreadable says a newer day's file was there but could not be read, so the pack given
    is older than the newest Admin wrote."""
    template = _template()
    newer_unreadable = False
    if template:
        for back in range(DAYS_BACK + 1):
            day = today - timedelta(days=back)
            pack, unreadable = _read_day(template, day)
            if pack is not None:
                return {"pack": trim(pack), "fetchedFor": day.isoformat(), "newerUnreadable": newer_unreadable}
            newer_unreadable = newer_unreadable or unreadable
    return {"pack": None, "fetchedFor": None, "newerUnreadable": newer_unreadable}
