// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import type { StarLook, SystemPlace } from "@atlas/starmap";
import {
  Color,
  Group,
  Mesh,
  PointLight,
  ShaderMaterial,
  SphereGeometry,
} from "three";

import { Textures } from "./planets";

/**
 * The near glow's and the wide haze's widths, as multiples of the star's
 * radius. The near glow ends short of the nearest orbit at 150, so the
 * first planet stays clear of the glare; the haze fades out short of the belt.
 */
export const GLOW = { near: 5, haze: 14 } as const;

const VERTEX = `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAGMENT = `
  precision highp float;
  uniform float uTime; uniform vec3 uHot; uniform vec3 uCool; varying vec3 vPos;
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1.0,0.0,0.0)), f.x), mix(hash(i + vec3(0.0,1.0,0.0)), hash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
               mix(mix(hash(i + vec3(0.0,0.0,1.0)), hash(i + vec3(1.0,0.0,1.0)), f.x), mix(hash(i + vec3(0.0,1.0,1.0)), hash(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z);
  }
  void main(){
    vec3 p = normalize(vPos) * 3.2;
    float n = noise(p + uTime * 0.12) * 0.55 + noise(p * 2.7 - uTime * 0.2) * 0.3 + noise(p * 6.5 + uTime * 0.33) * 0.15;
    vec3 c = mix(uCool, uHot, smoothstep(0.3, 0.72, n));
    gl_FragColor = vec4(c * 1.35, 1.0);
  }`;

/** A star as the renderer draws it, and how it churns with time. */
export interface Star {
  group: Group;
  churn(time: number): void;
}

/**
 * A star as the first sketch drew it: a surface of churning noise between
 * its kind's bright and dark colours, a near glow and a wide haze in its
 * glow colour, and a light that reaches its planets.
 */
export class Stars {
  /** The star of a system at the given `radius`, in its kind's colours. */
  static build(
    system: SystemPlace,
    look: StarLook,
    radius: number,
    segments: number,
  ): Star {
    const group = new Group();
    group.position.set(...system.position);
    const time = { value: 0 };
    const surface = new ShaderMaterial({
      uniforms: {
        uTime: time,
        uHot: { value: new Color(look.hot) },
        uCool: { value: new Color(look.cool) },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    group.add(
      new Mesh(
        new SphereGeometry(
          radius,
          Math.max(32, segments),
          Math.max(24, segments / 2),
        ),
        surface,
      ),
      Textures.glow(look.glow, radius * GLOW.near, 0.55),
      Textures.glow(look.glow, radius * GLOW.haze, 0.12),
      new PointLight(look.hot, 1.6, 1600, 0),
    );
    return { group, churn: (t) => void (time.value = t * 0.3) };
  }
}
