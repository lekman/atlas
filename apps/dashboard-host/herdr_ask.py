"""Answering an AskUserQuestion dialog in a Herdr terminal: the screen read as rows, then the keys that pick.

Claude Code draws the dialog as below. The keys were learned on a live Claude Code 2.1 terminal:

    ←  ☐ Gates  ☐ Depot  ✔ Submit  →      tabs, when the call has several questions or one multi-select
    Which gates need a check?
    ❯ 1. [ ] Gate 1                       a multi-select row; a single-select row has no box
             North side                   the option's description, not a row
      4. [ ] Type something               the Other row: the last numbered row before the rule
         Next                             multi-select only: "Next", or "Submit" on the last question
    ──────────
      5. Chat about this                  below the rule, never pressed

- Up and Down move the cursor. A single-select row is picked with Enter, which moves on to the next question,
  or ends the call when it has only one question.
- Enter toggles a multi-select row and leaves the cursor where it is. Enter on Next or Submit moves on.
- Typed text goes into the Other row. In a multi-select question typing ticks the row, and the Enter that
  `hc send` presses after the text unticks it, so the row is read again and ticked when it is not.
- Ctrl+U empties the Other row.
- Left and Right move between the tabs, and stop at either end. On the Other row they move the text caret.
- After the last question a "Review your answers" tab lists every answer; Enter on "Submit answers" ends it.

Claude Code 2.1.340 and later draw it without the boxes in the tab line and without "Chat about this":

    ──────────
      Ask  Gate ✔   Checks   Submit       tabs; a call with one question reads "Ask · Gate" and has none
      Which gate opens first?
      ❯ 1. North gate
           Faces the yard
        2. South gate ✔                   a single-select row picked before
        3. Type something else
      ↑/↓ to navigate · Esc to cancel     always there; some versions draw "esc" in lower case

The keys work as above. One question alone has no review, even a multi-select one. The review has no
heading: it lists "Gate:    North gate" for each tab, own words in quotes, "Not answered" for a tab left out.
These versions write a call to the transcript only once it is answered, so the screen is the only place to
read it, and it shows one question at a time. Such a call is answered one question at a time, and the last
answer submits it.

The screen is read again before each group of keys: before each question, after ticking a question's rows,
and after each Left on the way back to the first tab. A dialog with tabs is checked on its Review screen
before Submit answers is pressed; a single question without tabs has no review.
"""
from __future__ import annotations

import json
import re
import time

import herdr
from herdr_match import same_question, screen_text, squash

RULE = re.compile(r"^\s*─{8,}")
ROW = re.compile(r"^\s*(❯)?\s*(\d+)\.\s+(.*?)\s*$")
MOVE_ON = re.compile(r"^\s*(❯)?\s*(Submit|Next)\s*$")
BOX = re.compile(r"^\[(.)\]\s?(.*)$")
TAB = re.compile(r"[☐☒]")
HEADER = re.compile(r"^\s*(?:←\s+)?[☐☒]")
REVIEW = "Review your answers"
ASK = re.compile(r"^\s*Ask(?: · |\s{2,})(\S.*?)\s*$")
ASK_FOOTER = re.compile(r"·\s+esc to cancel\s*$", re.I)
UNANSWERED = "Not answered"
OTHER_EMPTY = re.compile(r"^type something(?: else)?\.?$", re.I)
PAUSE = 0.3  # seconds for the terminal to draw what a key changed
TEXT_MAX = 2000
REVIEW_PREFIX = 60  # characters of each answer the review must show, spaces left out


class Dialog:
    """One reading of the question dialog on a terminal's screen."""

    def __init__(self, kind: str, tabs: int, question: str, rows: list[dict], move_on: dict | None,
                 lines: list[str], headers: list[str] | None = None):
        self.kind = kind  # "question", "review" or "none"
        self.tabs = tabs  # how many question tabs; 0 when the dialog has no tab line
        self.question = question
        self.rows = rows  # [{index, label, checked, cursor}], the Other row last
        self.move_on = move_on  # {cursor} for the Next or Submit line, or None
        self.lines = lines  # the dialog's lines, for the review's check
        self.headers = headers  # each question's short name, as 2.1.340 and later draw them, or None

    @property
    def multi(self) -> bool:
        return any(r["box"] for r in self.rows)

    @property
    def cursor(self) -> int:
        """Where the cursor is: a row's index, len(rows) on Next or Submit, or 0 when no line shows it."""
        if self.move_on and self.move_on["cursor"]:
            return len(self.rows)
        return next((i for i, r in enumerate(self.rows) if r["cursor"]), 0)


