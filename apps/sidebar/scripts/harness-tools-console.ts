/**
 * The stand-in answers for the console's reads in the harness: Atlas's
 * agents, the Herdr terminals and the chat behind one, the Map, an agent's
 * feed, the task log, and Commander's triage. The text is entries of the
 * `tools` object in `shim` (`harness-runtime.ts`), run in the page.
 */

/** The console's tools, as entries of the stand-in's `tools` object. */
export const consoleTools = `
    "host:dashboard/agents": () => ({ structuredContent: { fetchedAt: new Date().toISOString(), agents: [
      { id: "ops-desk", name: "Ops Desk", clientId: "kestrel-co", customer: "kestrel", host: "Mac mini", status: "running",
        note: "Moving the depot alerts to the new queue", refs: ["db:1"],
        activity: "shell", contextTokens: 93000, activityAt: new Date(Date.now() - 20000).toISOString(),
        activityCounts: { reading: 6, editing: 3, shell: 4, git: 1 },
        session: { state: "busy", since: new Date(Date.now() - 600000).toISOString(),
          activity: { startedAt: new Date(Date.now() - 7200000).toISOString(), toolCalls: 132, lastCallAt: new Date(Date.now() - 60000).toISOString() } } },
      { id: "field", name: "Field Laptop", clientId: "kestrel-co", customer: "kestrel", host: "MacBook", status: "idle", note: "Idle" },
      { id: "gone", name: "Gone Agent", clientId: "kestrel-co", customer: "kestrel", host: "Mac mini", status: "idle", note: "Session offline",
        session: { state: "offline", since: new Date().toISOString() } }] } }),
    // Herdr: Field Laptop's terminal (Ops Desk keeps its Atlas messages), a blocked one no Atlas agent is named after, and a plain shell.
    "host:dashboard/herdr_agents": () => ({ structuredContent: { local: "server", fetchedAt: new Date().toISOString(),
      machines: [{ name: "laptop", state: "connected" }], hiddenFinished: 0, terminals: [
      { address: "server/t8", machine: "server", terminal: "t8", agent: "claude-code", folder: "depot", cwd: "/work/depot",
        state: "live", status: "idle", where: "Field Laptop / 1", space: "Field Laptop", session: "Field Laptop", tab: "1", turn: 12 },
      { address: "laptop/t2", machine: "laptop", terminal: "t2", agent: "claude-code", folder: "scratch", cwd: "/work/scratch",
        state: "live", status: "blocked", where: "Scratch / 1", space: "Scratch", session: "Scratch", tab: "1", turn: 3,
        blocked: { kind: "question", message: "answer: Which queue first? (Depot · Yard)", question: "Which queue first?", options: ["Depot", "Yard"] } },
      { address: "laptop/t5", machine: "laptop", terminal: "t5", agent: "claude-code", folder: "yard", cwd: "/work/yard",
        state: "live", status: "done", where: "Yard Crew / 1", space: "Yard Crew", session: "Yard Crew", tab: "1", turn: 7,
        lastSaid: { at: new Date(Date.now() - 900000).toISOString(), text: "Moved the yard alerts.\\n\\n**To do**\\n1. Approve the yard queue change.\\n2. Restart the yard monitor." } },
      { address: "server/t9", machine: "server", terminal: "t9", agent: null, folder: "work", cwd: "/work",
        state: "live", status: "idle", where: "Shell / 1", space: "Shell", session: "Shell", tab: "1", turn: null }] } }),
    // No Herdr events in the harness: the console falls back to its timed read.
    "host:dashboard/herdr_changes": () => ({ structuredContent: { seq: 1, changedAt: null, following: false } }),
    "host:dashboard/herdr_answer": (args) => ({ structuredContent: { address: args.address, question: args.question, answered: true } }),
    "host:dashboard/herdr_send": (args) => ({ structuredContent: { address: args.address, sent: true } }),
    // The chat reads with detail and a cursor, as the host answers it: the first read takes the
    // end of the transcript, and each later read passes size back as after and gets only what
    // was written since, here nothing.
    "host:dashboard/herdr_thread": (args) => {
      const at = (ms) => new Date(Date.now() - ms).toISOString();
      const first = typeof args.after !== "number";
      return { structuredContent: { address: args.address, machine: "laptop",
        sessionId: "0a1b2c3d-0000-4000-8000-000000000002", transcript: "0a1b2c3d-0000-4000-8000-000000000002.jsonl",
        size: 4096, fileSize: 4096, from: first ? 0 : args.after, truncated: false, fetchedAt: new Date().toISOString(),
        entries: first ? [
          { id: "u1", role: "user", at: at(300000), text: "Move the yard alerts to the new queue" },
          { id: "a1:0", role: "thinking", at: at(290000), text: "List the queues first.", messageId: "msg-1" },
          { id: "a1:1", role: "tool", at: at(280000), tool: "Bash", text: "List the alert queues", toolUseId: "tool-1",
            input: "{\\n  \\"command\\": \\"queues list\\"\\n}", messageId: "msg-1", outputTokens: 40 },
          { id: "r1:0", role: "result", at: at(270000), toolUseId: "tool-1", text: "yard-old\\nyard-new", isError: false },
          { id: "a2:0", role: "assistant", at: at(240000), text: "Both queues are ready; I need to know which goes first.",
            messageId: "msg-2", outputTokens: 24 }] : [] } };
    },
    // The Map: a small Atlas dataset, its one client the page's "kestrel" system.
    "host:dashboard/atlas_map": () => ({ structuredContent: { dataset: {"clients": [{"id": "ashgrove", "classification": "internal", "boundary": "home-server", "name": "Ashgrove Consulting", "home": true}], "accounts": [{"id": "claude-work", "label": "Claude \\u00b7 work", "runtime": "claude"}], "groups": [{"id": "upkeep", "classification": "internal", "boundary": "home-server", "clientId": "ashgrove", "name": "Upkeep"}], "agents": [{"id": "invoices", "classification": "internal", "boundary": "home-server", "groupId": "upkeep", "name": "Invoices", "accountId": "claude-personal", "host": "MacBook", "reach": "remote-control", "status": "running", "workingOn": ["send-invoices"], "note": "Drafting October invoices"}], "requirements": [], "workstreams": [{"id": "ashgrove-billing", "classification": "internal", "boundary": "home-server", "clientId": "ashgrove", "title": "Billing", "order": 1}], "items": [{"id": "send-invoices", "classification": "internal", "boundary": "home-server", "clientId": "ashgrove", "requirementId": "vat-filed", "workstreamId": "ashgrove-billing", "title": "Send October invoices", "state": "doing", "priority": "high"}, {"id": "renew-insurance", "classification": "internal", "boundary": "home-server", "clientId": "ashgrove", "workstreamId": "ashgrove-cover", "title": "Renew professional insurance", "state": "todo", "priority": "normal", "scheduledFor": "2026-10-19"}], "questions": [], "decisions": []},
      systems: { "ashgrove": "kestrel" }, fetchedAt: new Date().toISOString() } }),
    "host:dashboard/agent_feed": (args) => ({ structuredContent: { agentId: args.agentId, fetchedAt: new Date().toISOString(), items: [
      { kind: "question", id: "q-open", title: "Move the alerts tonight or tomorrow?", state: "open", at: new Date(Date.now() - 120000).toISOString() },
      { kind: "status", to: "idle", text: "Done: the depot alerts read from the new queue",
        detail: "Moved the three depot alerts to the new queue and checked each fired once.", at: new Date(Date.now() - 600000).toISOString() },
      { kind: "question", id: "q-closed", title: "Keep the old queue a week?", state: "answered", answer: "Yes", at: new Date(Date.now() - 3600000).toISOString() },
      ...[1, 2, 3, 4, 5].map((n) => ({ kind: "status", to: "running", text: "Older report " + n,
        at: new Date(Date.now() - 7200000 - n * 60000).toISOString() }))] } }),
    "host:dashboard/agent_message": (args) => ({ structuredContent: { sent: true, to: args.to, nudge: Boolean(args.nudge) } }),
    "host:dashboard/task_log": () => {
      const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n);
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
      return { structuredContent: { fetchedAt: new Date().toISOString(), days: 28, items: [
        { ref: "db:91", title: "Harness finished today", customer: "kestrel", doneOn: day(0), key: "HAR-9", effort: "M" },
        { ref: "db:92", title: "Harness finished yesterday", customer: "kestrel", doneOn: day(1), effort: "XL" },
        { ref: "db:93", title: "Harness finished last week", customer: "kestrel", doneOn: day(8), key: "KF-3", effort: "S" }] } };
    },
    "host:dashboard/task_state": (args) => {
      const list = tools["host:dashboard/worklist"]().structuredContent;
      return { structuredContent: { tasks: { ...list, items: list.items.map((t) =>
        t.ref === args.ref ? { ...t, state: args.state, done: args.state === "done" } : t) } } };
    },
    "Cloudflare Developer Platform/d1_database_query": () => ({ payload: [{ results: [] }] }),
    // Triage: the request is received, and the next read of requests finds Commander's suggestions.
    "host:dashboard/commander_triage": (args) => {
      window.__triageId = args.id;
      return { structuredContent: { ok: true, request: { id: args.id, action: "triage", state: "received", ref: "triage",
        title: "Triage 2 ungraded tasks", updatedAt: new Date().toISOString() } } };
    },
    "host:dashboard/commander_requests": () => ({ structuredContent: { items: window.__triageId ? [{
      id: window.__triageId, action: "triage", state: "done", ref: "triage", summary: "Suggested 1 of 2",
      updatedAt: new Date(Date.now() + 1000).toISOString(),
      suggestions: [{ ref: "db:2", value: "medium", effort: "S", why: "A small change with a clear use" }] }] : [] } }),
    "host:dashboard/task_grade_many": (args) => ({ structuredContent: { graded: args.grades.map((g) => g.ref), skipped: [] } }),
    // window.__slowSave holds a grade change back, to show the saving state.
    "host:dashboard/task_assess": () => window.__slowSave ? new Promise(() => {}) : ({ structuredContent: {} }),
    "host:dashboard/commander_plan": (args) => ({ structuredContent: { request: {
      id: args.id, state: "received", action: "plan", updatedAt: new Date().toISOString() } } }),
    "host:dashboard/release_status": () => ({ structuredContent: {
      branch: "release/x", total: 3, checkedAt: new Date().toISOString(),
      drifted: [{ repo: "harness-repo", envs: { staging: "failed" } }] } }),`;
