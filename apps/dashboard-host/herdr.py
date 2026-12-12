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
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

import herdr_inputs

HC = os.environ.get("HERDR_HC") or os.path.expanduser("~/.local/bin/hc")
# hc names the terminal it runs in as the sender and wraps what it types in <hc from="..."> tags, which a
# shell can't parse. The host acts for the person at the console, so it runs hc without that identity.
HC_ENV = {k: v for k, v in os.environ.items() if not k.startswith("HC_")}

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


class HerdrTimeout(HerdrError):
    """`hc` ran past its time limit and was stopped, so what it was doing may or may not have happened."""


def hc(*args: str, timeout: int = 20) -> str:
    """Runs `hc` and returns what it printed; raises HerdrError with its message when it fails."""
    if not os.path.exists(HC):
        raise HerdrError("Herdr isn't installed on this computer (no hc at %s)" % HC)
    try:
        run = subprocess.run([HC, *args], capture_output=True, text=True, timeout=timeout, env=HC_ENV)
    except subprocess.TimeoutExpired:
        raise HerdrTimeout("hc %s took longer than %d seconds" % (args[0], timeout)) from None
    if run.returncode != 0:
        raise HerdrError(error_text(run.stdout or run.stderr) or "hc %s failed" % args[0])
    return run.stdout


def hc_bytes(*args: str, timeout: int = 20) -> bytes:
    """Runs `hc` and returns its output as bytes; an exit code other than 0 gives an empty result."""
    if not os.path.exists(HC):
        raise HerdrError("Herdr isn't installed on this computer (no hc at %s)" % HC)
    try:
        run = subprocess.run([HC, *args], capture_output=True, timeout=timeout, env=HC_ENV)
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
    found = option_list(text)
    if found and "·" in found[1]:
        options = [o.strip() for o in found[1].split("·") if o.strip()]
        text = text[: found[0]].rstrip()
    return {"question": text, "options": options} if text else None


def option_list(text: str) -> tuple[int, str] | None:
    """The "(A · B)" that ends `text`, with parentheses inside a choice kept, as in "(North (Recommended) ·
    South)": where it starts, and what it holds. None when `text` does not end in one."""
    if not text.endswith(")"):
        return None
    depth = 0
    for i in range(len(text) - 1, -1, -1):
        if text[i] == ")":
            depth += 1
        elif text[i] == "(":
            depth -= 1
            if depth == 0:
                return i, text[i + 1:-1]
    return None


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
    """Why a blocked terminal waits, from `hc get`: {kind, message, question?, options?}. A question adds
    `questions`, every question of its call; a permission prompt adds its rows as `options`, read from
    the screen, and `otherOption`, the row that takes your own words, when it has one."""
    got = hc_json("get", address, timeout=10)
    status = (got or {}).get("status") or {}
    message = str(status.get("msg") or "")[:TEXT_MAX]
    detail = {"kind": status.get("kind") or status.get("reason") or (got or {}).get("reason") or None,
              "message": message or None}
    if detail["kind"] == "permission":
        # A command may hold "answer:" itself, so a permission prompt is never read as a question.
        detail.update(permission_detail(address))
        return detail
    asked = parse_question(message)
    if asked:
        detail.update(asked)
        detail["kind"] = detail["kind"] or "question"
        detail["questions"] = waiting_questions(address)
        shown = screen_question(address) if not detail["questions"] else None
        if shown:
            # The screen can be past the question Herdr names, which stays the call's first one.
            detail.update(question=shown["question"], options=[o["label"] for o in shown["options"]],
                          questions=[shown])
    return detail


def permission_detail(address: str) -> dict:
    """A permission prompt's rows as the screen shows them, and the one that takes your own words."""
    import herdr_ask

    try:
        prompt = herdr_ask.read_permission(hc("read", address, timeout=10))
    except HerdrError:
        return {}
    if not prompt or not prompt["rows"]:
        return {}
    other = prompt["other"]
    return {"options": [r["label"] for r in prompt["rows"]],
            "otherOption": "No, and tell Claude what to do differently" if other >= 0 else None}


