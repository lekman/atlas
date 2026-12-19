// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import {
  BoxGeometry,
  DataTexture,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
} from "three";

import { Disposal } from "./disposal";

const watch = (thing: {
  addEventListener(type: "dispose", f: () => void): void;
}) => {
  const seen = { freed: false };
  thing.addEventListener("dispose", () => void (seen.freed = true));
  return seen;
};

describe("Disposal", () => {
  it("frees geometry, materials and textures, and keeps what is shared", () => {
    const map = new DataTexture(new Uint8Array(4), 1, 1);
    const own = new MeshStandardMaterial({ map });
    const shared = new MeshStandardMaterial();
    shared.userData.shared = true;
    const box = new BoxGeometry();
    const group = new Group().add(
      new Mesh(box, own),
      new Mesh(new BoxGeometry(), shared),
    );
    const seen = {
      box: watch(box),
      own: watch(own),
      map: watch(map),
      shared: watch(shared),
    };
    Disposal.free(group);
    expect([
      seen.box.freed,
      seen.own.freed,
      seen.map.freed,
      seen.shared.freed,
    ]).toEqual([true, true, true, false]);
  });

  it("frees an instanced mesh's own buffers", () => {
    const rocks = new InstancedMesh(
      new BoxGeometry(),
      new MeshStandardMaterial(),
      3,
    );
    const seen = watch(rocks);
    Disposal.free(new Group().add(rocks));
    expect(seen.freed).toBe(true);
  });
});