def plain(text: str) -> str:
    """Text as both sides can compare it: no Markdown marks, single spaces, no case."""
    return re.sub(r"\s+", " ", re.sub(r"[*_`]", "", str(text or ""))).strip().lower()


def resolve(rows: list[dict], label: str) -> int:
    """The position of the row labelled `label`: the exact label, else the one row that matches after
    `plain`. Raises when no row, or more than one, matches."""
    exact = [i for i, r in enumerate(rows) if r["label"] == label]
    loose = [i for i, r in enumerate(rows) if plain(r["label"]) == plain(label)]
    hits = exact or loose
    if not hits:
        raise herdr.HerdrError("%r is not one of the choices on the screen" % label)
    if len(hits) > 1:
        raise herdr.HerdrError("%r matches more than one choice on the screen; nothing was pressed" % label)
    return hits[0]


def read_dialog(screen: str) -> Dialog:
    """The dialog at the bottom of a terminal's screen, from its last tab or header line."""
    lines = screen.splitlines()
    start = max((i for i, line in enumerate(lines) if HEADER.match(line)), default=-1)
    ask = max((i for i, line in enumerate(lines) if ASK.match(line) and i and RULE.match(lines[i - 1])), default=-1)
    if ask > start:
        return read_ask(lines[ask:])
    if start < 0:
        return Dialog("none", 0, "", [], None, [])
    header = lines[start]
    end = next((i for i in range(start + 1, len(lines)) if RULE.match(lines[i])), len(lines))
    body = lines[start + 1:end]
    tabs = len(TAB.findall(header)) if header.strip().startswith("←") else 0
    if next((line.strip() for line in body if line.strip()), "") == REVIEW:
        return Dialog("review", tabs, REVIEW, [], None, body)
    question, rows, move_on = read_rows(body)
    return Dialog("question" if rows else "none", tabs, question, rows, move_on, body)


def read_ask(lines: list[str]) -> Dialog:
    """The dialog as Claude Code 2.1.340 and later draw it, from its "Ask" line on."""
    end = next((i for i, line in enumerate(lines) if ASK_FOOTER.search(line)), -1)
    if end < 0:
        return Dialog("none", 0, "", [], None, [])
    body = lines[1:end]
    names = re.split(r"\s{2,}", lines[0].strip())[1:]
    headers = [re.sub(r"\s*✔$", "", name) for name in names[:-1]] if names[-1:] == ["Submit"] else []
    question, rows, move_on = read_rows(body)
    if headers and [r["label"] for r in rows] == ["Submit answers", "Cancel"]:
        return Dialog("review", len(headers), REVIEW, [], None, body, headers)
    return Dialog("question" if rows else "none", len(headers), question, rows, move_on, body, headers)


def read_rows(body: list[str]) -> tuple[str, list[dict], dict | None]:
    """A dialog's question, its rows, each with the description under it, and its Next or Submit line."""
    first = next((i for i, line in enumerate(body) if ROW.match(line)), len(body))
    question = screen_text(body[:first])
    rows, move_on = [], None
    column = ROW.match(body[first]).start(2) if first < len(body) else -1
    for line in body[first:]:
        found = ROW.match(line)
        # A description is indented under its option, so a numbered one starts right of the options' numbers.
        if found and found.start(2) == column:
            label = found.group(3)
            box = BOX.match(label)
            checked = bool(box) and box.group(1).strip() != ""
            if box:
                label = box.group(2)
            elif label.endswith(" ✔"):
                label, checked = label[:-2].rstrip(), True
            rows.append({"index": len(rows), "label": label, "checked": checked, "cursor": bool(found.group(1)),
                         "box": bool(box), "description": ""})
            continue
        found = MOVE_ON.match(line)
        if found:
            move_on = {"cursor": bool(found.group(1)), "label": found.group(2)}
        elif rows and move_on is None:
            rows[-1]["description"] = (rows[-1]["description"] + " " + line.strip()).strip()
    return question, rows, move_on


