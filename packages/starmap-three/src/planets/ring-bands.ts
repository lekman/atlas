import { DoubleSide, MeshBasicMaterial } from "three";

import { type Hook, HullGlslHooks } from "../hull/hull-glsl-hooks";

const VERTEX: readonly Hook[] = [
  { step: "#include <common>", code: "varying float vRingAt;" },
  { step: "#include <begin_vertex>", code: "  vRingAt = length(position.xy);" },
];

const FRAGMENT: readonly Hook[] = [
  {
    step: "#include <common>",
    code: /* glsl */ `
uniform vec2 uRingSpan;
varying float vRingAt;
float ringHash(float p) {
  p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p);
}
float ringBand(float t, float count) {
  float i = floor(t * count);
  float f = t * count - i;
  return mix(ringHash(i + count), ringHash(i + 1.0 + count), f * f * (3.0 - 2.0 * f));
}`,
  },
  {
    step: "#include <map_fragment>",
    code: /* glsl */ `
  {
    float ringT = clamp((vRingAt - uRingSpan.x) / (uRingSpan.y - uRingSpan.x), 0.0, 1.0);
    float ringFoot = fwidth(ringT);
    float ringFine = 1.0 - smoothstep(0.004, 0.012, ringFoot);
    float ringDense = ringBand(ringT, 9.0) * 0.55 + ringBand(ringT, 37.0) * 0.30
                    + ringBand(ringT, 151.0) * 0.15 * ringFine + 0.075 * (1.0 - ringFine);
    float ringGap = smoothstep(0.0, 0.012 + ringFoot, abs(ringT - 0.58) - 0.022);
    float ringEdge = smoothstep(0.0, 0.03, ringT) * (1.0 - smoothstep(0.94, 1.0, ringT));
    diffuseColor.rgb *= 0.72 + 0.56 * ringDense;
    diffuseColor.a *= (0.35 + 1.5 * ringDense) * ringGap * ringEdge;
  }`,
  },
];

/**
 * A gas giant's rings. They were one flat sheet of one colour; this
 * gives the sheet what rings have: broad and fine bands of differing
 * density, a dark gap two thirds of the way out, and soft inner and outer
 * edges. It is still one flat ring and one draw call, banded in the
 * shader by distance from the planet, so it costs no triangles. The hash
 * is the one `GlslNoise` uses (Dave Hoskins's hash without sine, MIT).
 */
export class RingBands {
  /** The shader's changes, vertex then fragment. */
  static readonly HOOKS = { vertex: VERTEX, fragment: FRAGMENT } as const;

  /** The rings' material, in `colour`, banded from radius `inner` to `outer`. */
  static material(
    colour: number,
    inner: number,
    outer: number,
  ): MeshBasicMaterial {
    const material = new MeshBasicMaterial({
      color: colour,
      side: DoubleSide,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uRingSpan = { value: [inner, outer] };
      const vertex = HullGlslHooks.apply(shader.vertexShader, VERTEX);
      const fragment = HullGlslHooks.apply(shader.fragmentShader, FRAGMENT);
      if (vertex.missing.length || fragment.missing.length) return;
      shader.vertexShader = vertex.source;
      shader.fragmentShader = fragment.source;
    };
    material.customProgramCacheKey = () => "atlas-ring-bands-1";
    return material;
  }
}
