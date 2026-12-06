"""Files the console attaches to a message, written beside a Herdr terminal's agent on its own machine.

The caller names only the terminal and each file's name and bytes, never a folder. All files of one message go
in one `hc exec` call, as a tar archive on its standard input, and land in a new folder under the machine's
temporary folder: `$TMPDIR/atlas-uploads/<terminal>/up.XXXXXX/`. The folder is made fresh for each upload with
`mktemp -d`, so nothing already there, such as a symbolic link, can redirect a write, and the script refuses
when `atlas-uploads` or the terminal's folder is a link or belongs to someone else.
"""
from __future__ import annotations

import base64
import binascii
import io
import os
import re
import subprocess
import tarfile
from datetime import datetime, timezone

import herdr

FILE_MAX = 10 * 1024 * 1024  # one file, in bytes
TOTAL_MAX = 25 * 1024 * 1024  # all files of one message, in bytes
FILES_MAX = 20
NAME_MAX = 100

UPLOAD_SCRIPT = r"""
term=$1
umask 077
root="${TMPDIR:-/tmp}"
root="${root%/}/atlas-uploads"
for d in "$root" "$root/$term"; do
  [ -L "$d" ] && exit 4
  [ -d "$d" ] || mkdir "$d" || exit 5
  { [ -d "$d" ] && [ ! -L "$d" ] && [ -O "$d" ]; } || exit 4
done
dest=$(mktemp -d "$root/$term/up.XXXXXX") || exit 5
tar -xf - -C "$dest" || { rm -rf "$dest"; exit 6; }
printf '%s\n' "$dest"
"""


def safe_name(name: str) -> str:
    """A file name that stays in the upload folder: no folders, no leading dots, only plain characters and no
    spaces, so an @path mention of it reads as one word."""
    base = str(name).replace("\\", "/").rsplit("/", 1)[-1]
    base = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    base = re.sub(r"_+", "_", base)
    if len(base) > NAME_MAX:
        stem, dot, ext = base.rpartition(".")
        base = (stem[: NAME_MAX - len(ext) - 1] + "." + ext) if dot and len(ext) <= 10 else base[:NAME_MAX]
    return base or "file"


def numbered(name: str, n: int) -> str:
    """`name` with `-n` before its extension, cut so it stays within NAME_MAX: the stem gives way first, then a
    long extension."""
    stem, dot, ext = name.rpartition(".")
    if not dot or not stem:
        stem, ext = name, ""
    suffix = "-%d" % n
    ext = ("." + ext) if ext else ""
    if len(ext) > NAME_MAX // 2:
        ext = ext[: NAME_MAX // 2]
    return stem[: NAME_MAX - len(suffix) - len(ext)] + suffix + ext


def terminal_folder(address: str) -> str:
    """The terminal's own folder name: `server/t8` is `server-t8`."""
    return re.sub(r"[^A-Za-z0-9._-]", "-", address).strip(".-") or "terminal"


def unique_names(names: list[str]) -> list[str]:
    """The names, each unique ignoring case, so no file overwrites another on a volume that ignores case, as
    macOS's usually does. The first of a name keeps it; a later one gets the lowest number that no file of the
    message was given, so a path that ends in a name the sender gave is always that file."""
    given = {name.lower() for name in names}
    taken: set[str] = set()
    out = []
    for name in names:
        unique, n = name, 2
        while unique.lower() in taken or (unique != name and unique.lower() in given):
            unique = numbered(name, n)
            n += 1
        taken.add(unique.lower())
        out.append(unique)
    return out


def decode(files) -> list[tuple[str, bytes]]:
    """Each file's safe name and bytes, checked against the caps, with names made unique (see `unique_names`).
    A file's base64 is measured before it is decoded, so an oversized one is never decoded."""
    if not isinstance(files, list) or not files:
        raise herdr.HerdrError("files must list at least one file")
    if len(files) > FILES_MAX:
        raise herdr.HerdrError("at most %d files go with one message" % FILES_MAX)
    out: list[tuple[str, bytes]] = []
    total = 0
    for item in files:
        if not isinstance(item, dict) or not isinstance(item.get("data"), str):
            raise herdr.HerdrError("each file needs a name and its data in base64")
        if len(item["data"]) > -(-FILE_MAX // 3) * 4:
            raise herdr.HerdrError("%s is over the %d MB limit for one file"
                                   % (safe_name(item.get("name") or ""), FILE_MAX // 2**20))
        try:
            data = base64.b64decode(item["data"], validate=True)
        except (binascii.Error, ValueError):
            raise herdr.HerdrError("%s isn't valid base64" % safe_name(item.get("name") or "")) from None
        name = safe_name(item.get("name") or "")
        if len(data) > FILE_MAX:
            raise herdr.HerdrError("%s is over the %d MB limit for one file" % (name, FILE_MAX // 2**20))
        total += len(data)
        if total > TOTAL_MAX:
            raise herdr.HerdrError("the files are over the %d MB limit for one message" % (TOTAL_MAX // 2**20))
        out.append((name, data))
    return list(zip(unique_names([name for name, _ in out]), [data for _, data in out]))


def archive(files: list[tuple[str, bytes]]) -> bytes:
    """A tar archive of plain files at its top level, readable only by their owner."""
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        for name, data in files:
            info = tarfile.TarInfo(name)
            info.size, info.mode, info.type = len(data), 0o600, tarfile.REGTYPE
            tar.addfile(info, io.BytesIO(data))
    return buffer.getvalue()


def hc_with_input(args: list[str], data: bytes, timeout: int) -> subprocess.CompletedProcess:
    """Runs `hc` with `data` on its standard input."""
    if not os.path.exists(herdr.HC):
        raise herdr.HerdrError("Herdr isn't installed on this computer (no hc at %s)" % herdr.HC)
    try:
        return subprocess.run([herdr.HC, *args], input=data, capture_output=True, timeout=timeout, env=herdr.HC_ENV)
    except subprocess.TimeoutExpired:
        raise herdr.HerdrTimeout("hc exec took longer than %d seconds" % timeout) from None


def upload(args: dict) -> dict:
    """Writes the files beside the terminal's agent and returns where each landed. Changes only that folder."""
    address = str(args.get("address") or "").strip()
    if not herdr.ADDRESS.fullmatch(address):
        raise herdr.HerdrError("address must be a Herdr terminal address, such as t3 or server/t8")
    files = decode(args.get("files"))
    local = herdr.local_machine()
    if local and address.startswith(local + "/"):
        address = address[len(local) + 1:]
    machine, _ = herdr.split_address(address, local)
    full = address if "/" in address else "%s/%s" % (local, address) if local else address
    term = terminal_folder(full)
    on = ["--on", machine] if "/" in address else []
    run = hc_with_input(["exec", "-i", *on, "--timeout", "60", "/bin/sh", "-c", UPLOAD_SCRIPT, "sh", term],
                        archive(files), timeout=90)
    folder = run.stdout.decode("utf-8", "replace").strip().splitlines()[-1:] if run.returncode == 0 else []
    if not folder or not re.fullmatch(r"/.+/atlas-uploads/%s/up\.[A-Za-z0-9]+" % re.escape(term), folder[0]):
        raise herdr.HerdrError("the files could not be written beside %s" % full)
    return {"address": full, "folder": folder[0], "paths": ["%s/%s" % (folder[0], name) for name, _ in files],
            "fetchedAt": datetime.now(timezone.utc).isoformat()}