def moves(start: int, target: int) -> list[str]:
    """The arrow keys from one row to another."""
    return ["down"] * (target - start) if target > start else ["up"] * (start - target)


def picks_of(answer: dict) -> list[str]:
    picks = answer.get("picks")
    return [p for p in picks if isinstance(p, str) and p.strip()] if isinstance(picks, list) else []


def other_of(answer: dict) -> str | None:
    other = answer.get("other")
    return other.strip()[:TEXT_MAX] if isinstance(other, str) and other.strip() else None


def review_words(answer: dict, dialog: Dialog) -> str:
    """The answer as the review tab lists it: the picks in the order of the rows each resolves to, then the
    Other words. `one` has already resolved every pick, so labels that differ only in case keep their rows."""
    picks = sorted(picks_of(answer), key=lambda p: resolve(dialog.rows[:-1], p))
    other = other_of(answer)
    return ", ".join(picks + ([other] if other else []))


def review_answers(lines: list[str]) -> list[str]:
    """Each answer the review tab lists after its "→", with the lines a long one wraps onto."""
    found: list[str] = []
    wrapping = False
    for line in lines:
        text = line.strip()
        if text.startswith("→"):
            found.append(text[1:].strip())
            wrapping = True
        elif not text or text.startswith("●") or ROW.match(line):
            wrapping = False
        elif wrapping:
            found[-1] += " " + text
    return found


def ask_review(dialog: Dialog) -> list[str]:
    """Each answer the review lists on 2.1.340 and later, in the order of the tabs, with the lines a long
    one wraps onto. Own words lose the quotes drawn around them."""
    found: list[str] = []
    for line in dialog.lines:
        text = line.strip()
        if ROW.match(line):
            break
        name = dialog.headers[len(found)] + ":" if len(found) < len(dialog.headers) else None
        if name and text.startswith(name):
            found.append(text[len(name):].strip())
        elif found and text:
            found[-1] += " " + text
    return found


def unquoted(text: str) -> str:
    """Text without quotes and backslashes, since the newer review draws own words as a quoted string."""
    return re.sub(r'["\\]', "", text)


def same_words(sent: str, shown: str) -> bool:
    """Whether the review shows the answer sent. Compared without spaces, since the terminal wraps a long
        answer. A long answer may be cut, so the review must show at least its first REVIEW_PREFIX characters,
    and every character it shows must match."""
    mine, theirs = re.sub(r"\s+", "", plain(sent)), re.sub(r"\s+", "", plain(shown))
    if len(mine) <= REVIEW_PREFIX:
        return mine == theirs
    theirs = re.sub(r"(…|\.\.\.)$", "", theirs)
    return len(theirs) >= REVIEW_PREFIX and mine.startswith(theirs)


