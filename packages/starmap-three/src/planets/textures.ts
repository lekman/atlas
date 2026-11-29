import type { PlanetColours } from "@atlas/starmap";
import {
  AdditiveBlending,
  DoubleSide,
  Color,
  DataTexture,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";

import { HullPainter } from "./hull";
import type { Painted } from "./painter";

const ATMOSPHERE_VERTEX = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const ATMOSPHERE_FRAGMENT = `precision highp float; uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), 3.0); gl_FragColor = vec4(uCol * f * 0.9, f); }`;

/** A soft round glow, white at the centre and clear at the edge. */
const GLOW = (() => {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const d = Math.hypot(i - size / 2 + 0.5, j - size / 2 + 0.5) / (size / 2);
      const a = Math.max(0, 1 - d) ** 2;
      data.set([255, 255, 255, Math.round(a * 255)], (j * size + i) * 4);
    }
  const texture = new DataTexture(data, size, size);
  texture.needsUpdate = true;
  texture.userData.shared = true;
  return texture;
})();

/** Turns painted pixels into three.js textures and the materials planets use. */
export class Textures {
  /** A painted image as a colour texture. */
  static of(
    pixels: Uint8Array,
    painted: Painted,
    repeat?: [number, number],
  ): DataTexture {
    const texture = new DataTexture(pixels, painted.width, painted.height);
    texture.colorSpace = SRGBColorSpace;
    if (repeat) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(...repeat);
    }
    texture.needsUpdate = true;
    return texture;
  }

  /** A lit surface: the colour, and its night lights glowing where it has any. */
  static surface(
    painted: Painted,
    options: {
      roughness: number;
      glow?: number;
      repeat?: [number, number];
      metalness?: number;
    },
  ): MeshStandardMaterial {
    const material = new MeshStandardMaterial({
      map: Textures.of(painted.colour, painted, options.repeat),
      roughness: options.roughness,
      metalness: options.metalness ?? 0,
    });
    if (painted.light) {
      material.emissiveMap = Textures.of(
        painted.light,
        painted,
        options.repeat,
      );
      material.emissive = new Color(0xffffff);
      material.emissiveIntensity = options.glow ?? 0.7;
    }
    return material;
  }

  /** A thin shell of air that glows at the planet's rim. */
  static atmosphere(radius: number, colour: number): Mesh {
    return new Mesh(
      new SphereGeometry(radius, 48, 32),
      new ShaderMaterial({
        uniforms: { uCol: { value: new Color(colour) } },
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
  }

  /** A glow of a colour, `size` across. */
  static glow(colour: number, size: number, opacity: number): Sprite {
    const sprite = new Sprite(
      new SpriteMaterial({
        map: GLOW,
        color: colour,
        transparent: true,
        opacity,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  }

  /** Dark machinery: struts, walls and spokes. */
  static dark(colours: PlanetColours): MeshStandardMaterial {
    return new MeshStandardMaterial({
      color: colours.surface.hullDark,
      metalness: 0.7,
      roughness: 0.5,
      side: DoubleSide,
    });
  }

  /** Plated hull with lit ports, repeated `x` by `y` times. */
  static hull(
    seed: number,
    x: number,
    y: number,
    colours: PlanetColours,
  ): MeshStandardMaterial {
    return Textures.surface(HullPainter.paint(seed, colours), {
      roughness: 0.5,
      metalness: 0.6,
      glow: 1,
      repeat: [x, y],
    });
  }
}