def waiting_questions(address: str) -> list | None:
    """Every question of the AskUserQuestion call a terminal waits on, from its transcript, so each view can
    show the whole call: whether a question takes several answers, and the questions after the first. None
    when the transcript cannot be read."""
    import herdr_ask

    try:
        read = thread({"address": address, "detail": True, "limit": 40, "maxBytes": LAST_SAID_BYTES})
    except (HerdrError, OSError, ValueError):
        return None
    return herdr_ask.waiting_questions(read.get("entries") or [])


def screen_question(address: str) -> dict | None:
    """The question a terminal's screen shows, for a call its transcript does not hold yet."""
    import herdr_ask

    try:
        return herdr_ask.screen_question(hc("read", address, timeout=10))
    except HerdrError:
        return None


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


# The chat view's limits (`detail`): enough of each step to read it, while each poll stays small.
DETAIL_TEXT_MAX = 16000  # what was typed, and what Claude wrote
DETAIL_INPUT_MAX = 3000  # a tool call's input, as JSON
DETAIL_OUTPUT_MAX = 6000  # a tool's result, its start and its end
DETAIL_THINKING_MAX = 4000


def result_text(content) -> str:
    """A tool result's text: a string as it is, or the text blocks of a list joined, an image as [image]."""
    if isinstance(content, str):
        return content
    parts = []
    for block in content if isinstance(content, list) else []:
        if isinstance(block, dict) and block.get("type") == "text":
            parts.append(str(block.get("text") or ""))
        elif isinstance(block, dict) and block.get("type") == "image":
            parts.append("[image]")
    return "\n".join(parts)


def detail_entries(lines: list[str]) -> list[dict]:
    """The conversation for the chat view: each step with an `id` that stays the same from read to read,
    a tool call with its `input`, its result as a `result` step that names the call by `toolUseId`, and
    thinking as a `thinking` step. Bookkeeping records and side chains are left out, as in `entries`.
    The calls the chat draws from their input (see herdr_inputs) get it whole, within the page's share."""
    out: list[dict] = []
    drawn: list[tuple[dict, str, dict]] = []
    for line in lines:
        try:
            rec = json.loads(line)
        except ValueError:
            continue
        if not isinstance(rec, dict) or rec.get("isSidechain"):
            continue
        kind, at, uuid = rec.get("type"), rec.get("timestamp"), str(rec.get("uuid") or "")
        if kind == "system" and rec.get("subtype") == "away_summary":
            out.append({"id": uuid, "role": "summary", "at": at, "text": short(rec.get("content"), DETAIL_TEXT_MAX)})
            continue
        if kind == "system" and rec.get("subtype") == "local_command":
            # A command Claude Code runs itself (/context, /model): newer versions write what it printed, and
            # sometimes the command, as a system record with the same tags an older version put in a user
            # record. It is given as a user step, so the chat reads the tags as it reads a user step's.
            content = rec.get("content")
            if isinstance(content, str) and content.strip():
                out.append({"id": uuid, "role": "user", "at": at, "text": short_ends(content.strip(), DETAIL_TEXT_MAX)})
            continue
        if kind not in ("user", "assistant") or rec.get("isMeta"):
            continue
        message = rec.get("message") if isinstance(rec.get("message"), dict) else {}
        content = message.get("content")
        if isinstance(content, str):
            if kind == "user" and content.strip():
                out.append({"id": uuid, "role": "user", "at": at, "text": short(content.strip(), DETAIL_TEXT_MAX)})
            continue
        # Claude Code writes each block of a reply as a record of its own, each with the reply's id and usage.
        usage = message.get("usage") if isinstance(message.get("usage"), dict) else {}
        reply = {}
        if kind == "assistant" and isinstance(message.get("id"), str):
            reply["messageId"] = message["id"]
            if isinstance(usage.get("output_tokens"), int):
                reply["outputTokens"] = usage["output_tokens"]
        for n, block in enumerate(content if isinstance(content, list) else []):
            if not isinstance(block, dict):
                continue
            step = {"id": "%s:%d" % (uuid, n), "at": at, **reply}
            if block.get("type") == "text" and str(block.get("text") or "").strip():
                text = str(block["text"]).strip()
                out.append({**step, "role": kind, "text": short_ends(text, DETAIL_TEXT_MAX)})
            elif kind == "assistant" and block.get("type") == "thinking" and str(block.get("thinking") or "").strip():
                out.append({**step, "role": "thinking",
                            "text": short(str(block["thinking"]).strip(), DETAIL_THINKING_MAX)})
            elif kind == "assistant" and block.get("type") == "tool_use":
                data = block.get("input") if isinstance(block.get("input"), dict) else {}
                name = str(block.get("name") or "")
                # A question's input is what the chat draws as its card, so it is kept whole up to a message's size.
                limit = DETAIL_TEXT_MAX if name == "AskUserQuestion" else DETAIL_INPUT_MAX
                out.append({**step, "role": "tool", "tool": name, "text": tool_summary(block),
                            "toolUseId": str(block.get("id") or ""),
                            "input": short_ends(json.dumps(data, indent=2, ensure_ascii=False), limit)})
                if name in herdr_inputs.DRAWN_TOOLS:
                    drawn.append((out[-1], name, data))
            elif kind == "user" and block.get("type") == "tool_result":
                out.append({**step, "role": "result", "toolUseId": str(block.get("tool_use_id") or ""),
                            "text": short_ends(result_text(block.get("content")), DETAIL_OUTPUT_MAX),
                            "isError": block.get("is_error") is True})
    fit_drawn_inputs(drawn)
    return out


