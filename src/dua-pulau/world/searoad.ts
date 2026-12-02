// The sea road (I La Galigo): while she sails one of the epic's ships, a war boat of the seven fleets Sawérigading met
// keeps to the strait, sailing a slow round between the islands. It steers with her own pilot and moves by her own
// hull rules (its floats solid too), keeps out of her way, and goes when she changes back to a ship of today.
import type * as THREE from "three";
import { stepHull, type Hull } from "./hull";
import type { Isles } from "./isles";
import { pilot, type PilotMem } from "./pilot";
import { createVessel, type Built, type Vessel } from "./vessel";

/** its round: down the east side of the strait and up the west, clear of every place's mooring (all ≥ 8 m deep) */
const ROUND = [
  { x: 30, z: 230 },
  { x: 32, z: -190 },
  { x: -28, z: -190 },
  { x: -30, z: 230 },
];
const PACE = 6; // m/s: under sail, unhurried

/** points along a hull, from bow to stern, as [x, z] */
const along = (st: Hull, half: number, n: number) => {
  const fx = Math.cos(st.yaw), fz = -Math.sin(st.yaw), out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const o = -half + (2 * half * i) / (n - 1);
    out.push([st.x + fx * o, st.z + fz * o]);
  }
  return out;
};

export function createSeaRoad(scene: THREE.Scene, isles: Pick<Isles, "rocks" | "near2">, build: () => Built & { floats?: Hull["floats"] }) {
  const st: Hull = { x: ROUND[0].x, z: ROUND[0].z, yaw: -Math.PI / 2, v: 0, roll: 0 };
  const vessel: Vessel<Built> = createVessel(scene, { st, build });
  st.floats = (vessel.pinisi as Built & { floats?: Hull["floats"] }).floats;
  const mem: PilotMem = { isle: null, side: 0 };
  let leg = 1;
  return {
    st,
    step(t: number, dt: number, her: Hull) {
      const to = ROUND[leg];
      if (Math.hypot(to.x - st.x, to.z - st.z) < 25) leg = (leg + 1) % ROUND.length;
      // give way: if she lies ahead and close, it stops and waits for her to pass
      const dx = her.x - st.x, dz = her.z - st.z, d = Math.hypot(dx, dz), ahead = (dx * Math.cos(st.yaw) - dz * Math.sin(st.yaw)) / (d || 1);
      const speed = d < 55 && ahead > 0.2 ? 0 : PACE;
      stepHull(st, pilot(st, ROUND[leg], isles, mem), dt, isles, { speed });
      // and never through her: test both hulls along their length, and stand off by the gap
      let best = Infinity, nx = 0, nz = 0;
      for (const [ax, az] of along(st, 9, 5))
        for (const [bx, bz] of along(her, 12, 7)) {
          const g = Math.hypot(ax - bx, az - bz);
          if (g < best) [best, nx, nz] = [g, (ax - bx) / (g || 1), (az - bz) / (g || 1)];
        }
      const need = 9.5; // her beam and its own, with a float's reach between
      if (best < need) {
        st.x += nx * (need - best);
        st.z += nz * (need - best);
        st.v *= 0.8;
      }
      vessel.place(t, dt);
    },
    dispose() {
      vessel.dispose();
    },
  };
}
