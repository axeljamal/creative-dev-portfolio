// How a boat's handling (from Pinisi Yard's stats) changes her motion: pace her speed, turn her rate of turn, heel her
// lean, and a boat leaning past TENDER loses way. Out in open water north of the islands (sailing east, inside the 520 m limit), with no rocks.
import { expect, test } from "vitest";
import { stepHull, type Handling, type Hull } from "./hull";

const isles = { rocks: [], near2: () => ({ px: 0, pz: 0, d: 1e9 }) };
const at = (kit?: Handling): Hull => ({ x: -300, z: 380, yaw: 0, v: 0, roll: 0, kit });
const run = (st: Hull, turn: number, s: number) => {
  for (let i = 0; i < s * 30; i++) stepHull(st, { turn, thrust: 1 }, 1 / 30, isles);
  return st;
};

test("no kit sails as the pinisi always has", () => {
  expect(run(at(), 0, 20).v).toBeCloseTo(13, 0);
});
test("pace scales the speed she settles to, and the speed a race gives her", () => {
  expect(run(at({ pace: 1.08, turn: 1, heel: 1 }), 0, 20).v).toBeCloseTo(13 * 1.08, 0);
  const st = at({ pace: 0.9, turn: 1, heel: 1 });
  for (let i = 0; i < 600; i++) stepHull(st, { turn: 0, thrust: 0 }, 1 / 30, isles, { speed: 10 });
  expect(st.v).toBeCloseTo(9, 0);
});
test("turn sets how fast she comes round", () => {
  const quick = run(at({ pace: 1, turn: 1.3, heel: 1 }), 1, 3), slow = run(at({ pace: 1, turn: 0.75, heel: 1 }), 1, 3);
  expect(quick.yaw).toBeGreaterThan(slow.yaw * 1.5);
});
test("a tender boat heels further in a turn and loses way; a steady one keeps it", () => {
  const steady = run(at({ pace: 1, turn: 1, heel: 0.8 }), 0, 15), tender = run(at({ pace: 1, turn: 1, heel: 2 }), 0, 15);
  run(steady, 1, 6);
  run(tender, 1, 6);
  expect(Math.abs(tender.roll)).toBeGreaterThan(Math.abs(steady.roll) * 2);
  expect(tender.v).toBeLessThan(steady.v - 0.5);
});

test("an outrigger's float keeps off a rock her hull would pass clear of", () => {
  // a rock 6 m off her starboard side, abeam: clear of her hull (half-beam ~3.9), in the way of a float 6.5 m out
  const rock = { ax: -300, az: 386, bx: -300, bz: 386, r: 0.5 };
  const near2 = (k: typeof rock, px: number, pz: number) => ({ px: k.ax, pz: k.az, d: Math.hypot(px - k.ax, pz - k.az) });
  const step = (floats?: Hull["floats"]) => {
    const st: Hull = { x: -300, z: 380, yaw: 0, v: 0, roll: 0, floats };
    stepHull(st, { turn: 0, thrust: 0 }, 1 / 30, { rocks: [rock], near2 } as never);
    return st;
  };
  expect(step().z).toBeCloseTo(380, 5);
  // heading east (yaw 0), her starboard side is to the south, +z: the float sits at z 386.5, on the rock
  const pushed = step([[0, 6.5, 0.6]]);
  expect(Math.abs(pushed.z - 380)).toBeGreaterThan(0.4);
});

test("set sideways onto a jetty, a ship with floats on that side stops with them clear of it", () => {
  // a jetty like the landing stage's (a capsule of radius 2.3) running east-west, 12 m south of her (her starboard side)
  const jetty = { ax: -340, az: 392, bx: -260, bz: 392, r: 2.3 };
  const near2 = (k: typeof jetty, x: number, z: number) => {
    const u = Math.min(1, Math.max(0, (x - k.ax) / (k.bx - k.ax)));
    const px = k.ax + (k.bx - k.ax) * u;
    return { px, pz: k.az, d: Math.hypot(x - px, z - k.az) };
  };
  const drift = (floats?: Hull["floats"]) => {
    const st: Hull = { x: -300, z: 380, yaw: 0, v: 0, roll: 0, floats };
    for (let i = 0; i < 200; i++) {
      st.z += 0.15; // a current setting her south, onto it
      stepHull(st, { turn: 0, thrust: 0 }, 1 / 30, { rocks: [jetty], near2 } as never);
    }
    return 392 - st.z; // her centreline's distance off the jetty's
  };
  const bare = drift(), outrigger = drift([-6, -2, 2, 6].map((o) => [o, 6.8, 0.65]));
  expect(bare).toBeGreaterThan(3.9 + 2.3 - 0.4); // her hull stops her
  expect(outrigger).toBeGreaterThan(6.8 + 0.65 + 2.3 - 0.4); // her floats stop her further off
});
