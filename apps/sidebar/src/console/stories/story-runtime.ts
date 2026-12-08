/**
 * The console's stories on invented data: a runtime whose dashboard host
 * answers from the fixtures' world (Kestrel Freight, Halcyon Labs and
 * Meridian Bank), at a fixed time. Every task, agent, terminal and ask
 * here is made up; see .claude/rules/client-content.md. Tools it does not
 * answer fail as a connector this page lacks, as on the phone.
 */
import {
  sampleDataset,
  sampleSlashCommands,
  sampleTerminalAddress,
  sampleTerminalScreen,
  sampleTranscript,
  sampleTranscriptSession,
} from "@atlas/fixtures";
import { createFakeRuntime, Runtime, type ToolHandler } from "@atlas/runtime";

import type { SidebarConfig } from "../../config";

/** The stories' time: Monday 19 October 2026, half past nine. */
export const STORY_NOW = new Date(2026, 9, 19, 9, 30);

/** A time `minutes` before the stories' time, ISO 8601. */
const ago = (minutes: number) =>
  new Date(STORY_NOW.getTime() - minutes * 60000).toISOString();

/** The clients the stories know, from the fixtures' world. */
export const storyConfig: SidebarConfig = {
  operator: "Alex",
  clients: [
    { key: "kestrel", name: "Kestrel Freight", slot: 1 },
    { key: "halcyon", name: "Halcyon Labs", slot: 2 },
    { key: "meridian", name: "Meridian Bank", slot: 4 },
  ],
  trackers: [],
};

const worklist = {
  syncedAt: ago(1),
  items: [
    {
      ref: "db:1",
      title: "Move the depot alerts to the new queue",
      customer: "kestrel",
      band: "today",
      day: "2026-10-19",
      priority: "high",
      key: "KF-12",
      quadrant: "Q1-do-now",
      value: "high",
      effort: "M",
      claimedBy: "Ops Desk",
      details: "Kestrel/Depot alerts.md",
      detailsAt: ago(600),
    },
    {
      ref: "db:2",
      title: "Renew the yard lease",
      customer: "kestrel",
      band: "today",
      day: "2026-10-19",
    },
    {
      ref: "db:3",
      title: "Draft the lab rota",
      customer: "halcyon",
      band: "today",
      day: "2026-10-19",
      quadrant: "Q2-schedule",
      value: "medium",
      effort: "S",
    },
    {
      ref: "db:4",
      title: "Review the ledger export",
      customer: "meridian",
      band: "tomorrow",
      day: "2026-10-20",
      quadrant: "Q2-schedule",
      value: "medium",
      effort: "S",
    },
    {
      title: "Halcyon weekly sync",
      customer: "halcyon",
      band: "today",
      day: "2026-10-19",
      meeting: { start: "11:00", end: "11:30" },
    },
  ],
};

const agents = [
  {
    id: "ops-desk",
    name: "Ops Desk",
    clientId: "kestrel-co",
    customer: "kestrel",
    host: "Mac mini",
    status: "running",
    note: "Moving the depot alerts to the new queue",
    refs: ["db:1"],
    activity: "shell",
    activityAt: ago(1),
    session: { state: "busy", since: ago(10) },
  },
  {
    id: "field",
    name: "Field Laptop",
    clientId: "kestrel-co",
    customer: "kestrel",
    host: "MacBook",
    status: "idle",
    note: "Idle",
  },
  {
    id: "lab-notes",
    name: "Lab Notes",
    clientId: "halcyon-co",
    customer: "halcyon",
    host: "Mac mini",
    status: "idle",
    note: "Session offline",
    session: { state: "offline", since: ago(90) },
  },
];