class Driver:
    """Presses the keys for one call's answers in one terminal, reading the screen before each step."""

    def __init__(self, address: str):
        self.address = address
        self.expected: list[str] = []

    def read(self, wait: bool = True) -> Dialog:
        if wait:
            time.sleep(PAUSE)
        return read_dialog(herdr.hc("read", self.address, timeout=10))

    def keys(self, *keys: str) -> None:
        if keys:
            herdr.hc("keys", self.address, *keys, timeout=10)

    def type_other(self, text: str) -> None:
        herdr.hc("send", "--force", self.address, text, timeout=15)

    def turn(self, dialog: Dialog, key: str) -> Dialog:
        """The tab one Left or Right away. These keys move the caret on the Other row, so the cursor leaves
        that row first."""
        if dialog.kind == "question" and dialog.rows and dialog.cursor == len(dialog.rows) - 1:
            self.keys("up")
        self.keys(key)
        return self.read()

    def first_tab(self, dialog: Dialog, count: int) -> Dialog:
        """The first question's tab, one Left at a time."""
        for _ in range(count + 1):
            dialog = self.turn(dialog, "left")
        return dialog

    def answer(self, answers: list[dict], one_by_one: bool = False) -> None:
        """Answers the call. `one_by_one` lets one answer go to one question of several, see `one_of`."""
        dialog = self.read(wait=False)
        if dialog.kind == "none":
            raise herdr.HerdrError("no question on the screen of %s" % self.address)
        if one_by_one and dialog.headers and dialog.tabs > 1 and len(answers) == 1:
            self.one_of(dialog, answers[0])
            return
        if dialog.tabs and dialog.tabs != len(answers):
            raise herdr.HerdrError("%s asks %d questions at once; answer them all from the question card"
                                   % (self.address, dialog.tabs))
        if not dialog.tabs and len(answers) != 1:
            raise herdr.HerdrError("%s asks one question; the answer gave %d" % (self.address, len(answers)))
        if dialog.tabs:
            dialog = self.first_tab(dialog, dialog.tabs)
        for n, answer in enumerate(answers):
            if n:
                dialog = self.read()
            self.one(dialog, answer)
        if dialog.tabs:
            self.submit(answers)

    def one_of(self, dialog: Dialog, answer: dict) -> None:
        """Answers one question of a call with several, on whichever tab asks it. The call is submitted when
        no question is left; until then the next one left stays on the screen for the next answer."""
        tabs = dialog.tabs
        at, dialog = self.tab_of(dialog, str(answer.get("question") or ""))
        self.one(dialog, answer)
        dialog = self.read()
        for _ in range(tabs):
            if dialog.kind != "question":
                break
            dialog = self.turn(dialog, "right")
        if dialog.kind != "review":
            raise herdr.HerdrError("%s did not reach the review of the answers; nothing was submitted" % self.address)
        listed = ask_review(dialog)
        if len(listed) != tabs:
            raise herdr.HerdrError("the review in %s lists %d answers; nothing was submitted" % (self.address, len(listed)))
        if not same_words(unquoted(self.expected[0]), unquoted(listed[at])):
            raise herdr.HerdrError("the review in %s does not show %r; nothing was submitted"
                                   % (self.address, self.expected[0]))
        if UNANSWERED in listed:
            for _ in range(tabs - listed.index(UNANSWERED)):
                dialog = self.turn(dialog, "left")
            return
        self.press_submit(dialog)

    def tab_of(self, dialog: Dialog, asked: str) -> tuple[int, Dialog]:
        """Goes to the tab that asks `asked`, and says which it is. The same words win. A question cut short
        counts only when one tab alone can be it."""
        tabs, near = dialog.tabs, []
        dialog = self.first_tab(dialog, tabs)
        for at in range(tabs):
            if at:
                dialog = self.turn(dialog, "right")
            if dialog.kind == "question" and squash(dialog.question) == squash(asked):
                return at, dialog
            if self.shows(dialog, asked):
                near.append(at)
        if len(near) != 1:
            raise herdr.HerdrError("%s: %r %s; nothing was pressed" % (
                self.address, asked[:80], "could be more than one question" if near else "is another question"))
        for _ in range(tabs - 1 - near[0]):
            dialog = self.turn(dialog, "left")
        return near[0], dialog

    def one(self, dialog: Dialog, answer: dict) -> None:
        """Answers the question on the screen, which must be `answer`'s. When it does not look the same, the
        screen is read once more, since the terminal may still have been drawing it."""
        asked = str(answer.get("question") or "")
        if not self.shows(dialog, asked):
            tabs = dialog.tabs
            dialog = self.read()
            # Whether to submit a review was decided from the first read, so a dialog that now has another
            # number of questions would be answered and never submitted.
            if dialog.tabs != tabs:
                raise herdr.HerdrError("%s showed another dialog when read again; nothing more was pressed"
                                       % self.address)
        if not self.shows(dialog, asked):
            raise herdr.HerdrError("%s shows another question than %r; nothing more was pressed"
                                   % (self.address, asked[:80]))
        picks, other = picks_of(answer), other_of(answer)
        for pick in picks:
            resolve(dialog.rows[:-1], pick)
        if not picks and not other:
            raise herdr.HerdrError("give a choice or an answer in your own words")
        self.expected.append(review_words(answer, dialog))
        if dialog.multi:
            self.multi(dialog, picks, other)
        else:
            self.single(dialog, picks, other)

    @staticmethod
    def shows(dialog: Dialog, asked: str) -> bool:
        """Whether the dialog read is a question, and the one asked."""
        return dialog.kind == "question" and same_question(dialog.question, asked)

    def single(self, dialog: Dialog, picks: list[str], other: str | None) -> None:
        if len(picks) + (1 if other else 0) != 1:
            raise herdr.HerdrError("the question takes one answer: a choice or your own words")
        if other:
            self.to_other(dialog)
            self.type_other(other)
            return
        target = resolve(dialog.rows[:-1], picks[0])
        self.keys(*moves(dialog.cursor, target), "enter")

    def multi(self, dialog: Dialog, picks: list[str], other: str | None) -> None:
        wanted = {resolve(dialog.rows[:-1], p) for p in picks}
        at, keys = dialog.cursor, []
        for row in dialog.rows[:-1]:
            if row["checked"] != (row["index"] in wanted):
                keys += moves(at, row["index"]) + ["enter"]
                at = row["index"]
        self.keys(*keys)
        last = len(dialog.rows) - 1
        dialog = self.read() if keys else dialog
        other_row = dialog.rows[last]
        if other:
            self.to_other(dialog)
            self.type_other(other)
            dialog = self.read()
            if not dialog.rows[last]["checked"]:
                self.keys("enter")
                dialog = self.read()
            if not dialog.rows[last]["checked"]:
                raise herdr.HerdrError("the answer in your own words did not stay ticked in %s" % self.address)
        elif other_row["checked"] or not OTHER_EMPTY.match(other_row["label"]):
            # Words left in the Other row from before: emptied, and unticked if they stay ticked.
            self.to_other(dialog)
            dialog = self.read()
            if dialog.rows[last]["checked"]:
                self.keys("enter")
                dialog = self.read()
        if dialog.move_on is None:
            raise herdr.HerdrError("no Next or Submit under the question in %s" % self.address)
        self.keys(*moves(dialog.cursor, len(dialog.rows)), "enter")

    def to_other(self, dialog: Dialog) -> None:
        """The cursor on the Other row, emptied of words typed before."""
        last = len(dialog.rows) - 1
        row = dialog.rows[last]
        self.keys(*moves(dialog.cursor, last), *([] if OTHER_EMPTY.match(row["label"]) else ["ctrl+u"]))

    def submit(self, answers: list[dict]) -> None:
        """Checks the review lists each answer as sent, then presses Submit answers."""
        dialog = self.read()
        if dialog.kind != "review":
            raise herdr.HerdrError("%s did not reach the review of the answers; nothing was submitted" % self.address)
        newer = dialog.headers is not None
        listed = ask_review(dialog) if newer else review_answers(dialog.lines)
        if len(listed) != len(self.expected):
            raise herdr.HerdrError("the review in %s lists %d answers; nothing was submitted" % (self.address, len(listed)))
        for words, shown in zip(self.expected, listed):
            if not (same_words(unquoted(words), unquoted(shown)) if newer else same_words(words, shown)):
                raise herdr.HerdrError("the review in %s does not show %r; nothing was submitted" % (self.address, words))
        self.press_submit(dialog)

    def press_submit(self, dialog: Dialog) -> None:
        """Presses Submit answers on the review."""
        rows = [(i, line) for i, line in enumerate(l for l in dialog.lines if ROW.match(l))]
        at = next((i for i, line in rows if ROW.match(line).group(1)), 0)
        target = next((i for i, line in rows if "submit answers" in line.lower()), -1)
        if target < 0:
            raise herdr.HerdrError("no Submit answers in the review in %s" % self.address)
        self.keys(*moves(at, target), "enter")


