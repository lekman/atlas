// biome-ignore-all lint/complexity/useOptionalChain: baseline in architecture.json
// biome-ignore-all lint/suspicious/noShadowRestrictedNames: baseline in architecture.json
/**
 * Puts the bundle's scripts and stylesheets into the HTML file, so the build
 * is one file. The claude.ai artifact publishes a single HTML file, and the
 * VS Code view loads that same file, adding its nonce to every script tag.
 */
import type { Plugin } from "vite";

/**
 * A script's text, made safe to sit inside a `<script>` element. The
 * replacement character U+FFFD is written as the escape `�`, which
 * means the same inside a string, template or regular expression: the
 * artifact service refuses a page that holds the character itself, taking
 * it for invalid UTF-8. The Markdown parser's character references put it
 * in the bundle.
 */
export function scriptText(code: string): string {
  return replacementEscaped(
    code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"),
    "\\uFFFD",
  );
}

/**
 * A stylesheet's text, made safe to sit inside a `<style>` element. The
 * replacement character U+FFFD is written as the CSS escape `\fffd `,
 * which means the same in a string, a selector or a value, for the same
 * reason as in `scriptText`.
 */
export function styleText(css: string): string {
  return replacementEscaped(css.replace(/<\/style/gi, "<\\/style"), "\\fffd ");
}

/**
 * Every U+FFFD written as `escape`. A character already escaped with a
 * backslash (`\` then U+FFFD, which means U+FFFD itself) loses that
 * backslash, so the escape is not read as a backslash followed by text.
 */
export function replacementEscaped(text: string, escape: string): string {
  return text.replace(
    /(\\*)�/g,
    (_, slashes: string) =>
      (slashes.length % 2 ? slashes.slice(1) : slashes) + escape,
  );
}

/** The Vite plugin that puts every script and stylesheet into the one HTML file. */
export function inlineBundle(): Plugin {
  return {
    name: "atlas-inline-bundle",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const html = Object.values(bundle).find(
        (file) => file.type === "asset" && file.fileName.endsWith(".html"),
      );
      if (!html || html.type !== "asset") return;
      let page = String(html.source);
      for (const [name, file] of Object.entries(bundle)) {
        const href = `[^"]*${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`;
        if (file.type === "chunk") {
          const tag = new RegExp(
            `<script\\b[^>]*\\ssrc="${href}"[^>]*></script>`,
          );
          if (!tag.test(page)) continue;
          page = page.replace(
            tag,
            () => `<script type="module">${scriptText(file.code)}</script>`,
          );
          delete bundle[name];
        } else if (name.endsWith(".css")) {
          const tag = new RegExp(`<link\\b[^>]*\\shref="${href}"[^>]*>`);
          if (!tag.test(page)) continue;
          page = page.replace(
            tag,
            () => `<style>${styleText(String(file.source))}</style>`,
          );
          delete bundle[name];
        }
      }
      html.source = page;
    },
  };
}

/**
 * Drops the WOFF fallback from bundled font faces. Every browser the
 * sidebar runs in reads WOFF2, and inlined fonts are paid for in the
 * file's size, so the fallback would double the fonts for no reader.
 */
export function woff2Only(css: string): string {
  return css.replace(/,\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/g, "");
}

/** The Vite plugin that drops the WOFF fallback from every bundled font face. */
export function fontsWoff2Only(): Plugin {
  return {
    name: "atlas-fonts-woff2-only",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("@fontsource") || !id.endsWith(".css")) return null;
      return { code: woff2Only(code), map: null };
    },
  };
}
