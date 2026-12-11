/** A question the fake dialogs draw, as test_herdr_ask.py wrote one. */
export type FakeQuestion = {
  question: string;
  header: string;
  multiSelect: boolean;
  options: string[];
  /** The terminal width a long question wraps at. */
  width?: number;
  /** The question as Python's textwrap.wrap(question, width) wrapped it. */
  wrapped?: string[];
};
