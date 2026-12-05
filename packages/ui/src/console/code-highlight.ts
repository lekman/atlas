import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import go from "highlight.js/lib/languages/go";
import ini from "highlight.js/lib/languages/ini";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import shell from "highlight.js/lib/languages/shell";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import { createLowlight } from "lowlight";

/** One node of a highlighted code tree: a span with highlight.js classes, or text. */
export interface CodeNode {
  type: string;
  /** The text, for a text node. */
  value?: string;
  /** The highlight.js classes, such as ["hljs-keyword"], for a span. */
  properties?: { className?: unknown };
  children?: CodeNode[];
}

/**
 * The languages an agent's code blocks are most often in, and no more,
 * because the console ships as one HTML file. Each grammar brings its own
 * short names: ts and tsx, js, sh and zsh, py, yml, html, toml (as ini).
 */
const lowlight = createLowlight({
  bash,
  css,
  diff,
  go,
  ini,
  javascript,
  json,
  markdown,
  python,
  rust,
  shell,
  sql,
  typescript,
  xml,
  yaml,
});

/**
 * Colours for code in the chat, from highlight.js grammars through
 * lowlight, which gives a tree of spans rather than HTML, so the view
 * draws it as React elements and nothing is ever set as markup.
 */
export class CodeHighlight {
  /** The language named in a code block's class, such as "language-ts", or null. */
  static language(className: unknown): string | null {
    const names = Array.isArray(className)
      ? className.map(String)
      : typeof className === "string"
        ? className.split(/\s+/)
        : [];
    const found = names.find((n) => n.startsWith("language-"));
    return found ? found.slice("language-".length).toLowerCase() : null;
  }

  /** Whether code in this language gets colours. */
  static knows(language: string | null): boolean {
    return language !== null && lowlight.registered(language);
  }

  /** The code as a tree of highlighted spans, or null for a language it does not know. */
  static tree(code: string, language: string | null): CodeNode[] | null {
    if (!language || !CodeHighlight.knows(language)) return null;
    return lowlight.highlight(language, code).children as CodeNode[];
  }

  /** The highlight.js classes of a span, as one class attribute. */
  static classes(node: CodeNode): string {
    const names = node.properties?.className;
    return Array.isArray(names) ? names.map(String).join(" ") : "";
  }
}
