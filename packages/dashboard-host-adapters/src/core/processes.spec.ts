import { describe, expect, test } from "bun:test";
import { Processes } from "./processes";

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe("Processes", () => {
  test("collects output, the exit code and standard input", async () => {
    const done = await Processes.run(
      ["/bin/sh", "-c", "cat; echo err >&2; exit 3"],
      { timeoutSeconds: 5, input: new TextEncoder().encode("depot") },
    );
    expect(text(done.stdout)).toBe("depot");
    expect(text(done.stderr)).toBe("err\n");
    expect(done.exitCode).toBe(3);
    expect(done.timedOut).toBe(false);
  });

  test("gives Uint8Arrays when many commands run at once", async () => {
    const runs = await Promise.all(
      Array.from({ length: 20 }, (_, n) =>
        Processes.run(["/bin/sh", "-c", `printf ${n}; printf x >&2`], {
          timeoutSeconds: 5,
        }),
      ),
    );
    for (const done of runs) {
      expect(done.stdout).toBeInstanceOf(Uint8Array);
      expect(done.stderr).toBeInstanceOf(Uint8Array);
    }
    expect(new TextDecoder().decode(runs[7]?.stdout)).toBe("7");
  });

  test("stops a command that runs past its time", async () => {
    const done = await Processes.run(["/bin/sleep", "5"], {
      timeoutSeconds: 0.1,
    });
    expect(done.timedOut).toBe(true);
  });

  test("runs in the folder and environment given", async () => {
    const done = await Processes.run(["/bin/sh", "-c", 'pwd; echo "$YARD"'], {
      timeoutSeconds: 5,
      folder: "/tmp",
      environment: { YARD: "north", PATH: "/usr/bin:/bin" },
    });
    expect(text(done.stdout)).toMatch(/tmp\nnorth\n$/);
  });

  test("leaves out variables by prefix", () => {
    expect(Processes.without({ HC_FROM: "t3", HOME: "/h" }, "HC_")).toEqual({
      HOME: "/h",
    });
  });
});
