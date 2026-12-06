"""The slash commands a Claude Code session in a Herdr terminal can run, for the console's slash menu.

Claude Code's own commands are a fixed list here. The rest are read on the terminal's own machine, through
`hc exec` as `herdr_thread` reads a transcript: the user's and the project's `.claude/commands` and
`.claude/skills`, and the skills and commands of each enabled plugin, as `plugin:name`. Only each one's name
and the one-line description from its front matter leave the machine; nothing else in the files is read out.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone

import herdr

# Claude Code's own commands, with what each does in a few words. A fixed list: Claude Code has no command
# that prints them.
BUILT_IN = [
    ("/add-dir", "Add a working folder"),
    ("/agents", "Manage subagents"),
    ("/clear", "Clear the conversation and start again"),
    ("/compact", "Summarise the conversation to free context"),
    ("/config", "Open the settings"),
    ("/context", "Show what fills the context window"),
    ("/cost", "Show the session's cost and duration"),
    ("/doctor", "Check the installation"),
    ("/export", "Export the conversation"),
    ("/help", "List the commands"),
    ("/hooks", "Manage hooks"),
    ("/init", "Write a CLAUDE.md for this project"),
    ("/mcp", "Manage MCP servers"),
    ("/memory", "Edit the memory files"),
    ("/model", "Choose the model"),
    ("/permissions", "Manage what tools may do"),
    ("/plugin", "Manage plugins"),
    ("/resume", "Resume an earlier conversation"),
    ("/review", "Review a pull request"),
    ("/rewind", "Go back to an earlier point"),
    ("/status", "Show the version, model and account"),
    ("/usage", "Show the plan's usage limits"),
]

# Prints one line per command or skill: its kind, its file's name, and the `name` and `description` from its
# front matter, tab-separated. Run with /bin/sh on the terminal's machine. awk reads only the front matter and
# prints only those two fields, cut short, so no other text in a file is read out.
COMMANDS_SCRIPT = r"""
pid=$1
dir=""; cwd=""
for f in "$HOME"/.claude*/sessions/"$pid".json; do
  [ -f "$f" ] || continue
  dir=${f%/sessions/*}
  cwd=$(sed -n 's/.*"cwd":"\([^"]*\)".*/\1/p' "$f")
  break
done
[ -n "$dir" ] || dir="$HOME/.claude"
front() {
  awk 'NR==1 { if ($0 != "---") exit; next }
    $0 == "---" { exit }
    /^name:/ { sub(/^name:[ \t]*/, ""); n = $0; next }
    /^description:/ { sub(/^description:[ \t]*/, ""); d = $0; more = (d == "" || d ~ /^[>|]-?$/); next }
    more && /^[ \t]+[^ \t]/ { sub(/^[ \t]+/, ""); d = $0; more = 0 }
    END { gsub(/\t/, " ", n); gsub(/\t/, " ", d); printf "%s\t%s", substr(n, 1, 120), substr(d, 1, 300) }' "$1"
}
emit() { printf '%s\t%s\t' "$1" "$2"; front "$3"; printf '\n'; }
commands() {
  [ -d "$2" ] || return 0
  find "$2" -maxdepth 3 -type f -name '*.md' 2>/dev/null | head -300 | while IFS= read -r f; do
    b=${f##*/}; emit "$1" "$3${b%.md}" "$f"
  done
}
skills() {
  for f in "$2"/*/SKILL.md; do
    [ -f "$f" ] || continue
    d=${f%/SKILL.md}; emit "$1" "$3${d##*/}" "$f"
  done
}
commands user "$dir/commands" ""
skills user "$dir/skills" ""
if [ -n "$cwd" ]; then
  commands project "$cwd/.claude/commands" ""
  skills project "$cwd/.claude/skills" ""
fi
enabled=$(cat "$dir/settings.json" "$cwd/.claude/settings.json" "$cwd/.claude/settings.local.json" 2>/dev/null |
  grep -o '"[^"]*@[^"]*"[ \t]*:[ \t]*true' | sed 's/^"\([^"]*\)".*/\1/')
installed="$dir/plugins/installed_plugins.json"
[ -f "$installed" ] || exit 0
# Reads the JSON a character at a time, so a bracket, brace, comma or escaped quote inside a string stays part
# of it. Prints each plugin's key and install path, tab-separated: the key is the last name with an "@" seen as
# an object key, the path the string value of the next "installPath". A path with an escape other than \" \\
# or \/ is skipped, because the shell could not use it as written.
awk 'function key_or_value(t, v, bad) {
    if (t == "s") {
      if (want && !bad && plugin != "") print plugin "\t" v
      want = 0; prev = "s"; last = v; lastbad = bad; return
    }
    want = 0
    if (t == ":" && prev == "s" && !lastbad) {
      if (last == "installPath") want = 1
      else if (last ~ /^[^\t]+@[^\t]+$/) plugin = last
    }
    prev = t
  }
  {
    n = length($0)
    for (i = 1; i <= n; i++) {
      c = substr($0, i, 1)
      if (instr) {
        if (esc) { esc = 0; if (c == "\"" || c == "\\" || c == "/") s = s c; else bad = 1 }
        else if (c == "\\") esc = 1
        else if (c == "\"") { instr = 0; key_or_value("s", s, bad) }
        else s = s c
      } else if (c == "\"") { instr = 1; s = ""; bad = 0 }
      else if (index("{}[]:,", c)) key_or_value(c)
    }
  }' "$installed" |
  while IFS='	' read -r key path; do
  printf '%s\n' "$enabled" | grep -qxF "$key" || continue
  plugin=${key%@*}
  skills plugin "$path/skills" "$plugin:"
  commands plugin "$path/commands" "$plugin:"