const terminals = [
  {
    address: "laptop/t2",
    machine: "laptop",
    terminal: "t2",
    agent: "claude-code",
    folder: "scratch",
    cwd: "/work/scratch",
    state: "live",
    status: "blocked",
    where: "Scratch / 1",
    space: "Scratch",
    tab: "1",
    turn: 3,
    blocked: {
      kind: "question",
      message: "answer: Which queue first? (Depot · Yard)",
      question: "Which queue first?",
      options: ["Depot", "Yard"],
    },
  },
  {
    address: "server/t8",
    machine: "server",
    terminal: "t8",
    agent: "claude-code",
    folder: "depot",
    cwd: "/work/depot",
    state: "live",
    status: "idle",
    where: "Field Laptop / 1",
    space: "Field Laptop",
    tab: "1",
    turn: 12,
  },
];

/** Today's brief: three tasks of the worklist, one moved to tomorrow. */
const storyDay = {
  version: 1,
  date: "2026-10-19",
  brief: {
    generatedAt: "2026-10-19T07:00:00Z",
    load: {
      verdict: "full",
      planned: 8,
      capacity: 8,
      reason: "A full day with a sync at eleven.",
    },
    planned: [
      {
        id: "1",
        title: "Move the depot alerts to the new queue",
        clientId: "kestrel-co",
        value: 30,
        effortSize: 3,
        position: 1,
        moveTo: null,
        why: "The old queue closes on Friday.",
      },
      {
        id: "3",
        title: "Draft the lab rota",
        clientId: "halcyon",
        value: 20,
        effortSize: 2,
        position: 2,
        moveTo: null,
        why: "The rota starts next week.",
      },
      {
        id: "2",
        title: "Renew the yard lease",
        clientId: "kestrel-co",
        value: 10,
        effortSize: 3,
        position: 3,
        moveTo: "2026-10-20",
        why: "It waits on the landlord's answer.",
      },
    ],
  },
};