def answer(address: str, answers: list[dict], one_by_one: bool = False) -> None:
    """Answers the question dialog in a terminal: each question in the call's order, then the review. With
    `one_by_one`, one answer may go to one question of a call that asks several."""
    Driver(address).answer(answers, one_by_one)


def screen_question(screen: str) -> dict | None:
    """The question a terminal shows now, in the shape of `waiting_questions`, or None when it shows none."""
    dialog = read_dialog(screen)
    if dialog.kind != "question" or dialog.headers is None or not dialog.question:
        return None
    return {"question": dialog.question, "header": "", "multiSelect": dialog.multi,
            "options": [{"label": r["label"], "description": r["description"]} for r in dialog.rows[:-1]]}


def waiting_questions(entries: list[dict]) -> list[dict] | None:
    """The questions of the AskUserQuestion call that has no result yet, from `herdr.thread` with `detail`:
    [{question, header, multiSelect, options: [{label, description}]}], or None."""
    answered = {e.get("toolUseId") for e in entries if e.get("role") == "result"}
    for entry in reversed(entries):
        if entry.get("role") != "tool" or entry.get("tool") != "AskUserQuestion":
            continue
        if entry.get("toolUseId") in answered:
            return None
        try:
            data = json.loads(entry.get("input") or "")
        except ValueError:
            return None
        found = []
        for q in data.get("questions") or [] if isinstance(data, dict) else []:
            if not isinstance(q, dict) or not str(q.get("question") or "").strip():
                continue
            found.append({"question": str(q["question"]), "header": str(q.get("header") or ""),
                          "multiSelect": q.get("multiSelect") is True,
                          "options": [{"label": str(o.get("label") or ""), "description": str(o.get("description") or "")}
                                      for o in q.get("options") or [] if isinstance(o, dict) and o.get("label")]})
        return found or None
    return None


