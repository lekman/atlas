import { useState } from "react";

import { KEYS, load, loadSet, save, saveSet } from "./storage";

/** The sidebar's kept choices: the client in focus, the open view and the tracker lists' folds. */
export interface ViewChoices {
  /** The client in focus, or "all". */
  focus: string;
  /** Focuses on a client, or "all", and keeps the choice. */
  choose: (key: string) => void;
  /** The view the operator last opened. */
  view: string;
  /** Opens a view and keeps the choice. */
  open: (id: string) => void;
  /** Whether the GitHub list shows only the operator's issues. */
  githubMine: boolean;
  /** Shows only the operator's GitHub issues, or all of them. */
  chooseMine: (mine: boolean) => void;
  /** The GitHub groups folded, as labels prefixed `lb:`. */
  githubFolded: ReadonlySet<string>;
  /** Folds or unfolds a GitHub label's group. */
  foldGithub: (label: string) => void;
  /** The Jira groups folded, as categories prefixed `cat:`. */
  jiraFolded: ReadonlySet<string>;
  /** Folds or unfolds a Jira category's group. */
  foldJira: (group: string) => void;
}

/** A set with `key` taken out when it was in, and put in when it was not. */
const toggled = (set: ReadonlySet<string>, key: string): Set<string> => {
  const next = new Set(set);
  if (!next.delete(key)) next.add(key);
  return next;
};

/**
 * The sidebar's choices that last between visits, read from and saved
 * under the previous page's keys. A kept focus or view that no longer
 * exists reads as "all" or the worklist.
 */
export function useViewChoices(
  views: readonly { id: string }[],
  clients: readonly { key: string }[],
): ViewChoices {
  const [focus, setFocus] = useState(
    () =>
      load(
        KEYS.focus,
        (v) => v === "all" || clients.some((c) => c.key === v),
      ) ?? "all",
  );
  const [view, setView] = useState(
    () => load(KEYS.view, (v) => views.some((x) => x.id === v)) ?? "worklist",
  );
  const [githubMine, setGithubMine] = useState(
    () => load(KEYS.githubMine, () => true) === "1",
  );
  // Saved with the previous page's `lb:` prefix, so its folds carry over.
  const [githubFolded, setGithubFolded] = useState(() =>
    loadSet(KEYS.githubFolded),
  );
  // "To do" starts folded until the operator chooses, as before.
  const [jiraFolded, setJiraFolded] = useState(() =>
    loadSet(KEYS.jiraFolded, ["cat:new"]),
  );
  return {
    focus,
    choose: (key) => {
      setFocus(key);
      save(KEYS.focus, key);
    },
    view,
    open: (id) => {
      setView(id);
      save(KEYS.view, id);
    },
    githubMine,
    chooseMine: (mine) => {
      setGithubMine(mine);
      save(KEYS.githubMine, mine ? "1" : "0");
    },
    githubFolded,
    foldGithub: (label) => {
      const next = toggled(githubFolded, `lb:${label}`);
      setGithubFolded(next);
      saveSet(KEYS.githubFolded, next);
    },
    jiraFolded,
    foldJira: (group) => {
      const next = toggled(jiraFolded, `cat:${group}`);
      setJiraFolded(next);
      saveSet(KEYS.jiraFolded, next);
    },
  };
}
