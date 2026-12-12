// Written by a script from the Python test module; do not edit by hand.
// Screens and questions from test_herdr_ask.py, as a live Claude Code 2.1 terminal drew them.
import type { FakeQuestion } from "./fake-question";

/** RULE from test_herdr_ask. */
export const RULE: string = "────────────────────────────────────────";

/** SINGLE from test_herdr_ask. */
export const SINGLE: string =
  "❯ Which depot?\n────────────────────────────────────────\n ☐ Depot\nWhich depot opens first?\n❯ 1. North\n     The north yard\n  2. South\n     The south yard\n  3. East\n     The east yard\n  4. Type something.\n────────────────────────────────────────\n  5. Chat about this\nEnter to select · ↑/↓ to navigate · Esc to cancel\n";

/** MULTI from test_herdr_ask. */
export const MULTI: string =
  "────────────────────────────────────────\n←  ☐ Gates  ✔ Submit  →\nWhich gates need a check?\n  1. [✔] Gate 1\n         North side\n  2. [ ] Gate 2\n         South side\n❯ 3. [✔] Gate 3\n         East side\n  4. [ ] the west fence\n     Submit\n────────────────────────────────────────\n  5. Chat about this\n";

/** REVIEW from test_herdr_ask. */
export const REVIEW: string =
  "←  ☒ Depot  ☒ Gates  ✔ Submit  →\nReview your answers\n ● Which depot opens first?\n   → West gate\n ● Which gates need a check?\n   → Gate 2, the west fence\n❯ 1. Submit answers\n  2. Cancel\n──────────────────────────────────────── ask-probe ─\n";

/** PERMISSION from test_herdr_ask. */
export const PERMISSION: string =
  " Bash command\n Create the yard folder\n mkdir -p yard && touch yard/gate.txt\n Do you want to proceed?\n ❯ 1. Yes\n   2. Yes, and don't ask again for mkdir -p yard and touch yard/gate.txt commands in\n      /work/yard\n\n   3. Yes, and switch to auto mode · auto mode handles these prompts for you\n   4. No\n Esc to cancel · Tab to amend\n──────────────────────────────────────── probe ─\n";

/** The question DEPOT from test_herdr_ask. */
export const DEPOT: FakeQuestion = {
  question: "Which depot opens first?",
  header: "Depot",
  multiSelect: false,
  options: ["North", "South", "East"],
};

/** The question GATES from test_herdr_ask. */
export const GATES: FakeQuestion = {
  question: "Which gates need a check?",
  header: "Gates",
  multiSelect: true,
  options: ["Gate 1", "Gate 2", "Gate 3"],
};

/** The question HARBOUR from test_herdr_ask. */
export const HARBOUR: FakeQuestion = {
  question:
    'Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit messages; the current files are clean. The depot check lacks those words, so it passes. How should Kestrel Freight fix it? (Confidence high on the facts; the choice is about how much risk to take on a shared map.)',
  header: "Depot words",
  multiSelect: false,
  width: 90,
  options: ["Rewrite history (Recommended)", "New commits only", "Leave it"],
  wrapped: [
    'Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit',
    "messages; the current files are clean. The depot check lacks those words, so it passes.",
    "How should Kestrel Freight fix it? (Confidence high on the facts; the choice is about how",
    "much risk to take on a shared map.)",
  ],
};