def fit_drawn_inputs(drawn: list[tuple[dict, str, dict]]) -> None:
    """Gives each drawn call, as (step, tool, input), its input whole up to `WHOLE_INPUT_MAX` characters, the
    newest first, until the page has spent `WHOLE_INPUT_PAGE`; older ones get `DETAIL_INPUT_MAX`. Each text
    cut short is named in the step's `inputCut`. An input that cannot be cut that way keeps its start and end."""
    spent = 0
    for step, name, data in reversed(drawn):
        limit = min(herdr_inputs.WHOLE_INPUT_MAX, max(DETAIL_INPUT_MAX, herdr_inputs.WHOLE_INPUT_PAGE - spent))
        fitted = herdr_inputs.fit(name, data, limit)
        if fitted:
            step["input"] = fitted[0]
            if fitted[1]:
                step["inputCut"] = fitted[1]
        spent += len(step["input"])


def claude_pid(address: str) -> int:
    """The process id of the Claude Code session in a terminal, from `hc get`; an error when there is none."""
    got = hc_json("get", address, timeout=10) or {}
    foreground = got.get("foreground") if isinstance(got.get("foreground"), dict) else {}
    pid = foreground.get("pid")
    if not isinstance(pid, int):
        raise HerdrError("%s has no running program" % address)
    if not any("claude" in os.path.basename(str(a)) for a in foreground.get("argv") or []):
        raise HerdrError("%s isn't running Claude Code" % address)
    return pid


def thread(args: dict) -> dict:
    """The newer part of the Claude transcript behind one Herdr terminal. `after` is the `size` an earlier
    call returned; only what was written since is read. Without it, the last `maxBytes` are read. `detail`
    gives each step an id, a tool call its input and result, and thinking (see `detail_entries`)."""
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
    pid = claude_pid(address)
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
    steps = detail_entries if args.get("detail") is True else entries
    found = steps([l.decode("utf-8", "replace") for l in complete.split(b"\n") if l.strip()])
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


