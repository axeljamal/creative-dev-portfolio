// Many small meshes drawn as a few. A frame costs what it draws, object by object (about 7.5 µs a draw on an M2), and
// every pass (the view, the shadows, the sea's mirror, the occlusion) draws them all again; a building made of two
// hundred boxes is two hundred draws each time. Whatever never moves on its own is baked into the world's own
// coordinates and merged into one mesh per material: the same shapes and paint in a handful of draws.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const plain = THREE.Object3D.prototype.onBeforeRender;

/** can this mesh be drawn as part of another without anyone telling? Not if it carries anything of its own: children
 *  (a lamp's halo), a hook that runs as it is drawn (a mirror), a shader with its own clock, see-through paint
 *  (which is sorted by distance, object by object), instances, bones or morphs. */
function fits(o: THREE.Object3D, sheer: boolean): o is THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o instanceof THREE.SkinnedMesh) return false;
  if (o.children.length || Array.isArray(o.material) || o.onBeforeRender !== plain) return false;
  const m = o.material as THREE.Material, g = o.geometry as THREE.BufferGeometry;
  if (m instanceof THREE.ShaderMaterial || (m.transparent && !sheer) || !m.visible) return false;
  if (!g.attributes.position || Object.keys(g.morphAttributes).length) return false;
  return o.renderOrder === 0 && o.layers.mask === 1 && o.frustumCulled && !o.customDepthMaterial && !o.userData.keep;
}

/** a mirrored part (a negative scale) is drawn inside out once its place is baked in: turn its triangles back */
function turn(g: THREE.BufferGeometry) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  const a = g.index!.array;
  for (let i = 0; i + 2 < a.length; i += 3) {
    const k = a[i + 1];
    a[i + 1] = a[i + 2];
    a[i + 2] = k;
  }
  g.index!.needsUpdate = true;
}

/** Merge every still mesh under `root` into one per material (and per `bin`, so that a far island is still left out of
 *  a view that does not hold it). `skip` names what moves or is switched on and off: it, and all beneath it, is left
 *  exactly as it is; so is anything hidden. The merged meshes are the root's own children, in its coordinates, so a
 *  boat's go where she goes. `sheer` takes see-through paint in too: only for a thing that is see-through all over
 *  (a ghost), where the order its own parts are drawn in was never kept. Returns how many meshes went in and how
 *  many came out. */
export function mergeStill(root: THREE.Object3D, opts: { skip?: (o: THREE.Object3D) => boolean; bin?: (at: THREE.Vector3) => number; sheer?: boolean } = {}): { from: number; to: number } {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  type Lot = { mat: THREE.Material; cast: boolean; recv: boolean; from: THREE.Mesh[]; geos: THREE.BufferGeometry[] };
  const lots = new Map<string, Lot>(), at = new THREE.Vector3();
  const walk = (o: THREE.Object3D) => {
    if (!o.visible || opts.skip?.(o)) return;
    if (fits(o, !!opts.sheer)) {
      const g = o.geometry.clone();
      g.applyMatrix4(m.multiplyMatrices(toRoot, o.matrixWorld));
      if (m.determinant() < 0) turn(g);
      if (!g.boundingSphere) g.computeBoundingSphere();
      at.copy(g.boundingSphere!.center);
      // only geometries with the same attributes merge: key by material, attribute names and shadow flags
      const key = [opts.bin?.(at) ?? 0, o.material.uuid, Object.keys(g.attributes).sort().join(","), g.index ? 1 : 0, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0].join("|");
      let lot = lots.get(key);
      if (!lot) lots.set(key, (lot = { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, from: [], geos: [] }));
      lot.from.push(o);
      lot.geos.push(g);
      return;
    }
    o.children.forEach(walk);
  };
  root.children.forEach(walk);

  let from = 0, to = 0;
  const gone: THREE.Mesh[] = [];
  lots.forEach((lot) => {
    // one alone gains nothing; and two that will not merge (the same attribute kept in different forms) stay apart
    const merged = lot.geos.length > 1 ? mergeGeometries(lot.geos) : null;
    lot.geos.forEach((g) => g.dispose());
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, lot.mat);
    mesh.castShadow = lot.cast;
    mesh.receiveShadow = lot.recv;
    mesh.userData.keep = true; // never merged a second time
    root.add(mesh);
    gone.push(...lot.from);
    from += lot.from.length;
    to++;
  });
  gone.forEach((o) => o.removeFromParent());
  // a shape no mesh uses any longer is given back
  const used = new Set<THREE.BufferGeometry>();
  root.traverse((o) => o instanceof THREE.Mesh && used.add(o.geometry));
  new Set(gone.map((o) => o.geometry)).forEach((g) => !used.has(g) && g.dispose());
  return { from, to };
}