# A permission prompt, as Claude Code 2.1 draws it:
#
#     Do you want to proceed?
#     ❯ 1. Yes
#       2. Yes, and don't ask again for mkdir -p yard commands in
#          /work/yard                              a long label wraps onto the next line
#       3. No
#     Esc to cancel · Tab to amend
#
# Up and Down move the cursor and Enter picks the row. Tab on a row lets it carry your own words: "No"
# becomes "No, and tell Claude what to do differently", and typed text then goes with it when Enter is
# pressed. Older versions list "No, and tell Claude what to do differently (esc)" as a row of its own.
PERMISSION_ASK = re.compile(r"^\s*Do you want ", re.I)
FOOTER = re.compile(r"^\s*Esc to cancel", re.I)
AMEND = re.compile(r"tab to amend", re.I)
TELL = re.compile(r"^no, and tell claude", re.I)


def read_permission(screen: str) -> dict | None:
    """The last permission prompt on the screen: {ask, rows: [{index, label, cursor}], other, amend}, where
    `other` is the row that takes your own words, or -1, and `amend` says Tab gives a row words. None when
    the screen shows no prompt."""
    lines = screen.splitlines()
    start = max((i for i, line in enumerate(lines) if PERMISSION_ASK.match(line)), default=-1)
    if start < 0:
        return None
    rows: list[dict] = []
    amend = False
    for line in lines[start + 1:]:
        found = ROW.match(line)
        if found:
            rows.append({"index": len(rows), "label": found.group(3), "cursor": bool(found.group(1))})
        elif FOOTER.match(line):
            amend = bool(AMEND.search(line))
            break
        elif RULE.match(line):
            break
        elif rows and line.strip():
            rows[-1]["label"] += " " + line.strip()
    told = next((r["index"] for r in rows if TELL.match(r["label"])), -1)
    plain_no = next((r["index"] for r in rows if plain(r["label"]) == "no"), -1) if amend else -1
    return {"ask": lines[start].strip(), "rows": rows, "other": told if told >= 0 else plain_no, "amend": amend}


def answer_permission(address: str, choice: str | None, text: str | None) -> str:
    """Picks a row of the permission prompt by its label, or gives the prompt your own words on the row
    that takes them. Returns the label of the row pressed. Nothing is pressed when the row is not there."""
    prompt = read_permission(herdr.hc("read", address, timeout=10))
    if not prompt or not prompt["rows"]:
        raise herdr.HerdrError("no permission prompt on the screen of %s" % address)
    rows = prompt["rows"]
    at = next((r["index"] for r in rows if r["cursor"]), 0)
    if text:
        other = prompt["other"]
        if other < 0:
            raise herdr.HerdrError("the permission prompt in %s takes no answer in your own words" % address)
        amend = [] if TELL.match(rows[other]["label"]) else ["tab"]
        herdr.hc("keys", address, *moves(at, other), *amend, timeout=10)
        time.sleep(PAUSE)
        again = read_permission(herdr.hc("read", address, timeout=10))
        if not again or other >= len(again["rows"]) or not TELL.match(again["rows"][other]["label"]):
            raise herdr.HerdrError("the permission prompt in %s did not open a row for your own words; "
                                   "nothing was sent" % address)
        herdr.hc("send", "--force", address, text[:TEXT_MAX], timeout=15)
        return again["rows"][other]["label"]
    target = resolve(rows, choice or "")
    herdr.hc("keys", address, *moves(at, target), "enter", timeout=10)
    return rows[target]["label"]
