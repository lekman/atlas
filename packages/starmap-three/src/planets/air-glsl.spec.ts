import { describe, expect, it } from "bun:test";

import { AirGlsl } from "./air-glsl";

describe("AirGlsl", () => {
  it("hands the fragment shader the normal, the way to the camera and the place", () => {
    for (const name of ["vN", "vV", "vP"]) {
      expect(AirGlsl.VERTEX).toContain(`varying vec3 ${name};`);
      expect(AirGlsl.FRAGMENT).toContain(`varying vec3 ${name};`);
    }
  });

  it("reads the star from three.js's point lights, and only one in reach", () => {
    expect(AirGlsl.FRAGMENT).toContain("#include <lights_pars_begin>");
    expect(AirGlsl.FRAGMENT).toContain("pointLights[i].position - vP");
    expect(AirGlsl.FRAGMENT).toContain(
      "if (reach > 0.0 && length(toStar) > reach) continue;",
    );
  });

  it("keeps the rim glow it had, brightest on the sunlit limb and faint on the night one", () => {
    expect(AirGlsl.FRAGMENT).toContain("float f = pow(rim, 3.0);");
    expect(AirGlsl.FRAGMENT).toContain("(0.14 + 0.86 * day)");
    expect(AirGlsl.FRAGMENT).toContain(
      "gl_FragColor = vec4(uCol * f * 0.9 * shade, f);",
    );
  });

  it("is fully lit where a scene has no star", () => {
    expect(AirGlsl.FRAGMENT).toMatch(/#else\s+day = 1\.0;/);
  });
});
