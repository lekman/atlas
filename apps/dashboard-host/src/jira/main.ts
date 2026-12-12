/**
 * The Jira read the Refresh sync runs, as sync_jira.py ran:
 * `bun main.ts <jira.json> <out.json>`. It writes the issues assigned to you
 * (not done) to out.json and prints one line, {"ok", "issues", "error"}.
 * Credentials come from jira.json and never leave this machine. A failure
 * before the read prints Python's last traceback line to stderr and exits 1,
 * since the sync shows only that line.
 */
import { JiraIssues, JiraSync } from "@atlas/dashboard-host";
import { JiraPages } from "@atlas/dashboard-host-adapters";

const [configurationPath = "", outPath = ""] = Bun.argv.slice(2);

try {
  const file = Bun.file(configurationPath);
  if (!(await file.exists())) {
    const missing = new Error(
      `[Errno 2] No such file or directory: '${configurationPath}'`,
    );
    missing.name = "FileNotFoundError";
    throw missing;
  }
  let configuration: unknown;
  try {
    configuration = JSON.parse(await file.text());
  } catch (error) {
    throw Object.assign(
      new Error(String((error as Error).message), { cause: error }),
      { name: "json.decoder.JSONDecodeError" },
    );
  }
  const out = await JiraSync.read(configuration, JiraPages.fetch, new Date());
  await Bun.write(outPath, JSON.stringify(out));
  console.log(JiraIssues.summary(out));
} catch (error) {
  const failure = error instanceof Error ? error : new Error(String(error));
  process.stderr.write(`${failure.name}: ${failure.message}\n`);
  process.exit(1);
}
