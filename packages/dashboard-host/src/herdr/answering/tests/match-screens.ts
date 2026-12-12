// Written by a script from the Python test module; do not edit by hand.
// The question and screen from test_herdr_match.py.

/** ASKED from test_herdr_match. */
export const ASKED: string =
  'Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit messages; the current files are clean. The depot check lacks those words, so it passes. How should Halcyon Labs fix it? (Confidence high on the facts; the choice is about how much risk to take on a shared map.)';

/** SCREEN from test_herdr_match. */
export const SCREEN: string =
  '────────────────────────────────────────\n ☐ Depot words\n\n│ Old harbour-map commits (public) contain "alpha" (8 commits) and "beta" (2), plus 2 commit messages; the\n│ current files are clean. The depot check lacks those words, so it passes. How should Halcyon Labs fix it?\n│ (Confidence high on the facts; the choice is about how much risk to take on a shared map.)\n\n❯ 1. Rewrite history (Recommended)\n     Replaces the words in every commit, then pushes the map again. Every commit ID changes; each copy\n     must be reset.\n  2. New commits only\n     Checks only the commits of each change from now on.\n  3. Leave it\n     No change.\n  4. Type something.\n────────────────────────────────────────\n  5. Chat about this\n';
