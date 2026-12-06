"""The tool inputs the console's chat draws from their content: Edit and MultiEdit as a diff, Write as the file
it writes, and TodoWrite as a checklist. Each needs its input as JSON that still parses, so these inputs are
sent whole up to WHOLE_INPUT_MAX characters. A longer one keeps the start of each long text, cut at a line
break, and `fit` names each text it cut, so the chat draws the part it has and says the rest was left out."""

from __future__ import annotations

import copy
import json

DRAWN_TOOLS = frozenset({"Edit", "MultiEdit", "Write", "TodoWrite"})
WHOLE_INPUT_MAX = 64 * 1024  # characters of one such input, as indented JSON
# Characters of such inputs one read sends in all, the newest first. A read covers at most 512 KB of the
# transcript, so this keeps a page of large edits about as large as a page of long messages.
WHOLE_INPUT_PAGE = 256 * 1024


def as_json(data) -> str:
    """An input as the chat receives it: indented JSON."""
    return json.dumps(data, indent=2, ensure_ascii=False)


def encoded(text: str) -> int:
    """How many characters a text takes inside the JSON, with its escapes and without its quotes."""
    return len(json.dumps(text, ensure_ascii=False)) - 2


def texts(name: str, data: dict) -> list[tuple[str, dict, str]]:
    """The long texts of an input, which may be cut: a JSON Pointer to each, the object that holds it, and
    its key."""
    if name == "Write":
        return [("/content", data, "content")] if isinstance(data.get("content"), str) else []
    if name == "Edit":
        holders = [("", data)]
    elif name == "MultiEdit" and isinstance(data.get("edits"), list):
        holders = [("/edits/%d" % n, e) for n, e in enumerate(data["edits"]) if isinstance(e, dict)]
    else:
        return []
    return [("%s/%s" % (at, key), holder, key) for at, holder in holders
            for key in ("old_string", "new_string") if isinstance(holder.get(key), str)]


def shares(sizes: list[int], room: int) -> list[int]:
    """The room each text gets: an equal share, where a text shorter than its share leaves the rest to the
    longer ones."""
    out = [0] * len(sizes)
    left, count = room, len(sizes)
    for i in sorted(range(len(sizes)), key=lambda i: sizes[i]):
        out[i] = min(sizes[i], left // count)
        left -= out[i]
        count -= 1
    return out


def cut_at_line(text: str, room: int) -> str:
    """The longest start of a text that ends with a line break and takes at most `room` characters as JSON.
    When even its first line takes more, that line is cut where the room ends."""
    kept = end = 0
    while end < len(text):
        stop = text.find("\n", end)
        stop = len(text) if stop < 0 else stop + 1
        size = encoded(text[end:stop])
        if kept + size > room:
            break
        kept, end = kept + size, stop
    if end:
        return text[:end]
    low, high = 0, min(len(text), max(0, room))  # `low` characters fit; more than `high` do not
    while low < high:
        middle = (low + high + 1) // 2
        if encoded(text[:middle]) <= room:
            low = middle
        else:
            high = middle - 1
    return text[:low]


def fit_todos(data: dict, limit: int) -> tuple[str, list[str]] | None:
    """A TodoWrite input with as many of its items, from the first, as fit in `limit` characters. None when
    not even the first fits, since an empty list would read as one the agent cleared."""
    todos = data.get("todos")
    if not isinstance(todos, list):
        return None
    low, high = 0, len(todos)  # `low` items fit; more than `high` do not
    while low < high:
        middle = (low + high + 1) // 2
        if len(as_json({**data, "todos": todos[:middle]})) <= limit:
            low = middle
        else:
            high = middle - 1
    return (as_json({**data, "todos": todos[:low]}), ["/todos"]) if low else None


def fit(name: str, data: dict, limit: int) -> tuple[str, list[str]] | None:
    """The input of an Edit, MultiEdit, Write or TodoWrite call as indented JSON of at most `limit` characters,
    and a JSON Pointer to each text it cut short. The texts share the room the rest of the input leaves, and
    each keeps its start, cut at a line break. A TodoWrite list keeps its first items. None when the input
    cannot fit this way, such as an input with no long text."""
    whole = as_json(data)
    if len(whole) <= limit:
        return whole, []
    if name == "TodoWrite":
        return fit_todos(data, limit)
    data = copy.deepcopy(data)
    found = texts(name, data)
    originals = [holder[key] for _, holder, key in found]
    for _, holder, key in found:
        holder[key] = ""
    room = limit - len(as_json(data))
    if not found or room < 0:
        return None
    sizes = [encoded(text) for text in originals]
    cut = []
    for (pointer, holder, key), text, size, share in zip(found, originals, sizes, shares(sizes, room)):
        holder[key] = text if size <= share else cut_at_line(text, share)
        if size > share:
            cut.append(pointer)
    return as_json(data), cut