def answer_permission(address: str, status: dict, prompt: str, choice: str | None, text: str | None = None) -> dict:
    """Answers the permission prompt a terminal waits on, once its message still reads as the prompt the
    reader saw: picks a row by its label as the screen shows it, or gives your own words on the row that
    takes them ("No, and tell Claude what to do differently"). The older Approve picks the plain "Yes",
    which allows this one action; Reject presses Escape, Claude's own "No"."""
    import herdr_ask

    if str(status.get("msg") or "")[:TEXT_MAX].strip() != prompt:
        raise HerdrError("the permission prompt in %s changed; read it again" % address)
    words = text.strip()[:ANSWER_MAX] if isinstance(text, str) and text.strip() else None
    decision = (choice or "").strip()
    if not words and not decision:
        raise HerdrError("give a choice or an answer in your own words")
    if not words and decision.lower() == "reject":
        hc("keys", address, "esc", timeout=10)
        picked = "Reject"
    else:
        label = "Yes" if decision.lower() == "approve" else decision
        picked = herdr_ask.answer_permission(address, None if words else label, words)
        picked = "Approve" if decision.lower() == "approve" and not words else picked
    return {"address": address, "question": prompt, "answered": True, "choice": picked,
            **({"text": words} if words else {}), "at": datetime.now(timezone.utc).isoformat()}


def answers_of(args: dict, question: str) -> list[dict]:
    """The answers an answer call gives, one per question of the call in its order: `answers` as
    [{question, picks, other}], or the older single `choice` or `text` for the waiting question."""
    given = args.get("answers")
    if isinstance(given, list) and given:
        found = []
        for a in given:
            if not isinstance(a, dict) or not str(a.get("question") or "").strip():
                raise HerdrError("each answer names its question")
            picks = a.get("picks") if isinstance(a.get("picks"), list) else []
            other = a.get("other") if isinstance(a.get("other"), str) else ""
            found.append({"question": str(a["question"]).strip(),
                          "picks": [str(p) for p in picks if isinstance(p, str) and p.strip()][:50],
                          "other": other.strip()[:2000]})
        return found
    choice = args.get("choice") if isinstance(args.get("choice"), str) and args["choice"].strip() else None
    text = args.get("text") if isinstance(args.get("text"), str) and args["text"].strip() else None
    if not choice and not text:
        raise HerdrError("give a choice or an answer in your own words")
    return [{"question": question, "picks": [choice] if choice else [], "other": "" if choice else text.strip()[:2000]}]


def answer(args: dict) -> dict:
    """Answers the question a terminal waits on: for each question of the call, the choices picked and any
    answer in your own words, then the review, as herdr_ask drives Claude Code's dialog. The question is
    read again first, and nothing is pressed unless the same question is still waiting. A permission
    prompt takes one of its rows by label, or own words on its row for them (answer_permission)."""
    import herdr_ask

    address = str(args.get("address") or "")
    question = str(args.get("question") or "").strip()
    if not ADDRESS.fullmatch(address):
        raise HerdrError("no terminal address")
    if not question:
        raise HerdrError("say which question you answer")
    got = hc_json("get", address, timeout=10) or {}
    status = got.get("status") or {}
    if status.get("state") != "blocked":
        raise HerdrError("%s no longer waits on a question" % address)
    if status.get("kind") == "permission":
        choice = args.get("choice") if isinstance(args.get("choice"), str) else None
        text = args.get("text") if isinstance(args.get("text"), str) else None
        return answer_permission(address, status, question, choice, text)
    answers = answers_of(args, question)
    asked = parse_question(str(status.get("msg") or ""))
    # The card names each question it answers, and `herdr_ask` presses nothing unless the screen shows it.
    # Herdr's own words name the call's first question only, so they check an answer that names none.
    named = isinstance(args.get("answers"), list) and bool(args["answers"])
    if not asked or (not named and asked["question"] != question):
        raise HerdrError("the question in %s changed; read it again" % address)
    herdr_ask.answer(address, answers, one_by_one=named)
    return {"address": address, "question": question, "answered": True, "answers": answers,
            **({"choice": answers[0]["picks"][0]} if len(answers) == 1 and len(answers[0]["picks"]) == 1
               and not answers[0]["other"] else {}),
            **({"text": answers[0]["other"]} if len(answers) == 1 and answers[0]["other"] else {}),
            "at": datetime.now(timezone.utc).isoformat()}


