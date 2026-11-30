import { InstancedMesh, MeshStandardMaterial, Object3D } from "three";

import { Seeded } from "./random";
import { RockShape } from "./rock-shape";

/** Rock for belts and rubble: dull, faceted, and shared by every belt. */
const ROCK = new MeshStandardMaterial({
  color: 0x6d655c,
  roughness: 1,
  flatShading: true,
});
ROCK.userData.shared = true;

/** Fields of small rocks: a system's belt, and the rubble ring around a planet. */
export class Belts {
  /** `count` rocks placed by `place`, each turned at random, as one instanced mesh. */
  static field(
    count: number,
    seed: number,
    place: (random: Seeded, rock: Object3D) => void,
  ): InstancedMesh {
    const random = new Seeded(seed);
    const field = new InstancedMesh(RockShape.geometry(1.7, 0), ROCK, count);
    const rock = new Object3D();
    for (let i = 0; i < count; i++) {
      place(random, rock);
      rock.rotation.set(
        random.between(0, 6),
        random.between(0, 6),
        random.between(0, 6),
      );
      rock.updateMatrix();
      field.setMatrixAt(i, rock.matrix);
    }
    return field;
  }

  /** A system's belt: 1,100 rocks between `inner` and `outer` from the star. */
  static belt(inner: number, outer: number, seed: number): InstancedMesh {
    return Belts.field(1100, seed, (random, rock) => {
      const angle = random.between(0, Math.PI * 2);
      const radius = random.between(inner, outer);
      rock.position.set(
        Math.cos(angle) * radius,
        random.between(-6, 6),
        Math.sin(angle) * radius,
      );
      rock.scale.setScalar(0.25 + random.next() * random.next() * 1.6);
    });
  }

  /** The rubble ring around a planet of `radius`: 120 small rocks. */
  static rubble(radius: number, seed: number): InstancedMesh {
    return Belts.field(120, seed, (random, rock) => {
      const angle = random.between(0, Math.PI * 2);
      const distance = radius + 6 + random.next() * 13;
      rock.position.set(
        Math.cos(angle) * distance,
        (random.next() - 0.5) * distance * 0.14,
        Math.sin(angle) * distance,
      );
      rock.scale.setScalar(0.07 + random.next() * random.next() * 0.3);
    });
  }
}
