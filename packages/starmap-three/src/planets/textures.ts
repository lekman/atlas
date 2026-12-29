import type { PlanetColours } from "@atlas/starmap";
import {
  AdditiveBlending,
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  UniformsLib,
  UniformsUtils,
} from "three";

import { AirGlsl } from "./air-glsl";
import { GlowTexture } from "./glow";
import { HullPainter } from "./hull";
import type { Painted } from "./painter";
import { PlateShader } from "./plate-shader";

const GLOW = GlowTexture.texture;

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
    // Smooth, with mipmaps: a data texture is otherwise drawn as hard-edged pixels.
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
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

  /** A thin shell of air that glows at the planet's rim, brightest where the star lights it. */
  static atmosphere(radius: number, colour: number): Mesh {
    return new Mesh(
      new SphereGeometry(radius, 48, 32),
      new ShaderMaterial({
        uniforms: UniformsUtils.merge([
          UniformsLib.lights,
          { uCol: { value: new Color(colour) } },
        ]),
        lights: true,
        vertexShader: AirGlsl.VERTEX,
        fragmentShader: AirGlsl.FRAGMENT,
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

  /** Plated hull with lit ports, repeated `x` by `y` times, on a world of `radius`. */
  static hull(
    seed: number,
    x: number,
    y: number,
    colours: PlanetColours,
    radius = 10,
  ): MeshStandardMaterial {
    const material = Textures.surface(HullPainter.paint(seed, colours), {
      roughness: 0.5,
      metalness: 0.6,
      glow: 1,
      repeat: [x, y],
    });
    return PlateShader.apply(material, radius, colours);
  }
}