# The states `hc get` reports in status.state for an agent: idle, working, blocked and done. A message
# goes to an agent that is idle or done, and to one that is working: Claude Code takes typed input during
# a turn and holds it for its next step. An agent blocked on a question takes the message as that
# question's answer in its own words, and one blocked on a permission prompt with a row for own words
# takes it on that row. One blocked on anything else, where the Enter after the text could pick a choice,
# is refused; the card answers those.
SEND_STATES = ("idle", "working", "done")


def unsure_answer(address: str, deliver) -> dict:
    """A message given as a prompt's answer, with a timeout read as `send` reads one: the words may have
    gone, so the result says `sent: None` and `unsure: True`, never a refusal that invites a resend."""
    try:
        return {**deliver(), "sent": True, "asAnswer": True}
    except HerdrTimeout as ex:
        return {"address": address, "sent": None, "unsure": True, "asAnswer": True, "reason": str(ex),
                "at": datetime.now(timezone.utc).isoformat()}


def send(args: dict) -> dict:
    """Sends a message to the agent in a terminal, as if typed: `hc send` pastes the text, line breaks
    and all, as one bracketed paste and then presses Enter once. Sent while the agent is idle, done or
    working. While it waits on a one-question call, the message answers that question in your own words,
    through `answer`, and a permission prompt with a row for own words takes it there. Refused while it is
    blocked on anything else, or is no agent at all.

    The state read here gives the reason in words. The guard that holds is `hc send` itself: without
    --force it refuses a program that is blocked when it types, so an agent that opens a prompt after
    the read is still refused. How the typing went is `typed`'s answer."""
    address = str(args.get("address") or "")
    text = args.get("text") if isinstance(args.get("text"), str) else ""
    if not ADDRESS.fullmatch(address):
        raise HerdrError("no terminal address")
    if not text.strip():
        raise HerdrError("nothing to send")
    if len(text.strip()) > SEND_MAX:
        raise HerdrError("the message is over %d characters; send it in parts" % SEND_MAX)
    got = hc_json("get", address, timeout=10) or {}
    status = got.get("status") or {}
    state = status.get("state")
    asked = parse_question(str(status.get("msg") or "")) if state == "blocked" else None
    if asked and status.get("kind") in (None, "question"):
        if len(text.strip()) > ANSWER_MAX:
            raise HerdrError("%s waits on a question, and an answer in your own words holds at most %d characters"
                             % (address, ANSWER_MAX))
        return unsure_answer(address, lambda: answer({"address": address, "question": asked["question"],
                                                       "text": text.strip()}))
    if state == "blocked" and status.get("kind") == "permission" and permission_detail(address).get("otherOption"):
        if len(text.strip()) > ANSWER_MAX:
            raise HerdrError("%s waits on a permission prompt, and your own words to it hold at most %d characters"
                             % (address, ANSWER_MAX))
        return unsure_answer(address, lambda: answer_permission(
            address, status, str(status.get("msg") or "")[:TEXT_MAX].strip(), None, text.strip()))
    if state == "blocked":
        raise HerdrError("%s waits on a prompt Atlas cannot read; answer it from its card, so Enter does not pick "
                         "a choice by mistake" % address)
    if state not in SEND_STATES:
        raise HerdrError("%s is %s; a message goes only to an agent that is idle, working or done"
                         % (address, state or "not running an agent"))
    return typed(address, text.strip())


