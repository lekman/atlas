"""Matching the question on a terminal's screen to the question an answer names.

Claude Code draws a long question differently from the text the AskUserQuestion call holds. On a live
Claude Code 2.1 terminal, 188 columns wide, a question of two sentences was drawn as below: wrapped onto
two lines, each with a bar in front, and with a blank line under the header.

     ☐ Header
    (blank line)
    │ First part of the question, cut where the terminal wraps it
    │ and the rest of it on the next line.

So the screen's lines lose their bars and markers before they are joined, and both sides are compared
without spaces, case, Markdown marks, quote characters or border characters. A long question may also be
cut on the screen, so a long enough shared start counts as the same question.
"""
from __future__ import annotations

import re
import unicodedata

# Bars and markers Claude Code draws in front of, or after, a line of the dialog.
MARKERS = "│┃║▏▎▍▌▐❯●⏺⎿"
LEAD = re.compile("^[\\s%s]+" % MARKERS)
TRAIL = re.compile("[\\s%s]+$" % MARKERS)
# Box-drawing and block characters (U+2500 to U+259F) are drawing, never words.
DRAWING = re.compile("[─-▟]")
QUOTES = re.compile("[\"'`‘’‚‛“”„‟′″«»‹›]")
DASHES = re.compile("[‐-―−]")
MARKS = re.compile(r"[*_~]")
SPACES = re.compile(r"\s+")
CUT = re.compile(r"(?:…|\.\.\.)$")
SHORT = 16  # characters, spaces left out, that a question cut on the screen must still show
LONG = 60  # characters, spaces left out, of a shared start that makes two long questions the same


def screen_text(lines: list[str]) -> str:
    """The words of some screen lines as one line: each line without the bars and markers drawn around it,
    then joined with single spaces."""
    words = (TRAIL.sub("", LEAD.sub("", line)) for line in lines)
    return " ".join(word for word in words if word)


def squash(text: str) -> str:
    """Text as both sides can compare it: Unicode in one form, no case, no quote characters of any kind,
    one kind of dash, no Markdown marks, no drawing characters and no spaces, since the terminal wraps a
    long line wherever the width ends."""
    text = unicodedata.normalize("NFKC", str(text or "")).casefold()
    text = DASHES.sub("-", QUOTES.sub("", MARKS.sub("", DRAWING.sub("", text))))
    return SPACES.sub("", text)


def shared_start(first: str, second: str) -> int:
    """How many characters two texts share from their start."""
    n = 0
    for a, b in zip(first, second):
        if a != b:
            break
        n += 1
    return n


def same_question(screen: str, asked: str) -> bool:
    """Whether the question on the screen is the one asked. Either side may be cut, so a start of the other
    counts when it holds at least SHORT characters, and two long questions count as the same when they
    share their first LONG characters. Anything else is another question."""
    mine, drawn = squash(asked), squash(screen)
    if mine and mine == drawn:
        return True
    theirs = CUT.sub("", drawn)
    if not mine or not theirs:
        return False
    if mine == theirs:
        return True
    shorter = min(len(mine), len(theirs))
    if shorter >= SHORT and (mine.startswith(theirs) or theirs.startswith(mine)):
        return True
    return shared_start(mine, theirs) >= LONG
