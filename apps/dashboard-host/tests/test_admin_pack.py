import json
import os
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import admin_pack  # noqa: E402
import dashboard_mcp  # noqa: E402

# An invented pack: round figures in an invented business, with fields Radar does not draw.
PACK = {
    "date": "2026-03-10",
    "readAt": "2026-03-10 17:05 UTC",
    "profitUnit": "£",
    "tiles": [{"k": "Bank", "v": "£10,000", "s": "2 accounts", "extra": 1}],
    "movements": [{"date": "2026-03-10", "what": "Invoice paid, Halcyon Labs", "amount": "£2,000"}],
    "forecast": {"title": "March forecast", "note": "Logged and estimated.", "totalValue": 6000,
                 "rows": [{"client": "Halcyon Labs", "rate": "£75", "loggedHours": 20, "estimateHours": 40,
                           "amount": "£3,000", "amountValue": 3000}]},
    "bank": {"total": "£10,000", "totalValue": 10000, "detail": [{"x": 1}],
             "accounts": [{"name": "Current account", "amount": "£7,000"}]},
    "equity": {"checkPassed": False, "cashAfterTax": -500, "nextTaxDue": "2026-04-01", "legalLimit": 9},
    "profitByMonth": [{"month": f"2025-{m:02d}", "amount": m * 100} for m in range(1, 13)]
    + [{"month": "2026-01", "amount": -200}],
    "bankByMonth": [{"month": "2026-01", "balance": 9000, "asAt": "2026-01-31"}],
    "hoursByMonth": [{"month": f"2025-{m:02d}", "client": "Halcyon Labs", "hours": 10, "amount": 750}
                     for m in range(1, 13)],
    "pnlYear": {"income": 1},
    "actions": [{"text": "left out"}],
}


class AdminPackTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.root = Path(self.folder.name)
        config = self.root / "day.json"
        config.write_text(json.dumps({"adminPack": str(self.root / "{date} pack.json")}))
        self.env = mock.patch.dict(os.environ, {"COMMANDER_DAY_CONFIG": str(config)})
        self.env.start()

    def tearDown(self):
        self.env.stop()
        self.folder.cleanup()

    def test_reads_the_newest_pack_of_the_last_two_weeks(self):
        (self.root / "2026-03-01 pack.json").write_text(json.dumps({**PACK, "date": "2026-03-01"}))
        (self.root / "2026-03-10 pack.json").write_text(json.dumps(PACK))
        got = admin_pack.read(date(2026, 3, 12))
        self.assertEqual(got["fetchedFor"], "2026-03-10")
        self.assertEqual(got["pack"]["date"], "2026-03-10")
        self.assertFalse(got["newerUnreadable"])

    def test_reads_the_json_block_of_a_note_when_the_json_file_is_missing(self):
        note = f"# Finance\n\nWords first.\n\n```json\n{json.dumps(PACK)}\n```\n"
        (self.root / "2026-03-10 pack.md").write_text(note)
        self.assertEqual(admin_pack.read(date(2026, 3, 10))["pack"]["profitUnit"], "£")

    def test_keeps_only_what_radar_draws(self):
        (self.root / "2026-03-10 pack.json").write_text(json.dumps(PACK))
        pack = admin_pack.read(date(2026, 3, 10))["pack"]
        self.assertNotIn("pnlYear", pack)
        self.assertNotIn("actions", pack)
        self.assertEqual(pack["tiles"], [{"k": "Bank", "v": "£10,000", "s": "2 accounts"}])
        self.assertEqual(pack["forecast"]["rows"], [
            {"client": "Halcyon Labs", "loggedHours": 20, "estimateHours": 40, "amount": "£3,000"}])
        self.assertEqual(pack["bank"], {"total": "£10,000", "accounts": [{"name": "Current account", "amount": "£7,000"}]})
        self.assertEqual(pack["equity"], {"checkPassed": False, "cashAfterTax": -500, "nextTaxDue": "2026-04-01"})
        self.assertEqual(len(pack["profitByMonth"]), 12)
        self.assertEqual(pack["profitByMonth"][-1], {"month": "2026-01", "amount": -200})
        self.assertEqual(sorted({r["month"] for r in pack["hoursByMonth"]}), [f"2025-{m:02d}" for m in range(7, 13)])

    def test_gives_no_pack_when_there_is_none_or_no_configuration(self):
        self.assertEqual(admin_pack.read(date(2026, 3, 10)), {"pack": None, "fetchedFor": None, "newerUnreadable": False})
        (self.root / "2026-02-20 pack.json").write_text(json.dumps(PACK))
        self.assertIsNone(admin_pack.read(date(2026, 3, 10))["pack"], "older than two weeks")
        (self.root / "day.json").write_text("{}")
        (self.root / "2026-03-10 pack.json").write_text(json.dumps(PACK))
        self.assertIsNone(admin_pack.read(date(2026, 3, 10))["pack"])

    def test_skips_a_pack_that_is_not_json(self):
        (self.root / "2026-03-10 pack.json").write_text("not json")
        (self.root / "2026-03-09 pack.json").write_text(json.dumps(PACK))
        got = admin_pack.read(date(2026, 3, 10))
        self.assertEqual(got["fetchedFor"], "2026-03-09")
        self.assertTrue(got["newerUnreadable"], "the newer file was there and could not be read")

    def test_skips_a_pack_that_is_not_utf_8(self):
        (self.root / "2026-03-10 pack.json").write_bytes(b"\xff\xfe not text")
        (self.root / "2026-03-09 pack.json").write_text(json.dumps(PACK))
        got = admin_pack.read(date(2026, 3, 10))
        self.assertEqual(got["fetchedFor"], "2026-03-09")
        self.assertTrue(got["newerUnreadable"])

    def test_the_tool_answers_with_the_pack_and_logs_no_money(self):
        (self.root / "2026-03-10 pack.json").write_text(json.dumps(PACK))
        with mock.patch.object(dashboard_mcp, "log") as log, \
                mock.patch.object(dashboard_mcp, "_today", lambda: date(2026, 3, 10)):
            answer = dashboard_mcp.handle({"method": "tools/call", "id": 1,
                                           "params": {"name": "admin_pack", "arguments": {}}})
        self.assertFalse(answer["isError"])
        self.assertIn("pack", answer["structuredContent"])
        self.assertNotIn("£", answer["content"][0]["text"], "the text part carries no amounts")
        log.assert_not_called()

    def test_a_failure_logs_its_kind_and_no_detail(self):
        with mock.patch.object(dashboard_mcp, "log") as log, \
                mock.patch.object(dashboard_mcp, "admin_pack_tool", side_effect=ValueError("£9,999 at /secret/path")):
            answer = dashboard_mcp.handle({"method": "tools/call", "id": 1,
                                           "params": {"name": "admin_pack", "arguments": {}}})
        self.assertTrue(answer["isError"])
        self.assertNotIn("£", json.dumps(answer))
        log.assert_called_once_with("admin_pack", "failed:", "ValueError")


if __name__ == "__main__":
    unittest.main()
