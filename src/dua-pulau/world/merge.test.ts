import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { mergeStill } from "./merge";

const box = () => new THREE.BoxGeometry(1, 1, 1);
const meshes = (o: THREE.Object3D) => {
  const ms: THREE.Mesh[] = [];
  o.traverse((c) => c instanceof THREE.Mesh && ms.push(c));
  return ms;
};

describe("mergeStill", () => {
  it("merges still meshes of one material into one, in the root's coordinates", () => {
    const root = new THREE.Group(), paint = new THREE.MeshStandardMaterial(), g = new THREE.Group();
    root.position.set(100, 0, 0); // a boat somewhere at sea: her parts stay in her own coordinates
    g.position.set(0, 2, 0);
    root.add(g);
    [0, 3, 6].forEach((x) => {
      const m = new THREE.Mesh(box(), paint);
      m.position.x = x;
      g.add(m);
    });
    expect(mergeStill(root)).toEqual({ from: 3, to: 1 });
    const [one] = meshes(root);
    expect(meshes(root)).toHaveLength(1);
    expect(one.parent).toBe(root);
    one.geometry.computeBoundingBox();
    const b = one.geometry.boundingBox!;
    expect([b.min.x, b.max.x, b.min.y, b.max.y]).toEqual([-0.5, 6.5, 1.5, 2.5]);
  });

  it("keeps apart different materials, different shadow flags, and bins", () => {
    const root = new THREE.Group(), a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial();
    const add = (mat: THREE.Material, x: number, cast = false) => {
      const m = new THREE.Mesh(box(), mat);
      m.position.x = x;
      m.castShadow = cast;
      root.add(m);
    };
    [0, 1].forEach((x) => add(a, x));
    [2, 3].forEach((x) => add(b, x));
    [4, 5].forEach((x) => add(a, x, true));
    [100, 101].forEach((x) => add(a, x));
    expect(mergeStill(root, { bin: (at) => (at.x > 50 ? 1 : 0) })).toEqual({ from: 8, to: 4 });
    expect(meshes(root).filter((m) => m.castShadow)).toHaveLength(1);
  });

  it("leaves alone what moves, what is hidden, what has children, see-through paint and a mesh on its own", () => {
    const root = new THREE.Group(), paint = new THREE.MeshStandardMaterial();
    const still = [0, 1].map(() => root.add(new THREE.Mesh(box(), paint)).children.at(-1)!);
    const door = new THREE.Group(), leaf = new THREE.Mesh(box(), paint);
    door.add(leaf);
    const hidden = new THREE.Mesh(box(), paint);
    hidden.visible = false;
    const lamp = new THREE.Mesh(box(), paint);
    lamp.add(new THREE.Object3D());
    const glassM = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.4 });
    const glass = [0, 1].map(() => new THREE.Mesh(box(), glassM));
    const lone = new THREE.Mesh(box(), new THREE.MeshStandardMaterial());
    root.add(door, hidden, lamp, ...glass, lone);
    expect(mergeStill(root, { skip: (o) => o === door })).toEqual({ from: 2, to: 1 });
    still.forEach((m) => expect(m.parent).toBeNull());
    [leaf, hidden, lamp, ...glass, lone].forEach((m) => expect(m.parent).not.toBeNull());
    // a ghost is see-through all over: sheer takes its paint in too
    expect(mergeStill(root, { skip: (o) => o === door, sheer: true })).toEqual({ from: 2, to: 1 });
  });

  it("turns a mirrored part's triangles back so it still faces outward", () => {
    const root = new THREE.Group(), paint = new THREE.MeshStandardMaterial();
    const a = new THREE.Mesh(box(), paint), b = new THREE.Mesh(box(), paint);
    b.position.x = 5;
    b.scale.x = -1;
    root.add(a, b);
    mergeStill(root);
    const g = meshes(root)[0].geometry, p = g.attributes.position, n = g.attributes.normal, ix = g.index!;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), face = new THREE.Vector3();
    for (let i = 0; i < ix.count; i += 3) {
      A.fromBufferAttribute(p, ix.getX(i));
      B.fromBufferAttribute(p, ix.getX(i + 1));
      C.fromBufferAttribute(p, ix.getX(i + 2));
      face.crossVectors(B.sub(A), C.sub(A));
      N.fromBufferAttribute(n, ix.getX(i));
      expect(face.dot(N)).toBeGreaterThan(0); // every triangle winds the way its normal points
    }
  });
});