def typed(address: str, text: str) -> dict:
    """`hc send --json` without --force. Herdr answers `started: true` once it has typed the message,
    for an agent that is idle, done or working alike. While a person has an unfinished draft in the
    terminal, `hc send` waits until they stop (Herdr's draft_wait, 60 seconds after the last key) and
    would then paste after their draft. Atlas waits HELD_WAIT seconds and then stops it, which types
    nothing, as tried against a terminal with a draft. Herdr may still have typed it just before the
    stop, so the answer is `held` only while `drafted` shows text in the input box; otherwise it is
    unsure. A held answer keeps the message in the console with Retry, and nothing goes out later on
    its own. An answer without `started: true` is unsure too."""
    now = lambda: datetime.now(timezone.utc).isoformat()
    try:
        out = hc("send", address, text, "--json", timeout=HELD_WAIT)
    except HerdrTimeout as ex:
        if drafted(address):
            return {"address": address, "sent": False, "held": True, "reason": HELD_REASON, "at": now()}
        return {"address": address, "sent": None, "unsure": True, "reason": str(ex), "at": now()}
    try:
        answer = json.loads(out) if out.strip() else {}
    except ValueError:
        answer = {}
    if isinstance(answer, dict) and answer.get("started") is True:
        return {"address": address, "sent": True, "at": now()}
    return {"address": address, "sent": None, "unsure": True, "at": now(),
            "reason": "Herdr took the message but did not say it typed it; it may still arrive"}


def drafted(address: str) -> bool:
    """Whether Claude Code's input box, the last screen line that starts with ❯, still holds text.
    Herdr pastes after a draft and presses Enter, which empties the box, so text there means Herdr
    has not typed the message. A screen that cannot be read counts as no draft."""
    try:
        screen = hc("read", address, timeout=10)
    except HerdrError:
        return False
    boxes = [line.strip() for line in screen.splitlines() if line.lstrip().startswith("\u276f")]
    return bool(boxes) and bool(boxes[-1][1:].strip())


SEND_MAX = 8000  # characters one message holds: the box's 4,000 and the @path mentions of its files
HELD_WAIT = 10  # seconds `hc send` may wait on a person's draft before Atlas stops it; a plain send takes under 1
HELD_REASON = "someone is typing in that terminal"
ANSWER_MAX = 2000  # characters an answer in your own words holds, as the Other row takes it

SCREEN_LINES_MAX = 1000  # lines of history `herdr_screen` reads above the screen, at most
SCREEN_TEXT_MAX = 256 * 1024  # characters of screen text one call returns, the newest kept


def screen(args: dict) -> dict:
    """The text on a terminal's screen, as `hc read --json` gives it: plain text, no colour. `lines` adds
    that many lines of history above the screen. Changes nothing."""
    address = str(args.get("address") or "").strip()
    if not ADDRESS.fullmatch(address):
        raise HerdrError("address must be a Herdr terminal address, such as t3 or server/t8")
    lines = args.get("lines")
    lines = max(0, min(lines, SCREEN_LINES_MAX)) if isinstance(lines, int) and not isinstance(lines, bool) else 0
    local = local_machine()
    if local and address.startswith(local + "/"):
        address = address[len(local) + 1:]
    machine, terminal = split_address(address, local)
    more = ["--lines", str(lines)] if lines else []
    got = hc_json("read", address, *more, timeout=10)
    if not isinstance(got, dict) or not isinstance(got.get("text"), str):
        raise HerdrError("hc read gave no screen for %s" % address)
    text = got["text"]
    return {"address": address if "/" in address else "%s/%s" % (local, address) if local else address,
            "machine": machine, "terminal": terminal, "text": text[-SCREEN_TEXT_MAX:],
            "complete": got.get("complete") is not False, "how": str(got.get("how") or "screen"),
            "lines": lines, "fetchedAt": datetime.now(timezone.utc).isoformat()}


