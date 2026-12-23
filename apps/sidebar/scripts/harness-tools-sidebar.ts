/**
 * The stand-in answers for the sidebar's own reads in the harness: host
 * figures, questions, the worklist and its details, pull requests, and the
 * connectors (Monday, GitHub, Jira, the calendars). The text is entries of
 * the `tools` object in `shim` (`harness-runtime.ts`), run in the page.
 */

/** The sidebar's tools, as entries of the stand-in's `tools` object. */
export const sidebarTools = `
    "host:dashboard/host_stats": () => ({ structuredContent: { hosts: [{
      clientId: "home", host: "harness-host", lastSeen: new Date().toISOString(),
      latest: { cpuPct: 12, memFreePct: 70, diskFreeGb: 80, runnersBusy: 2, runnersMax: 4 },
      // A day of hourly samples, so the charts draw and can be read.
      samples: Array.from({ length: 24 }, (_, i) => ({
        at: new Date(Date.now() - (23 - i) * 3600000).toISOString(),
        cpuPct: 10 + ((i * 37) % 60), memFreePct: 60 + ((i * 13) % 20), diskFreeGb: 80 - i * 0.2 })),
      breaches: [{ metric: "cpuPct", level: "warn" }] }] } }),
    "host:dashboard/waiting_on_you": () => ({ structuredContent: { items: [
      { kind: "task", ref: "db:harness-blocked", title: "Sign the harness cut-over", ask: "Sign the harness cut-over", customer: "kestrel" },
      { kind: "question", id: "q1", ask: "Which day suits the review?", options: [
        { label: "Thursday", description: "The team is free all afternoon.", recommended: true },
        { label: "Friday" }] },
      { kind: "question", id: "q2", ask: "Keep the Friday retro?" },
      { kind: "question", id: "q3", ask: "Move the standup to 09:30?" },
      { kind: "atlas", id: "q-parts", ask: "How should the harness map behave?", worker: "atlas", customer: "kestrel",
        since: new Date(Date.now() - 300000).toISOString(),
        parts: [
          { question: "Where should the map sit?", header: "Layout", options: [
            { label: "Fill the screen", description: "Most room for the map.", recommended: true }, { label: "Beside a list" }] },
          { question: "What should a tap do?", header: "Taps", options: [{ label: "Open the page" }, { label: "Show a card" }] }] }] } }),
    "host:dashboard/commander_answer": (args) => ({ structuredContent: { request: {
      id: args.id, state: "received", action: "answer", summary: "Harness Commander has the answer", updatedAt: new Date().toISOString() } } }),
    "monday.com/get_board_items_page": () => ({ payload: { items: [{
      name: "Harness board item", url: "https://example.monday.com/1", updated_at: new Date().toISOString(),
      column_values: { status: "Stuck", priority: "High", number: "9" } },
      { name: "Harness board item with a task", url: "https://example.monday.com/2", updated_at: new Date().toISOString(),
        column_values: { status: "Working on it", priority: "Medium", number: "10" } }] } }),
    "GitHub/list_issues": () => ({ payload: { totalCount: 1, issues: [
      { number: 5, title: "Harness issue", labels: ["bug"], assignees: ["harness"], updated_at: new Date().toISOString() }] } }),
    "GitHub/get_me": () => ({ payload: { login: "harness" } }),
    "host:dashboard/sync_now": () => ({ structuredContent: {
      events: { ok: true, doc: { syncedAt: new Date().toISOString(), items: [] } },
      jira: { ok: true, doc: { ok: true, syncedAt: new Date().toISOString(), items: [
        { key: "HAR-1", summary: "Harness Jira issue", url: "https://example.atlassian.net/browse/HAR-1",
          status: "In Progress", category: "indeterminate", type: "Story" }] } } } }),
    "Google Calendar/list_events": () => ({ payload: { events: [{ summary: "Harness Google meeting",
      start: { dateTime: new Date(Date.now() + 30 * 60000).toISOString() },
      end: { dateTime: new Date(Date.now() + 60 * 60000).toISOString() } },
      // Long locations: a meeting address, and a place longer than a phone is wide.
      { summary: "Harness long-link meeting",
        location: "https://teams.microsoft.com/l/meetup-join/19%3ameeting_YWE3Mjk2OGUtY2Q2My00Mjc4LWIzODktZmVmMGQ1MWMxNjk3%40thread.v2/0",
        start: { dateTime: new Date(Date.now() + 90 * 60000).toISOString() },
        end: { dateTime: new Date(Date.now() + 120 * 60000).toISOString() } },
      { summary: "Harness long-place meeting",
        location: "Conference room Aurora, fourth floor, north wing, behind the reception desk",
        // Today at 14:00 local, whatever the time the harness runs, so the day the calendar opens on holds it.
        start: { dateTime: new Date(new Date().setHours(14, 0, 0, 0)).toISOString() },
        end: { dateTime: new Date(new Date().setHours(14, 30, 0, 0)).toISOString() } }] } }),
    "Microsoft 365/outlook_calendar_search": () => ({ content: [{ type: "text", text: JSON.stringify({
      id: "o1", subject: "Harness Outlook meeting",
      start: { dateTime: new Date(Date.now() + 90 * 60000).toISOString().replace("Z", ""), timeZone: "UTC" },
      end: { dateTime: new Date(Date.now() + 120 * 60000).toISOString().replace("Z", ""), timeZone: "UTC" } }) }] }),
    "host:dashboard/worklist": () => {
      const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      const hm = (d) => d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
      // A meeting a minute from now, on its own day, so the run never straddles midnight.
      const now = new Date(), from = new Date(now.getTime() + 60000), to = new Date(now.getTime() + 120000);
      return { structuredContent: { syncedAt: now.toISOString(), items: [
        { ref: "db:1", title: "Harness task for today", customer: "kestrel", band: "today", day: ymd(now), priority: "high",
          details: "Harness/Plan.md", detailsAt: "2026-03-01T00:00:00Z", key: "HAR-1" },
        { ref: "db:2", title: "Harness second task", customer: "kestrel", band: "today", day: ymd(now),
          // The console's harness sets window.__claimed; the sidebar hides a claimed task's actions.
          ...(window.__claimed ? { claimedBy: "ops desk" } : {}) },
        { ref: "db:3", title: "Harness tracked task", customer: "kestrel", band: "tomorrow", key: "KF-10",
          quadrant: "Q2-schedule", value: "medium", effort: "S", due: "2026-11-20",
          day: ymd(new Date(now.getTime() + 86400000)) },
        { title: "Harness worklist meeting", customer: "kestrel", band: "today", day: ymd(from),
          meeting: { start: hm(from), end: ymd(to) === ymd(from) ? hm(to) : hm(from) } }] } };
    },
    "host:dashboard/details_read": () => ({ structuredContent: { path: "Harness/Plan.md", modifiedAt: "2026-03-01T00:00:00Z",
      md: "---\\nstatus: planned\\n---\\n# Plan\\n\\n## Harness heading\\n\\n<script>window.__pwned = 1<\\/script> [x](javascript:window.__pwned=1)\\n" } }),
    // window.__slowPrs holds the pull request search back, to show the loading state.
    "host:dashboard/task_prs": () => window.__slowPrs ? new Promise(() => {}) : ({ structuredContent: { linked: false, fetchedAt: new Date().toISOString(), prs: [
      { repo: "acme/app", number: 7, title: "Harness pull request", url: "https://github.com/acme/app/pull/7",
        state: "open", checks: "success" }] } }),
    "host:dashboard/commander_send": (args) => ({ structuredContent: { request: {
      id: args.id, state: "received", action: args.action, summary: "Harness Commander heard it", updatedAt: new Date().toISOString() } } }),
    "host:dashboard/task_done": () => {
      const list = tools["host:dashboard/worklist"]().structuredContent;
      return { structuredContent: { tasks: { ...list, items: list.items.map((t) => t.ref === "db:1" ? { ...t, done: true } : t) } } };
    },`;
