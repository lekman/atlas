/**
 * Prints one line per command or skill: its kind, its file's name, and the
 * `name` and `description` from its front matter, tab-separated. Run with
 * /bin/sh on the terminal's machine. awk reads only the front matter and
 * prints only those two fields, cut short, so no other text in a file is read
 * out. Kept byte for byte as the Python host had it, since it runs on other
 * machines through `hc exec`: `${"$"}{` writes a shell `${`, `${"\t"}` a tab.
 */
export const COMMANDS_SCRIPT: string = String.raw`
pid=$1
dir=""; cwd=""
for f in "$HOME"/.claude*/sessions/"$pid".json; do
  [ -f "$f" ] || continue
  dir=${"$"}{f%/sessions/*}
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
    b=${"$"}{f##*/}; emit "$1" "$3${"$"}{b%.md}" "$f"
  done
}
skills() {
  for f in "$2"/*/SKILL.md; do
    [ -f "$f" ] || continue
    d=${"$"}{f%/SKILL.md}; emit "$1" "$3${"$"}{d##*/}" "$f"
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
  while IFS='${"\t"}' read -r key path; do
  printf '%s\n' "$enabled" | grep -qxF "$key" || continue
  plugin=${"$"}{key%@*}
  skills plugin "$path/skills" "$plugin:"
  commands plugin "$path/commands" "$plugin:"
done
`;