# Herdr's own events, followed in the background, so the console hears a change at once instead of on
# its next poll. Only what the console shows counts as a change: a terminal's state, its status, and
# what a blocked one asks.
_watch = {"seq": 0, "digest": None, "at": None, "thread": None}
_watch_cond = threading.Condition()
CHANGES_WAIT_MAX = 25


def status_digest(terminals: list) -> tuple:
    """What the console shows of each terminal, to tell a change worth a new read from a screen update."""
    rows = []
    for t in terminals:
        if not isinstance(t, dict):
            continue
        status = t.get("status") if isinstance(t.get("status"), dict) else {}
        blocked = status.get("state") == "blocked"
        rows.append((str(t.get("address")), t.get("state"), status.get("state"),
                     status.get("msg") if blocked else None))
    return tuple(sorted(rows, key=lambda row: row[0]))


_seen: dict = {}


def _note_change(terminals: list) -> None:
    digest = status_digest(terminals)
    with _watch_cond:
        if digest != _watch["digest"]:
            _watch["digest"] = digest
            _watch["seq"] += 1
            _watch["at"] = datetime.now(timezone.utc).isoformat()
            _watch_cond.notify_all()


def apply_event(event: dict, seen: dict) -> bool:
    """Brings `seen` (address -> terminal facts) up to date with one line of `hc events`: the snapshot it
    starts with ({terminals: [...]}), or a change ({method: "event", params: {terminal, type, data}}).
    Returns whether it was one of the two."""
    if isinstance(event.get("terminals"), list):
        seen.clear()
        for t in event["terminals"]:
            if isinstance(t, dict) and t.get("address"):
                seen[str(t["address"])] = dict(t)
        return True
    params = event.get("params") if event.get("method") == "event" else None
    if not isinstance(params, dict) or not params.get("terminal"):
        return False
    address = str(params["terminal"])
    data = params.get("data") if isinstance(params.get("data"), dict) else {}
    terminal = seen.setdefault(address, {"address": address})
    if isinstance(data.get("status"), dict):
        terminal["status"] = data["status"]
    if isinstance(data.get("state"), str) and params.get("type") != "turn":
        terminal["state"] = data["state"]
    return True


def _follow() -> None:
    """Reads `hc events` for as long as the host runs, and starts it again when it stops."""
    while True:
        try:
            proc = subprocess.Popen([HC, "events", "--json"], stdout=subprocess.PIPE,
                                    stderr=subprocess.DEVNULL, text=True, env=HC_ENV)
            for line in proc.stdout or []:
                try:
                    event = json.loads(line)
                except ValueError:
                    continue
                if isinstance(event, dict) and apply_event(event, _seen):
                    _note_change(list(_seen.values()))
            proc.wait()
        except OSError:
            pass
        time.sleep(5)


def _ensure_following() -> bool:
    with _watch_cond:
        thread = _watch["thread"]
        if thread is None or not thread.is_alive():
            if not os.path.exists(HC):
                return False
            thread = threading.Thread(target=_follow, name="herdr-events", daemon=True)
            thread.start()
            _watch["thread"] = thread
        return True


def changes(args: dict) -> dict:
    """Waits until Herdr's terminals change from what `since` saw, or up to `wait` seconds, then says
    where things stand: {seq, changedAt, following}. A caller passes back the seq it got, so each answer
    means "something changed" or "nothing did"."""
    since = args.get("since") if isinstance(args.get("since"), int) else -1
    wait = args.get("wait") if isinstance(args.get("wait"), (int, float)) else 0
    wait = max(0.0, min(float(wait), CHANGES_WAIT_MAX))
    following = _ensure_following()
    with _watch_cond:
        if following and wait:
            _watch_cond.wait_for(lambda: _watch["seq"] != since, timeout=wait)
        return {"seq": _watch["seq"], "changedAt": _watch["at"], "following": following}
