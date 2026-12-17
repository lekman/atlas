import { expect, test } from "bun:test";

import { SettingsReader } from "./settings";

const offsite = {
  ATLAS_BACKUP_OFFSITE_DIR: "/cloud",
  ATLAS_BACKUP_RECIPIENT: "age1abc",
  ATLAS_BACKUP_IDENTITY_COMMAND: "security find-generic-password -s key -w",
};

test("with nothing set, only the Atlas database is copied, on this machine", () => {
  expect(SettingsReader.read({}, "/home")).toEqual({
    atlasDatabase: "/home/Library/Application Support/Atlas/atlas.db",
    folder: "/home/Backups/atlas",
    docker: "docker",
    age: "age",
  });
});

test("reads the task database and the off-site copy", () => {
  const settings = SettingsReader.read(
    { ...offsite, ATLAS_BACKUP_TASKS_CONTAINER: "tasks-db" },
    "/home",
  );
  expect(settings.tasks).toEqual({
    container: "tasks-db",
    database: "dashboard",
    user: "dashboard",
  });
  expect(settings.offsite?.identityCommand).toHaveLength(5);
});

test("half of the off-site settings, or a private key as recipient, is refused", () => {
  expect(() =>
    SettingsReader.read({ ATLAS_BACKUP_OFFSITE_DIR: "/cloud" }, "/home"),
  ).toThrow("needs ATLAS_BACKUP_OFFSITE_DIR");
  expect(() =>
    SettingsReader.read(
      { ...offsite, ATLAS_BACKUP_RECIPIENT: "not-a-public-key" },
      "/home",
    ),
  ).toThrow("must be an age public key");
});
