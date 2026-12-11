import { beforeEach, describe, expect, test } from "bun:test";
import type { Clock, Hc, HcRun } from "../../core/types";
import { HerdrError } from "../errors";
import { HerdrTerminals } from "../terminals";
import { HerdrUpload } from "./herdr-upload";
import { UPLOAD_SCRIPT } from "./upload-script";

const encoded = (text: string) => Buffer.from(text).toString("base64");
const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04.5Z"),
  sleep: async () => {
    // No wait in a spec.
  },
  monotonic: () => 0,
};

// herdr_upload runs one `hc exec` on the terminal's machine, and returns where each file landed.
describe("Upload", () => {
  let ran: { args: string[]; data: Uint8Array; timeout: number }[] = [];
  let answer: HcRun;

  const upload = () => {
    const hc: Hc = {
      text: async () => "{}",
      bytes: async () => new Uint8Array(),
      withInput: async (args, data, timeout) => {
        ran.push({ args: [...args], data, timeout });
        return answer;
      },
      installed: () => true,
      follow: async () => {
        // Nothing to follow.
      },
    };
    const terminals = new HerdrTerminals(hc);
    terminals.rememberLocal("macbook");
    return new HerdrUpload(terminals, clock);
  };

  beforeEach(() => {
    ran = [];
    answer = {
      exitCode: 0,
      stdout: new TextEncoder().encode(
        "/tmp/x/atlas-uploads/server-t8/up.Ab12Cd\n",
      ),
    };
  });

  test("returns each path", async () => {
    const got = await upload().send({
      address: "server/t8",
      files: [{ name: "../a.txt", data: encoded("1") }],
    });
    expect(got.paths).toEqual([
      "/tmp/x/atlas-uploads/server-t8/up.Ab12Cd/a.txt",
    ]);
    expect(ran[0]?.args.slice(0, 4)).toEqual(["exec", "-i", "--on", "server"]);
    // Not in the Python test: the rest of the call and the answer.
    expect(ran[0]?.args.slice(4)).toEqual([
      "--timeout",
      "60",
      "/bin/sh",
      "-c",
      UPLOAD_SCRIPT,
      "sh",
      "server-t8",
    ]);
    expect(ran[0]?.timeout).toBe(90);
    expect(got).toEqual({
      address: "server/t8",
      folder: "/tmp/x/atlas-uploads/server-t8/up.Ab12Cd",
      paths: ["/tmp/x/atlas-uploads/server-t8/up.Ab12Cd/a.txt"],
      fetchedAt: "2026-12-11T21:03:04.500000+00:00",
    });
  });

  test("an answer from elsewhere is an error", async () => {
    answer = { exitCode: 0, stdout: new TextEncoder().encode("/etc\n") };
    await expect(
      upload().send({
        address: "server/t8",
        files: [{ name: "a.txt", data: encoded("1") }],
      }),
    ).rejects.toThrow(HerdrError);
  });

  // The rest are not in the Python tests.
  test("a terminal on this computer runs here, in a folder named with this computer", async () => {
    answer = {
      exitCode: 0,
      stdout: new TextEncoder().encode(
        "noise\n/var/t/atlas-uploads/macbook-t3/up.Q1\n",
      ),
    };
    const got = await upload().send({
      address: "macbook/t3",
      files: [{ name: "a", data: "" }],
    });
    expect(ran[0]?.args.slice(0, 3)).toEqual(["exec", "-i", "--timeout"]);
    expect(ran[0]?.args.at(-1)).toBe("macbook-t3");
    expect(got.folder).toBe("/var/t/atlas-uploads/macbook-t3/up.Q1");
  });

  test("a failed run, or a folder for another terminal, is an error naming the terminal", async () => {
    const failures: HcRun[] = [
      {
        exitCode: 4,
        stdout: new TextEncoder().encode(
          "/tmp/x/atlas-uploads/server-t8/up.Ab12Cd\n",
        ),
      },
      {
        exitCode: 0,
        stdout: new TextEncoder().encode(
          "/tmp/x/atlas-uploads/server-t9/up.Ab12Cd\n",
        ),
      },
      {
        exitCode: 0,
        stdout: new TextEncoder().encode(
          "/tmp/x/atlas-uploads/serverxt8/up.Ab\n",
        ),
      },
      { exitCode: 0, stdout: new Uint8Array() },
    ];
    for (const failure of failures) {
      answer = failure;
      await expect(
        upload().send({
          address: "server/t8",
          files: [{ name: "a.txt", data: encoded("1") }],
        }),
      ).rejects.toThrow(
        new HerdrError("the files could not be written beside server/t8"),
      );
    }
  });

  test("checks the address and the files before it runs anything", async () => {
    await expect(upload().send({ address: "a b", files: [] })).rejects.toThrow(
      new HerdrError(
        "address must be a Herdr terminal address, such as t3 or server/t8",
      ),
    );
    await expect(upload().send({ address: "t3", files: [] })).rejects.toThrow(
      new HerdrError("files must list at least one file"),
    );
    expect(ran).toEqual([]);
  });
});