done
"""

NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9:._-]{0,79}")


def clean_description(text: str) -> str:
    """One line of plain text: quotes around it removed, spaces collapsed, at most 200 characters."""
    text = " ".join(text.split())
    if len(text) >= 2 and text[0] == text[-1] and text[0] in "\"'":
        text = text[1:-1]
    return herdr.short(text, 200)


def parse(out: str) -> list[dict]:
    """The commands the script printed, each once, with Claude Code's own; sorted by name."""
    found: dict[str, dict] = {}
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) < 3 or parts[0] not in ("user", "project", "plugin"):
            continue
        kind, name, given = parts[0], parts[1], parts[2].strip()
        description = parts[3] if len(parts) > 3 else ""
        if given and kind == "plugin" and ":" in name:
            name = name.split(":", 1)[0] + ":" + given
        elif given and kind != "plugin":
            name = given
        if not NAME.fullmatch(name):
            continue
        found.setdefault("/" + name, {"name": "/" + name, "description": clean_description(description),
                                      "source": kind})
    for name, description in BUILT_IN:
        found.setdefault(name, {"name": name, "description": description, "source": "built-in"})
    return sorted(found.values(), key=lambda c: c["name"])


def commands(args: dict) -> dict:
    """The slash commands the Claude Code session in one Herdr terminal can run. Changes nothing."""
    address = str(args.get("address") or "").strip()
    if not herdr.ADDRESS.fullmatch(address):
        raise herdr.HerdrError("address must be a Herdr terminal address, such as t3 or server/t8")
    local = herdr.local_machine()
    if local and address.startswith(local + "/"):
        address = address[len(local) + 1:]
    machine, _ = herdr.split_address(address, local)
    pid = herdr.claude_pid(address)
    on = ["--on", machine] if "/" in address else []
    out = herdr.hc_bytes("exec", *on, "--timeout", "20", "/bin/sh", "-c", COMMANDS_SCRIPT, "sh", str(pid),
                         timeout=30)
    return {"address": address if "/" in address else "%s/%s" % (local, address) if local else address,
            "commands": parse(out.decode("utf-8", "replace")),
            "fetchedAt": datetime.now(timezone.utc).isoformat()}
