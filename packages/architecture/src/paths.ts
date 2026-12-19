// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * What a path is, by its name and place: spec, story, barrel, types file,
 * logic or view. The rules ask these questions of every file they check.
 */
export class Paths {
  /** A spec or a test, which proves code and is never production code. */
  static isSpec(path: string): boolean {
    return /\.(?:spec|test)\.tsx?$/.test(path) || /(?:^|\/)tests?\//.test(path);
  }

  /** A story, a helper only stories use (in a `stories/` folder), or Storybook's configuration. */
  static isStory(path: string): boolean {
    return (
      /\.stories\.tsx?$/.test(path) ||
      /(?:^|\/)\.?storybook\/|(?:^|\/)stories\//.test(path)
    );
  }

  /** A barrel: an `index.ts` that only re-exports. */
  static isBarrel(path: string): boolean {
    return /(?:^|\/)index\.ts$/.test(path);
  }

  /** A types file, which holds types and typed constants only. */
  static isTypes(path: string): boolean {
    return /(?:^|\/)types\.ts$/.test(path);
  }

  /** An app's entry or root component, which wires the app together and needs no spec or story of its own. */
  static isWiring(path: string): boolean {
    return /^apps\/[^/]+\/src\/(?:[^/]+\/)?(?:main|App)\.tsx?$/.test(path);
  }

  /** TypeScript code that counts against the rules: not a spec, a story or a declaration file. */
  static isCode(path: string): boolean {
    return (
      /\.tsx?$/.test(path) &&
      !/\.d\.ts$/.test(path) &&
      !Paths.isSpec(path) &&
      !Paths.isStory(path)
    );
  }

  /** Logic: `.ts` code that is not a barrel or a types file. */
  static isLogic(path: string): boolean {
    return (
      Paths.isCode(path) &&
      path.endsWith(".ts") &&
      !Paths.isBarrel(path) &&
      !Paths.isTypes(path)
    );
  }

  /** A view: `.tsx` code. */
  static isView(path: string): boolean {
    return Paths.isCode(path) && path.endsWith(".tsx");
  }

  /** The spec that belongs beside a logic file: `travel.ts` has `travel.spec.ts`. */
  static specFor(path: string): string {
    return path.replace(/\.tsx?$/, (ext) => `.spec${ext}`);
  }

  /** The stories that belong beside a view: `Panel.view.tsx` has `Panel.view.stories.tsx`. */
  static storiesFor(path: string): string {
    return path.replace(/\.tsx$/, ".stories.tsx");
  }

  /** Whether a path matches a glob, where `*` is one name and `**` any number of folders. */
  static matches(path: string, glob: string): boolean {
    let pattern = "";
    for (let i = 0; i < glob.length; i++) {
      const c = glob[i]!;
      if (c === "*" && glob[i + 1] === "*") {
        i++;
        if (glob[i + 1] === "/") {
          pattern += "(?:.*/)?";
          i++;
        } else pattern += ".*";
      } else if (c === "*") pattern += "[^/]*";
      else pattern += c.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
    return new RegExp(`^${pattern}$`).test(path);
  }
}
