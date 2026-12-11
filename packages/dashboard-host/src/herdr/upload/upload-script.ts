/**
 * Makes a new folder `$TMPDIR/atlas-uploads/<terminal>/up.XXXXXX` and
 * unpacks the tar archive on its standard input there, then prints the
 * folder. Refuses (exit 4) when `atlas-uploads` or the terminal's folder is
 * a link or belongs to someone else; exits 5 when a folder cannot be made
 * and 6, removing the new folder, when the archive does not unpack. Kept
 * byte for byte as the Python host had it: `${"$"}{` writes a shell `${`.
 */
export const UPLOAD_SCRIPT: string = String.raw`
term=$1
umask 077
root="${"$"}{TMPDIR:-/tmp}"
root="${"$"}{root%/}/atlas-uploads"
for d in "$root" "$root/$term"; do
  [ -L "$d" ] && exit 4
  [ -d "$d" ] || mkdir "$d" || exit 5
  { [ -d "$d" ] && [ ! -L "$d" ] && [ -O "$d" ]; } || exit 4
done
dest=$(mktemp -d "$root/$term/up.XXXXXX") || exit 5
tar -xf - -C "$dest" || { rm -rf "$dest"; exit 6; }
printf '%s\n' "$dest"
`;
