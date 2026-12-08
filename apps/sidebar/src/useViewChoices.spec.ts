import { describe, expect, it } from "bun:test";

import { probe, withStorage } from "./console/tests/probe";
import { useViewChoices } from "./useViewChoices";

const views = [{ id: "worklist" }, { id: "agenda" }, { id: "kestrel" }];
const clients = [{ key: "kestrel" }, { key: "halcyon" }];

describe("useViewChoices", () => {
  it("shows every client and the worklist, with Jira's To do folded, when nothing is kept", async () => {
    await withStorage(() => {
      const choices = probe(() => useViewChoices(views, clients));
      expect(choices.focus).toBe("all");
      expect(choices.view).toBe("worklist");
      expect(choices.githubMine).toBe(false);
      expect([...choices.githubFolded]).toEqual([]);
      expect([...choices.jiraFolded]).toEqual(["cat:new"]);
    });
  });

  it("reads the kept choices, and passes over a client or view that is gone", async () => {
    await withStorage(
      () => {
        const choices = probe(() => useViewChoices(views, clients));
        expect(choices.focus).toBe("halcyon");
        expect(choices.view).toBe("agenda");
        expect(choices.githubMine).toBe(true);
        expect([...choices.githubFolded]).toEqual(["lb:bug"]);
      },
      {
        "db.focus": "halcyon",
        "db.view": "agenda",
        "db.ghMine": "1",
        "db.gCollapsed": '["lb:bug"]',
      },
    );
    await withStorage(
      () => {
        const choices = probe(() => useViewChoices(views, clients));
        expect(choices.focus).toBe("all");
        expect(choices.view).toBe("worklist");
      },
      { "db.focus": "meridian", "db.view": "release" },
    );
  });

  it("keeps each choice under the previous page's key", async () => {
    const kept = await withStorage(() => {
      const choices = probe(() => useViewChoices(views, clients));
      choices.choose("kestrel");
      choices.open("kestrel");
      choices.chooseMine(true);
      choices.foldGithub("docs");
      choices.foldJira("new");
    });
    expect(kept.get("db.focus")).toBe("kestrel");
    expect(kept.get("db.view")).toBe("kestrel");
    expect(kept.get("db.ghMine")).toBe("1");
    expect(kept.get("db.gCollapsed")).toBe('["lb:docs"]');
    expect(kept.get("db.jCollapsed")).toBe("[]");
  });
});
