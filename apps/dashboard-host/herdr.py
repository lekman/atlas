"""Herdr's terminals and the Claude transcripts behind them, read through herdr-core's `hc` command.

On a hub (a machine that has other machines added in Herdr), `hc ls` lists the terminals of every added
machine as well as its own. Each call here runs `hc` once or twice and changes nothing.

`hc` is called by its full path: apps that launchd or the Claude app start have no `~/.local/bin` on PATH.
`HERDR_HC` overrides the path.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

HC = os.environ.get("HERDR_HC") or os.path.expanduser("~/.local/bin/hc")

# A terminal address as `hc` prints it (`t8`, `server/t8`) or a name given with --name.
ADDRESS = re.compile(r"(?:[A-Za-z0-9][A-Za-z0-9._-]{0,63}/)?[A-Za-z0-9][A-Za-z0-9._-]{0,63}")
SESSION_ID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")

THREAD_BYTES = 512 * 1024  # how much of a transcript one call reads, at most
THREAD_BYTES_MAX = 2 * 1024 * 1024
THREAD_ENTRIES = 60
TEXT_MAX = 2000
LAST_SAID_BYTES = 256 * 1024  # how much of a transcript is read for a finished agent's last words

# Finds the session record for a process and prints the session id, the transcript path and its size in
# bytes, then the transcript from byte `after` on, at most `max` bytes, cut from the end. Run with /bin/sh on
# the terminal's machine, so one round trip reads it. Every account's folder (~/.claude, ~/.claude-*) is
# searched, since sessions run under more than one Claude account. `hc file read` is not used: it refuses
# files over 64 MB, and long transcripts are larger.
THREAD_SCRIPT = r"""
pid=$1; after=$2; max=$3
for f in "$HOME"/.claude*/sessions/"$pid".json; do
  [ -f "$f" ] || continue
  sid=$(sed -n 's/.*"sessionId":"\([0-9a-f-]*\)".*/\1/p' "$f")
  [ -n "$sid" ] || continue
  dir=${f%/sessions/*}
  for t in "$dir"/projects/*/"$sid".jsonl; do
    [ -f "$t" ] || continue
    size=$(wc -c < "$t" | tr -d ' ')
    [ "$after" -gt "$size" ] && after=0
    from=$after
    [ $((size - from)) -gt "$max" ] && from=$((size - max))
    # One byte more before a cut, so the reader can tell whether the cut fell on a line's start.
    [ "$from" -gt 0 ] && [ "$from" -ne "$after" ] && from=$((from - 1))
    printf '%s\n%s\n%s\n%s\n' "$sid" "$t" "$size" "$from"
    # From byte `from` to the size measured above, even if Claude writes more meanwhile.
    [ "$size" -gt "$from" ] && tail -c +$((from + 1)) "$t" | head -c $((size - from))
    exit 0
  done
done
exit 3
"""


class HerdrError(RuntimeError):
    pass


def hc(*args: str, timeout: int = 20) -> str:
    """Runs `hc` and returns what it printed; raises HerdrError with its message when it fails."""
    if not os.path.exists(HC):
        raise HerdrError("Herdr isn't installed on this computer (no hc at %s)" % HC)
    try:
        run = subprocess.run([HC, *args], capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise HerdrError("hc %s took longer than %d seconds" % (args[0], timeout)) from None
    if run.returncode != 0:
        raise HerdrError(error_text(run.stdout or run.stderr) or "hc %s failed" % args[0])
    return run.stdout


def hc_bytes(*args: str, timeout: int = 20) -> bytes:
    """Runs `hc` and returns its output as bytes; an exit code other than 0 gives an empty result."""
    if not os.path.exists(HC):
        raise HerdrError("Herdr isn't installed on this computer (no hc at %s)" % HC)
    try:
        run = subprocess.run([HC, *args], capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise HerdrError("hc %s took longer than %d seconds" % (args[0], timeout)) from None
    return run.stdout if run.returncode == 0 else b""


def error_text(out: str) -> str:
    """The message from hc's JSON error ({error: {message}}), or its first line."""
    try:
        doc = json.loads(out)
        if isinstance(doc, dict) and isinstance(doc.get("error"), dict):
            return str(doc["error"].get("message") or "")[:300]
    except ValueError:
        pass
    return out.strip().splitlines()[0][:300] if out.strip() else ""


def hc_json(*args: str, timeout: int = 20):
    out = hc(*args, "--json", timeout=timeout)
    try:
        return json.loads(out)
    except ValueError:
        raise HerdrError("hc %s didn't print JSON" % args[0]) from None


_local_name: dict = {}


def local_machine() -> str:
    """This computer's name in Herdr (`macbook`, `server`), which `hc ls` leaves off its own addresses."""
    if "name" not in _local_name:
        try:
            status = hc_json("server", "status", timeout=10)
            _local_name["name"] = str(((status or {}).get("core") or {}).get("name") or "") or None
        except HerdrError:
            return ""
    return _local_name["name"] or ""


def split_address(address: str, local: str) -> tuple[str, str]:
    """(machine, terminal) for an address: `server/t8` is on server, `t3` on this computer."""
    machine, _, terminal = address.rpartition("/")
    return (machine or local, terminal)


def parse_question(message: str) -> dict | None:
    """The question Claude reports while it waits, as `answer: Which colour? (Red · Blue)`, possibly after a
    failed hook's error text. Returns {question, options}, or None when the message holds no question."""
    if not isinstance(message, str) or "answer:" not in message:
        return None
    text = message.rsplit("answer:", 1)[1].strip()
    options: list[str] = []
    found = re.search(r"\(([^()]*)\)\s*$", text)
    if found and "·" in found.group(1):
        options = [o.strip() for o in found.group(1).split("·") if o.strip()]
        text = text[: found.start()].rstrip()
    return {"question": text, "options": options} if text else None


def terminal_record(raw: dict, local: str) -> dict:
    """One terminal from `hc ls`, in the shape the console reads."""
    address = str(raw.get("address") or "")
    machine, terminal = split_address(address, local)
    where = str(raw.get("where") or "")
    space, _, tab = where.rpartition(" / ")
    if not space:
        space, tab = where, ""
    cwd = str(raw.get("cwd") or "")
    status = raw.get("status")
    return {
        "address": address if "/" in address or not local else "%s/%s" % (local, terminal),
        "machine": machine,
        "terminal": terminal,
        "agent": raw.get("agent") or None,
        "folder": os.path.basename(cwd.rstrip("/")) or None,
        "cwd": cwd or None,
        "state": raw.get("state") or None,
        "status": status if isinstance(status, str) else None,
        "where": where or None,
        "space": space or None,
        "session": space or None,
        "tab": tab or None,
        "turn": raw.get("turn") if isinstance(raw.get("turn"), int) else None,
    }


def blocked_detail(address: str) -> dict:
    """Why a blocked terminal waits, from `hc get`: {kind, message, question?, options?}."""
    got = hc_json("get", address, timeout=10)
    status = (got or {}).get("status") or {}
    message = str(status.get("msg") or "")[:TEXT_MAX]
    detail = {"kind": status.get("kind") or status.get("reason") or (got or {}).get("reason") or None,
              "message": message or None}
    asked = parse_question(message)
    if asked:
        detail.update(asked)
        detail["kind"] = detail["kind"] or "question"
    return detail


def agents() -> dict:
    """Every terminal Herdr knows on this computer and the machines added to it, with the waiting question
    for each blocked one and the last message of each finished one. Machines that do not answer are
    listed with their state."""
    listing = hc_json("ls") or {}
    local = local_machine()
    raw = [t for t in listing.get("terminals") or [] if isinstance(t, dict)]
    terminals = [terminal_record(t, local) for t in raw]
    # `hc get` takes the address as `hc ls` printed it, without this computer's name.
    blocked = [(str(t.get("address")), rec) for t, rec in zip(raw, terminals) if rec["status"] == "blocked"]

    def read(item):
        addr, rec = item
        try:
            rec["blocked"] = blocked_detail(addr)
        except HerdrError as ex:
            rec["blocked"] = {"kind": None, "message": None, "error": str(ex)}

    # A finished turn can end on something for the reader to do. Its last message says so.
    done = [(str(t.get("address")), rec) for t, rec in zip(raw, terminals)
            if rec["status"] == "done" and rec["agent"]]

    def last(item):
        addr, rec = item
        try:
            rec["lastSaid"] = last_said(thread({"address": addr, "limit": 20, "maxBytes": LAST_SAID_BYTES}))
        except (HerdrError, OSError, ValueError):
            rec["lastSaid"] = None

    jobs = [(read, b) for b in blocked] + [(last, d) for d in done]
    if jobs:
        with ThreadPoolExecutor(max_workers=min(8, len(jobs))) as pool:
            list(pool.map(lambda job: job[0](job[1]), jobs))
    machines = [{"name": m.get("name"), "state": m.get("state")}
                for m in listing.get("machines") or [] if isinstance(m, dict)]
    return {"local": local or None, "machines": machines, "terminals": terminals,
            "hiddenFinished": listing.get("hidden_finished"),
            "fetchedAt": datetime.now(timezone.utc).isoformat()}


def last_said(read: dict) -> dict | None:
    """What the agent said last, when nothing was typed to it after: {at, text}, or None."""
    for entry in reversed(read.get("entries") or []):
        if entry.get("role") == "user":
            return None
        if entry.get("role") == "assistant" and entry.get("text"):
            return {"at": entry.get("at"), "text": entry["text"]}
    return None


def short(value, limit: int = TEXT_MAX) -> str:
    text = value if isinstance(value, str) else ""
    return text if len(text) <= limit else text[: limit - 1] + "…"


def short_ends(value, limit: int = TEXT_MAX) -> str:
    """Long text with its start and its end, since an agent's message ends with what it asks of the reader
    (a Do list, a Decide table, a question)."""
    text = value if isinstance(value, str) else ""
    if len(text) <= limit:
        return text
    head = limit // 4
    return text[:head].rstrip() + "\n…\n" + text[-(limit - head - 3):].lstrip()


def tool_summary(block: dict) -> str:
    """A tool call in one line: its name and the input field that says what it does."""
    data = block.get("input") if isinstance(block.get("input"), dict) else {}
    for key in ("description", "command", "file_path", "pattern", "url", "prompt", "query", "skill"):
        if isinstance(data.get(key), str) and data[key].strip():
            return short(data[key].strip().splitlines()[0], 200)
    questions = data.get("questions")
    if isinstance(questions, list) and questions and isinstance(questions[0], dict):
        return short(str(questions[0].get("question") or ""), 200)
    return ""


def entries(lines: list[str]) -> list[dict]:
    """The conversation in transcript lines: what was typed, what Claude wrote, the tools it called and the
    away summaries. Tool results, thinking and bookkeeping records are left out."""
    out: list[dict] = []
    for line in lines:
        try:
            rec = json.loads(line)
        except ValueError:
            continue
        if not isinstance(rec, dict) or rec.get("isSidechain"):
            continue
        kind, at = rec.get("type"), rec.get("timestamp")
        if kind == "system" and rec.get("subtype") == "away_summary":
            out.append({"role": "summary", "at": at, "text": short(rec.get("content"))})
            continue
        if kind not in ("user", "assistant"):
            continue
        message = rec.get("message") if isinstance(rec.get("message"), dict) else {}
        content = message.get("content")
        if isinstance(content, str):
            if kind == "user" and content.strip() and not rec.get("isMeta"):
                out.append({"role": "user", "at": at, "text": short(content.strip())})
            continue
        if not isinstance(content, list):
            continue
        for block in content:
            if not isinstance(block, dict):
                continue
            if block.get("type") == "text" and str(block.get("text") or "").strip() and not rec.get("isMeta"):
                text = str(block["text"]).strip()
                out.append({"role": kind, "at": at, "text": short_ends(text) if kind == "assistant" else short(text)})
            elif kind == "assistant" and block.get("type") == "tool_use":
                out.append({"role": "tool", "at": at, "tool": str(block.get("name") or ""),
                            "text": tool_summary(block)})
    return out


def thread(args: dict) -> dict:
    """The newer part of the Claude transcript behind one Herdr terminal. `after` is the `size` an earlier
    call returned; only what was written since is read. Without it, the last `maxBytes` are read."""
    address = str(args.get("address") or "").strip()
    if not ADDRESS.fullmatch(address):
        raise HerdrError("address must be a Herdr terminal address, such as t3 or server/t8")
    after = args.get("after") if isinstance(args.get("after"), int) and args["after"] >= 0 else 0
    max_bytes = args.get("maxBytes") if isinstance(args.get("maxBytes"), int) else THREAD_BYTES
    max_bytes = max(4096, min(max_bytes, THREAD_BYTES_MAX))
    limit = args.get("limit") if isinstance(args.get("limit"), int) else THREAD_ENTRIES
    limit = max(1, min(limit, 500))

    local = local_machine()
    if local and address.startswith(local + "/"):
        address = address[len(local) + 1:]
    machine, _ = split_address(address, local)
    got = hc_json("get", address, timeout=10) or {}
    foreground = got.get("foreground") if isinstance(got.get("foreground"), dict) else {}
    pid = foreground.get("pid")
    if not isinstance(pid, int):
        raise HerdrError("%s has no running program" % address)
    if not any("claude" in os.path.basename(str(a)) for a in foreground.get("argv") or []):
        raise HerdrError("%s isn't running Claude Code" % address)

    on = ["--on", machine] if "/" in address else []
    # Bytes, not text: `tail -c` can cut a character in half at the start of the read.
    out = hc_bytes("exec", *on, "--timeout", "20", "/bin/sh", "-c", THREAD_SCRIPT, "sh",
                   str(pid), str(after), str(max_bytes), timeout=30)
    head = out.split(b"\n", 4)
    if (len(head) < 5 or not SESSION_ID.fullmatch(head[0].decode("ascii", "replace"))
            or not head[2].isdigit() or not head[3].isdigit()):
        raise HerdrError("no Claude transcript found for %s" % address)
    session_id, path, body = head[0].decode(), head[1].decode("utf-8", "replace"), head[4]
    size, start = int(head[2]), int(head[3])
    complete, start, cursor = complete_lines(body, start, after)
    found = entries([l.decode("utf-8", "replace") for l in complete.split(b"\n") if l.strip()])
    return {"address": address if "/" in address else "%s/%s" % (local, address) if local else address,
            "machine": machine, "sessionId": session_id, "transcript": os.path.basename(path),
            "size": cursor, "fileSize": size, "from": start, "truncated": start > after,
            "entries": found[-limit:], "fetchedAt": datetime.now(timezone.utc).isoformat()}


def complete_lines(body: bytes, start: int, after: int) -> tuple[bytes, int, int]:
    """The whole lines in a read that began at byte `start`, where they begin, and where the next read
    should begin. A read that did not begin at an earlier call's cursor starts one byte early, so the
    part up to the first newline is a cut line, or only that newline. A last line without its newline is
    still being written, so the cursor stays before it."""
    if start > 0 and start != after:
        cut = body.find(b"\n")
        dropped = len(body) if cut < 0 else cut + 1
        body, start = body[dropped:], start + dropped
    end = body.rfind(b"\n") + 1
    return body[:end], start, start + end