/** The dashboard host's tools, answered as the local server answers them. */
const tools: Record<string, ToolHandler> = {
  "host:dashboard/worklist": () => ({ structuredContent: worklist }),
  "host:dashboard/agents": () => ({
    structuredContent: { fetchedAt: ago(0), agents },
  }),
  "host:dashboard/herdr_agents": () => ({
    structuredContent: {
      local: "server",
      fetchedAt: ago(0),
      machines: [{ name: "laptop", state: "connected" }],
      hiddenFinished: 0,
      terminals,
    },
  }),
  "host:dashboard/herdr_changes": () => ({
    structuredContent: { seq: 1, following: false },
  }),
  "host:dashboard/herdr_thread": (args) => ({
    structuredContent: {
      address: args?.address,
      fetchedAt: ago(0),
      sessionId: sampleTranscriptSession,
      size: sampleTranscript.length,
      // Each read after the first asks from the end, where nothing is new.
      from: args?.after ?? 0,
      entries: args?.after === undefined ? sampleTranscript : [],
    },
  }),
  "host:dashboard/herdr_commands": (args) => ({
    structuredContent: {
      address: args?.address,
      commands: sampleSlashCommands,
      fetchedAt: ago(0),
    },
  }),
  "host:dashboard/herdr_upload": (args) => {
    const folder = "/tmp/atlas-uploads/server-t8/up.Story1";
    const files = (args?.files ?? []) as Array<{ name: string }>;
    return {
      structuredContent: {
        address: args?.address,
        folder,
        paths: files.map((f) => `${folder}/${f.name}`),
        fetchedAt: ago(0),
      },
    };
  },
  "host:dashboard/herdr_screen": (args) => ({
    structuredContent: {
      address: args?.address,
      text:
        args?.address === sampleTerminalAddress ? sampleTerminalScreen : "> ",
      complete: true,
      how: "screen",
      fetchedAt: ago(0),
    },
  }),
  "host:dashboard/herdr_send": (args) => ({
    structuredContent: { address: args?.address, sent: true, at: ago(0) },
  }),
  "host:dashboard/agent_feed": (args) => ({
    structuredContent: {
      agentId: args?.agentId,
      fetchedAt: ago(0),
      items: [
        {
          kind: "question",
          id: "q-tonight",
          title: "Move the alerts tonight or tomorrow?",
          state: "open",
          at: ago(2),
        },
        {
          kind: "status",
          to: "running",
          text: "Started on the depot alerts",
          at: ago(10),
        },
      ],
    },
  }),
  "host:dashboard/agent_message": (args) => ({
    structuredContent: { sent: true, to: args?.to },
  }),
  "host:dashboard/waiting_on_you": () => ({
    structuredContent: {
      items: [
        {
          kind: "question",
          id: "q1",
          ask: "Which day suits the Kestrel depot review?",
          worker: "kestrel planner",
          options: [
            {
              label: "Thursday",
              description: "The depot team is free all afternoon.",
              recommended: true,
            },
            { label: "Friday" },
          ],
          since: ago(30),
        },
        {
          kind: "atlas",
          id: "q-lab-notes",
          ask: "Should the lab notes move to the shared drive?",
          worker: "lab-notes",
          customer: "halcyon",
          since: ago(120),
        },
        {
          kind: "task",
          ref: "db:2",
          customer: "kestrel",
          title: "Renew the yard lease",
          ask: "The landlord wants an answer on the two-year term",
          since: ago(120),
        },
      ],
    },
  }),
  "host:dashboard/commander_answer": (args) => ({
    structuredContent: {
      request: {
        id: args?.id,
        state: "received",
        action: "answer",
        summary: "Commander has the answer",
        updatedAt: ago(0),
      },
    },
  }),
  "host:dashboard/task_log": () => ({
    structuredContent: {
      fetchedAt: ago(0),
      days: 28,
      items: [
        {
          ref: "db:91",
          title: "Send the October depot report",
          customer: "kestrel",
          doneOn: "2026-10-19",
          effort: "M",
        },
        {
          ref: "db:92",
          title: "Close the lab audit findings",
          customer: "halcyon",
          doneOn: "2026-10-16",
          effort: "S",
        },
        {
          ref: "db:93",
          title: "Reconcile the ledger feed",
          customer: "meridian",
          doneOn: "2026-10-12",
          effort: "L",
        },
      ],
    },
  }),
  "host:dashboard/atlas_map": () => ({
    structuredContent: {
      dataset: sampleDataset,
      fetchedAt: ago(0),
      systems: { kestrel: "kestrel", halcyon: "halcyon", meridian: "meridian" },
    },
  }),
  "host:dashboard/atlas_day": () => ({
    structuredContent: {
      day: storyDay,
      systems: { "kestrel-co": "kestrel" },
      fetchedAt: ago(0),
    },
  }),
  "host:dashboard/host_stats": () => ({
    structuredContent: {
      hosts: [
        {
          clientId: "home",
          host: "mac-mini",
          lastSeen: ago(2),
          latest: {
            cpuPct: 18,
            memFreePct: 64,
            diskFreeGb: 120,
            runnersBusy: 1,
            runnersMax: 4,
          },
          samples: [],
          breaches: [],
        },
      ],
    },
  }),
  "host:dashboard/details_read": () => ({
    structuredContent: {
      path: "Kestrel/Depot alerts.md",
      modifiedAt: ago(600),
      md: "# Depot alerts\n\nMove the three depot alerts to the new queue, one at a time.",
    },
  }),
  "host:dashboard/task_prs": () => ({
    structuredContent: { linked: false, fetchedAt: ago(0), prs: [] },
  }),
  "host:dashboard/commander_requests": () => ({
    structuredContent: { items: [] },
  }),
};

/** A fresh runtime for one story, so one story's changes never reach another; `extra` answers in place of these tools. */
export function storyRuntime(extra: Record<string, ToolHandler> = {}): Runtime {
  const all = { ...tools, ...extra };
  return new Runtime(createFakeRuntime({ tools: all }), { connectors: false });
}
