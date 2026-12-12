// Written by a script from the Python test module; do not edit by hand.
// Screens from test_herdr_ask_newer.py, as live Claude Code 2.1.340 and 2.1.345 terminals drew them.

/** TABS from test_herdr_ask_newer. */
export const TABS: string =
  "────────────────────────────────────────\n  Ask  Gate   Checks   Submit\n\n  │ Which gate opens first? The yard team has asked for both gates to be tested before the\n  │ first delivery arrives.\n  ❯ 1. North gate (Recommended)\n       Faces the yard, and opens\n       before the first delivery.\n    2. South gate\n       1. Faces the road\n    3. Type something else\n\n  ↑/↓ to navigate · ←/→ to switch · Enter to select · Esc to cancel\n────────────────────────────────────────\n";

/** MULTI from test_herdr_ask_newer. */
export const MULTI: string =
  "────────────────────────────────────────\n  Ask  Gate ✔   Checks ✔   Submit\n\n  Which checks run?\n    1. [✔] Smoke\n           Quick check that the main paths work\n    2. [ ] Load\n           Checks behaviour under expected traffic\n  ❯ 3. [ ] Type something else\n       Next\n\n  ↑/↓ to navigate · Enter to confirm · ctrl+g to edit in VS Code · Esc to cancel\n";

/** ALONE from test_herdr_ask_newer. */
export const ALONE: string =
  "────────────────────────────────────────\n  Ask · Gate order\n\n  Which gate opens first?\n  ❯ 1. North gate\n    2. South gate ✔\n    3. Type something else\n\n  ↑/↓ to navigate · enter to select · esc to cancel\n";

/** REVIEW from test_herdr_ask_newer. */
export const REVIEW: string =
  '────────────────────────────────────────\n  Ask  Gate ✔   Checks ✔   Submit\n\n  Gate:    North gate\n  Checks:  Smoke, Load, "my own,\n           long words"\n\n  ❯ 1. Submit answers\n    2. Cancel\n\n  ↑/↓ to navigate · ←/→ to switch · Enter to select · Esc to cancel\n';
