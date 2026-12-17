# Backup

Copies the Atlas database and the task database, sends one encrypted copy a
day off the machine, and proves each week that a copy restores. It runs on
the machine that holds the databases, once for each start:

```bash
bun apps/backup/src/main.ts                  # one run
bun apps/backup/src/main.ts --test-restore   # and the weekly restore test now
```

Each run prints its status as one line and exits with 1 when a step failed.
What each layer keeps is in
[Architecture](../../docs/architecture.md#backups).

## Settings

| Variable                        | What it sets                                                | Default                                        |
| ------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| `ATLAS_DATABASE`                | The Atlas database                                          | `~/Library/Application Support/Atlas/atlas.db` |
| `ATLAS_BACKUP_DIR`              | The folder for the local copies and `status.json`           | `~/Backups/atlas`                              |
| `ATLAS_BACKUP_TASKS_CONTAINER`  | The container the task database runs in                     | Off                                            |
| `ATLAS_BACKUP_TASKS_DATABASE`   | Its database                                                | `dashboard`                                    |
| `ATLAS_BACKUP_TASKS_USER`       | Its user                                                    | `dashboard`                                    |
| `ATLAS_BACKUP_OFFSITE_DIR`      | The synced folder for the encrypted copies                  | Off                                            |
| `ATLAS_BACKUP_RECIPIENT`        | The `age` public key they are encrypted to                  | Needed with the folder                         |
| `ATLAS_BACKUP_IDENTITY_COMMAND` | A command that prints the private key, for the restore test | Needed with the folder                         |
| `ATLAS_BACKUP_DOCKER`           | The Docker command                                          | `docker`                                       |
| `ATLAS_BACKUP_AGE`              | The `age` command                                           | `age`                                          |

A file in a synced folder has not left the machine yet. The job asks iCloud
whether each file is uploaded, and only then counts the day's copy as sent.
For a folder that iCloud does not sync it cannot ask, and takes the file's
place in the folder as sent.

The private key is in the macOS Keychain. Keep a second copy of it away from
the machine, for example in a password manager. Without the key nobody can
open the encrypted copies.

## Starting It Every Hour

A `launchd` agent starts it. `PATH` must reach `docker` and `age`, because
`launchd` gives a job a short one.

```xml
<key>Label</key><string>com.example.atlas.backup</string>
<key>ProgramArguments</key>
<array>
  <string>/path/to/bun</string>
  <string>/path/to/atlas/apps/backup/src/main.ts</string>
</array>
<key>StartCalendarInterval</key><dict><key>Minute</key><integer>17</integer></dict>
```

## Restoring by Hand

On a new machine, open the newest day's files with the private key in a file
that only you can read. Delete that file afterwards.

```bash
age --decrypt --identity key.txt --output atlas.db atlas.db.age
age --decrypt --identity key.txt --output tasks.dump tasks.dump.age
```

For Atlas, stop the server, delete `atlas.db-wal` and `atlas.db-shm` beside
the old database, put `atlas.db` in its place and start the server. An old
`-wal` file beside a restored database can damage it.

For the task database, start an empty Postgres of the same version, then:

```bash
docker exec -i <container> pg_restore -U dashboard -d dashboard \
  --no-owner --exit-on-error < tasks.dump
```
