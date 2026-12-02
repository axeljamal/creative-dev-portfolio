// Everything standing in the world, built in code: the pinisi and her oil lamp, Marea Dvīpa's gate, meru pavilion,
// Gong and Tugu Perdamaian, the guest house, the Victorian bandstand, the Windfall supper on the shingle, Hove beach huts (each opening on a poster of its project) and lighthouse, Pip, and the planting.
// Lengths are in metres. Materials are physically based so the sky lights them.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import type { Baked, GateStone } from "./carving";

// phones get lighter foliage
const COARSE = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

// ---------- small kit ----------
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
function tex(w: number, h: number, draw: Draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};
const rnd = (() => {
  let s = 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
})();
const speckle = (g: CanvasRenderingContext2D, w: number, h: number, n: number, cols: string[], size = 2) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.15 + rnd() * 0.35;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * size, 1 + rnd() * size);
  }
  g.globalAlpha = 1;
};

const brickT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#b7a084";
  g.fillRect(0, 0, w, h);
  for (let r = 0; r < 16; r++)
    for (let c = -1; c < 8; c++) {
      const v = rnd();
      g.fillStyle = `rgb(${150 + v * 34},${62 + v * 26},${40 + v * 16})`;
      g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14);
    }
  speckle(g, w, h, 900, ["#5a2a1c", "#d9a78a"]);
});
const parasT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#b3a892";
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, 3200, ["#7f7667", "#d6ccb8", "#8e8a7a"], 3);
  g.strokeStyle = "rgba(70,62,50,.35)";
  for (let y = 0; y < h; y += 64) g.strokeRect(-1, y, w + 2, 64);
});
const thatchT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#1c1915";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    g.strokeStyle = ["#2f2a24", "#3b342b", "#0f0d0b", "#4a4135"][i % 4];
    g.globalAlpha = 0.5;
    const x = rnd() * w, y = rnd() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 5, y + 18 + rnd() * 40);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = "rgba(0,0,0,.35)";
  for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 5);
});
const woodT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#6f4a2c";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = i % 2 ? "rgba(40,22,10,.35)" : "rgba(170,120,70,.25)";
    const y = rnd() * h;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + rnd() * 6 - 3, w * 0.6, y + rnd() * 6 - 3, w, y);
    g.stroke();
  }
  g.fillStyle = "rgba(20,10,4,.6)";
  for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
});
/** pale planks: tinted by vertex or material colour */
// drawn on a 256 grid at twice the resolution: up close (the lamp on the foredeck) a coarser grain showed its texels as steps
const plankT = tex(512, 512, (g) => {
  g.scale(2, 2);
  const w = 256, h = 256;
  g.fillStyle = "#e9e3d8";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    g.strokeStyle = i % 2 ? "rgba(90,70,50,.18)" : "rgba(255,255,255,.3)";
    const y = rnd() * h;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y + rnd() * 4 - 2);
    g.stroke();
  }
  g.fillStyle = "rgba(40,26,14,.55)";
  for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
  for (let i = 0; i < 12; i++) g.fillRect(rnd() * w, Math.floor(rnd() * 8) * 32, 2, 32);
});
const tileT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#8a3f24";
  g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++)
    for (let c = -1; c < 9; c++) {
      const v = rnd();
      g.fillStyle = `rgb(${160 + v * 40},${78 + v * 26},${46 + v * 16})`;
      g.beginPath();
      g.ellipse(c * 32 + (r % 2 ? 16 : 0) + 16, r * 32 + 4, 15, 26, 0, 0, Math.PI);
      g.fill();
    }
});
const plasterT = tex(128, 128, (g, w, h) => {
  g.fillStyle = "#efe6d6";
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, 900, ["#d9cdb8", "#fffaf0"], 3);
});
/** sailcloth with seams and a rebung (bamboo shoot) border in Marea Dvīpa's gold on indigo */
/** sailcloth: sewn panels of off-white canvas, weathered, with Marea Dvīpa's indigo foot and gold tumpal along it */
const sailCloth = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#f0e2c4";
  g.fillRect(0, 0, w, h);
  // the weave, then the weather: rain streaks down from the head, grime gathering toward the foot
  speckle(g, w, h, 5200, ["#d9ccb0", "#fbf5e6", "#e3d7bd"], 2);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, len = 60 + rnd() * 260, wd = 6 + rnd() * 26, grd = g.createLinearGradient(0, 0, 0, len);
    grd.addColorStop(0, "rgba(120,104,78,.035)"); // kept faint: she is well cared for, her canvas clean cream
    grd.addColorStop(1, "rgba(120,104,78,0)");
    g.fillStyle = grd;
    g.fillRect(x, 0, wd, len);
  }
  const foot = g.createLinearGradient(0, h - 240, 0, h);
  foot.addColorStop(0, "rgba(96,80,56,0)");
  foot.addColorStop(1, "rgba(96,80,56,.06)");
  g.fillStyle = foot;
  g.fillRect(0, h - 240, w, 240);
  // panel seams, each a doubled line of stitching, and two rows of reef points
  for (let x = 0; x < w; x += 64) {
    g.strokeStyle = "rgba(110,92,64,.42)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
    g.strokeStyle = "rgba(255,250,236,.5)";
    g.beginPath();
    g.moveTo(x + 3, 0);
    g.lineTo(x + 3, h);
    g.stroke();
  }
  [h - 150, h - 215].forEach((y) => {
    g.fillStyle = "rgba(110,92,64,.2)";
    g.fillRect(0, y, w, 2);
    g.fillStyle = "rgba(70,56,40,.6)";
    for (let x = 16; x < w; x += 32) g.fillRect(x, y - 2, 2, 11);
  });
  tumpal(g, w, h, false);
};
/** a single navy zigzag sewn a hand's width in from the foot of the cloth or (head) from its top edge */
const tumpal = (g: CanvasRenderingContext2D, w: number, h: number, head: boolean) => {
  const y = head ? 34 : h - 34, A = 11, P = 34;
  g.save();
  g.strokeStyle = "#162c52";
  g.lineWidth = 7;
  g.lineJoin = "miter";
  g.beginPath();
  for (let x = -P, k = 0; x <= w + P; x += P / 2, k++) (k ? g.lineTo : g.moveTo).call(g, x, y + (k % 2 ? -A : A));
  g.stroke();
  g.restore();
};
/** the gaff sails carry the band along the gaff as well as the foot */
const gaffSailCloth = (g: CanvasRenderingContext2D, w: number, h: number) => {
  sailCloth(g, w, h);
  tumpal(g, w, h, true);
};
const foreSailT = tex(512, 512, gaffSailCloth);
foreSailT.wrapS = foreSailT.wrapT = THREE.ClampToEdgeWrapping;
/** the big foresail carries the boat's mark, as painted in the film: a navy disc, a ring of gold sun rays inside its
 *  rim, and a pale rope-ringed heart with a small navy pyramid at its centre */
const mainSailT = tex(512, 512, (g, w, h) => {
  gaffSailCloth(g, w, h);
  const cx = 256, cy = 250, R = 150;
  g.fillStyle = "#14295a";
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(226,190,120,.55)";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, R - 9, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#dcb46c";
  for (let r = 0; r < 16; r++) {
    const a = (r / 16) * Math.PI * 2 - Math.PI / 2, b = 0.13;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126);
    g.lineTo(cx + Math.cos(a - b) * 74, cy + Math.sin(a - b) * 74);
    g.lineTo(cx + Math.cos(a + b) * 74, cy + Math.sin(a + b) * 74);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#ead6ac";
  g.beginPath();
  g.arc(cx, cy, 70, 0, Math.PI * 2);
  g.fill();
  // the rope ring and a rosette of short strokes round the heart
  g.strokeStyle = "#b88d4e";
  g.lineWidth = 4;
  for (let r = 0; r < 28; r++) {
    const a = (r / 28) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    g.lineTo(cx + Math.cos(a + 0.18) * 64, cy + Math.sin(a + 0.18) * 64);
    g.stroke();
  }
  g.fillStyle = "#14295a";
  g.beginPath();
  g.moveTo(cx, cy - 24);
  g.lineTo(cx + 24, cy + 17);
  g.lineTo(cx - 24, cy + 17);
  g.closePath();
  g.fill();
  g.fillStyle = "#ead6ac";
  g.beginPath();
  g.arc(cx, cy + 3, 6, 0, Math.PI * 2);
  g.fill();
});
mainSailT.wrapS = mainSailT.wrapT = THREE.ClampToEdgeWrapping;
/** the navy wave scroll painted on each bow */
const scrollT = tex(256, 96, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "#14295a";
  g.lineWidth = 7;
  g.lineCap = "round";
  [52, 128, 204].forEach((x, i) => {
    g.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 3.2, r = 30 * (1 - k / 46);
      const px = x + Math.cos(a + Math.PI) * r, py = 50 + Math.sin(a + Math.PI) * r * 0.8;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
    if (i < 2) {
      g.beginPath();
      g.moveTo(x + 30, 50);
      g.quadraticCurveTo(x + 52, 82, x + 76 - 30, 50);
      g.stroke();
    }
  });
});

/**
 * Nothing that stands outdoors is clean. Onto a finished texture this lays what weather leaves: rain streaks running
 * down from the top, damp and green creeping up from the foot, and blotches where a surface has faded unevenly.
 */
function age(t: THREE.CanvasTexture, o: { streak?: number; damp?: number; blot?: number; green?: boolean }) {
  const c = t.image as HTMLCanvasElement, g = c.getContext("2d")!, w = c.width, h = c.height;
  g.setTransform(1, 0, 0, 1, 0, 0); // a texture drawn scaled (the planks) is weathered in its own pixels, scaled below
  const k = w / 256 >= 2 && t === plankT ? 2 : 1;
  g.scale(k, k);
  const W = w / k, H = h / k;
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, r = 10 + rnd() * 34, y = rnd() * H, dark = rnd() > 0.45;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, dark ? `rgba(40,32,24,${0.16 * (o.blot ?? 1)})` : `rgba(255,248,232,${0.13 * (o.blot ?? 1)})`);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 22; i++) {
    const x = rnd() * W, len = H * (0.2 + rnd() * 0.6), wd = 3 + rnd() * 12, grd = g.createLinearGradient(0, 0, 0, len);
    grd.addColorStop(0, `rgba(36,30,24,${0.3 * (o.streak ?? 0)})`);
    grd.addColorStop(1, "rgba(36,30,24,0)");
    g.fillStyle = grd;
    g.fillRect(x, 0, wd, len);
  }
  if (o.damp) {
    const d = g.createLinearGradient(0, H * 0.62, 0, H);
    d.addColorStop(0, "rgba(0,0,0,0)");
    d.addColorStop(1, o.green ? `rgba(52,66,30,${o.damp})` : `rgba(44,36,28,${o.damp})`);
    g.fillStyle = d;
    g.fillRect(0, H * 0.62, W, H * 0.38);
  }
  t.needsUpdate = true;
}
age(brickT, { streak: 0.7, damp: 0.42, green: true });
age(parasT, { streak: 0.8, damp: 0.5, green: true });
age(plasterT, { streak: 0.5, damp: 0.34 });
age(thatchT, { streak: 0.3, blot: 1.3 });
age(tileT, { streak: 0.35, blot: 1.2, damp: 0.2, green: true });
age(plankT, { streak: 0.3, blot: 1.1 });
age(woodT, { streak: 0.3, blot: 0.9 });

type MatOpts = { color?: number; map?: THREE.Texture; rough?: number; metal?: number; side?: THREE.Side; emissive?: number; vertexColors?: boolean; /** how deep the texture's own relief reads; 0 for none */ bump?: number };
const std = (o: MatOpts) => new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, map: o.map ?? null, bumpMap: o.map && o.bump !== 0 ? o.map : null, bumpScale: o.bump ?? 1.1, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? 0x000000, vertexColors: o.vertexColors ?? false });
/** a light source that the bloom pass picks up */
export const glow = (r: number, g: number, b: number) => {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b) });
  m.userData.glow = true; // the world gives every small lamp a soft halo, so a distant bulb never shrinks below a pixel and winks
  return m;
};

const M = {
  brick: std({ map: rep(brickT, 2, 1), rough: 0.92 }),
  stone: std({ map: parasT, rough: 0.95 }),
  thatch: std({ map: rep(thatchT, 4, 1), rough: 1 }),
  wood: std({ map: woodT, rough: 0.8 }),
  darkWood: std({ map: woodT, color: 0x6b5a4e, rough: 0.75 }),
  teak: std({ map: rep(plankT, 4, 1), color: 0xb98a55, rough: 0.7, bump: 0.35 }),
  plaster: std({ map: plasterT, rough: 0.9 }),
  tile: std({ map: rep(tileT, 5, 2), rough: 0.85 }),
  white: std({ color: 0xf3efe6, rough: 0.6 }),
  iron: std({ color: 0x26302d, rough: 0.6, metal: 0.6 }),
  bronze: std({ color: 0xb08a4a, rough: 0.34, metal: 1 }),
  gold: std({ color: 0xd9b266, rough: 0.24, metal: 1 }),
  brass: std({ color: 0xc09a52, rough: 0.28, metal: 1 }),
  lacquer: std({ color: 0x7a1f14, rough: 0.35 }),
  teal: std({ color: 0x1f5c63, rough: 0.6 }),
  cream: std({ color: 0xfff2eb, rough: 0.9 }),
  terracotta: std({ color: 0xc67139, rough: 0.8 }),
  sage: std({ color: 0x7a8a5e, rough: 0.6, metal: 0.2 }),
  warm: glow(3.2, 2.1, 0.9),
};

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent?: THREE.Object3D) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent?.add(o);
  return o;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg);
const ball = (r: number, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a pole from p to q */
function spar(p: THREE.Vector3, q: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D, r2 = r) {
  const d = q.clone().sub(p);
  const o = mesh(cyl(r2, r, d.length(), 8), mat, 0, 0, 0, parent);
  o.position.copy(p).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
function lines(pairs: THREE.Vector3[], color: number, parent: THREE.Object3D) {
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pairs), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 }));
  parent.add(l);
  return l;
}
/** a four-sided roof tier: a square frustum with its flat faces to the compass */
function roofTier(top: number, bottom: number, h: number, mat: THREE.Material, y: number, parent: THREE.Object3D, zScale = 1) {
  const o = mesh(new THREE.CylinderGeometry(top * Math.SQRT2, bottom * Math.SQRT2, h, 4, 1), mat, 0, y + h / 2, 0, parent);
  o.rotation.y = Math.PI / 4;
  const wrap = new THREE.Group();
  wrap.scale.z = zScale;
  parent.add(wrap);
  wrap.add(o);
  return o;
}
/** a Balinese ceremonial umbrella */
function tedung(parent: THREE.Object3D, x: number, z: number, cloth: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  mesh(cyl(0.05, 0.06, 4.2, 8), M.darkWood, 0, 2.1, 0, g);
  mesh(new THREE.ConeGeometry(1.25, 0.55, 20, 1, true), std({ color: cloth, rough: 0.9, side: THREE.DoubleSide }), 0, 4.2, 0, g);
  mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.32, 20, 1, true), std({ color: 0xd9b266, rough: 0.7, side: THREE.DoubleSide }), 0, 3.78, 0, g);
  mesh(new THREE.ConeGeometry(0.07, 0.5, 8), M.gold, 0, 4.7, 0, g);
  return g;
}

/** kain poleng: the black and white check tied round what is held sacred */
const polengT = tex(64, 64, (g, w, h) => {
  const n = 4, c = w / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? "#f1ece0" : i % 2 ? "#17140f" : "#6f6a62"; // black, white, and the grey where they cross
      g.fillRect(i * c, j * c, c, c);
    }
  void h;
});
/** the cloth of an umbul-umbul: one colour, gold tumpal up both edges, the way the sail's foot is finished */
const umbulT = (ground: string) => {
  const t = tex(64, 512, (g, w, h) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 500, ["rgba(255,255,255,.07)", "rgba(0,0,0,.09)"], 2);
    g.fillStyle = "#d9b266";
    for (let y = 0; y < h; y += 26) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(15, y + 13);
      g.lineTo(0, y + 26);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(w, y);
      g.lineTo(w - 15, y + 13);
      g.lineTo(w, y + 26);
      g.closePath();
      g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
const UMBUL = { indigo: umbulT("#12325a"), terracotta: umbulT("#b65a2c"), pearl: umbulT("#efe6d2") };
const bamboo = std({ color: 0xb9a468, rough: 0.6 });
const penjorLeaf = std({ color: 0xe6d48a, rough: 0.8, side: THREE.DoubleSide }), penjorFoot = std({ map: rep(polengT.clone(), 3, 1), rough: 0.9 });
/** a bamboo pole bowing over at the top, as a tube along its curve. Returns the points along it. */
function bowedPole(parent: THREE.Object3D, h: number, lean: number, r: number) {
  const pts = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    return V(lean * Math.pow(t, 2.6), h * (t - 0.16 * Math.pow(t, 4)), 0);
  });
  const curve = new THREE.CatmullRomCurve3(pts);
  const m = mesh(new THREE.TubeGeometry(curve, 26, r, 7), bamboo, 0, 0, 0, parent);
  m.castShadow = true;
  return curve;
}
/** umbul-umbul: a tall festival banner, a long tapering cloth hung down the bow of its pole */
export function umbul(parent: THREE.Object3D, x: number, z: number, cloth: keyof typeof UMBUL, turn = 0, h = 8.4) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  parent.add(g);
  const curve = bowedPole(g, h, 1.9, 0.055);
  // the cloth follows the pole from near the tip down two thirds of it, widest in the middle of its run
  const N = 22, pos: number[] = [], uv: number[] = [], idx: number[] = [], p = V(0, 0, 0);
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 0.98 - t * 0.66, wd = 0.16 + 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t * 0.35);
    curve.getPoint(u, p);
    const wave = Math.sin(t * 9) * 0.12 * t;
    pos.push(p.x, p.y, p.z + 0.02, p.x + wd * 0.25, p.y - wd * 0.2, p.z + wd + wave);
    uv.push(0, 1 - t, 1, 1 - t);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(geo, std({ map: UMBUL[cloth], rough: 0.85, side: THREE.DoubleSide }), 0, 0, 0, g);
  return g;
}
/** penjor: the bamboo pole of Galungan, bowed under a hanging ornament of young palm leaf, its foot wrapped in poleng */
export function penjor(parent: THREE.Object3D, x: number, z: number, turn = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  parent.add(g);
  const curve = bowedPole(g, 10.5, 3.4, 0.07);
  const p = V(0, 0, 0);
  // every strip of leaf goes into one mesh: a penjor is many small pieces, and four of them should not cost two hundred draws
  const strips: THREE.BufferGeometry[] = [], o = new THREE.Object3D();
  const strip = (w: number, h: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    strips.push(new THREE.PlaneGeometry(w, h).applyMatrix4(o.matrix));
  };
  // tufts of pale leaf up the pole, thicker toward the bow
  for (let i = 0; i < 9; i++) {
    curve.getPoint(0.3 + i * 0.075, p);
    for (let k = 0; k < 4; k++) strip(0.07, 0.55 + i * 0.05, p.x, p.y - 0.2, p.z, 0.5, (k / 4) * Math.PI * 2 + i, 0.5);
  }
  // the sampian: a little lantern of plaited leaf hanging from the tip, and a fan of strips under it
  curve.getPoint(1, p);
  mesh(cyl(0.005, 0.005, 1.5, 4), M.darkWood, p.x, p.y - 0.75, p.z, g);
  mesh(new THREE.ConeGeometry(0.3, 0.5, 8, 1, true), penjorLeaf, p.x, p.y - 1.55, p.z, g);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    strip(0.06, 1.1, p.x + Math.cos(a) * 0.16, p.y - 2.3, p.z + Math.sin(a) * 0.16, (rnd() - 0.5) * 0.3, a, (rnd() - 0.5) * 0.3);
  }
  mesh(mergeGeometries(strips), penjorLeaf, 0, 0, 0, g);
  mesh(cyl(0.11, 0.11, 0.8, 10), penjorFoot, 0, 0.9, 0, g);
  return g;
}

// ---------- the pinisi ----------
const HULL_L = 28, HULL_B = 3.6;
const hullW = (u: number) => HULL_B * Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * u)), 0.6);
const hullTop = (u: number) => 2.4 + 2.2 * Math.pow(1 - u, 5) + 2.4 * Math.pow(u, 5); // a high, sweeping bow
const hullBottom = (u: number) => -2.2 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * u)), 0.5);
/** deck height at a point along the hull (x: -14 stern … +14 bow) */
export const deckY = (x: number) => hullTop((x + HULL_L / 2) / HULL_L) - 0.35;


/** A Bugis pinisi in the cruising style: a white hull with dark sheer stripes, a long two-storey teak deckhouse aft,
 *  two gaff-rigged masts with topsails and rope ladders, and a long bowsprit with its own walkway. Bow along +x. */
/** the cream of her topsides, in the linear colour the renderer works in: a painted white (about sRGB #ded6c4), not the
 *  near-pure white that 0.93 read as linear, which blew out to a glare in full sun */
export const HULL_CREAM = [0.73, 0.67, 0.55] as const;

export function buildPinisi() {
  const boat = new THREE.Group();
  // hull: U-shaped sections swept from stern to bow
  const U = 56, S = 22;
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  /** the hull's surface at a station u and a height up its side (0 keel … 1 sheer) */
  const hullAt = (u: number, up: number) => {
    const w = hullW(u), top = hullTop(u), bot = hullBottom(u);
    const phi = Math.acos(Math.pow(Math.max(0, 1 - up), 0.8));
    return V(-HULL_L / 2 + u * HULL_L + 1.6 * Math.pow(u, 7) * up - 1.1 * Math.pow(1 - u, 6) * up, bot + (top - bot) * up, w * Math.sin(phi) * (0.9 + 0.1 * up));
  };
  for (let i = 0; i <= U; i++) {
    const u = i / U, w = hullW(u), top = hullTop(u), bot = hullBottom(u);
    for (let j = 0; j <= S; j++) {
      const phi = -Math.PI / 2 + (Math.PI * j) / S;
      const up = 1 - Math.pow(Math.cos(phi), 1.25);
      const y = bot + (top - bot) * up;
      const x = -HULL_L / 2 + u * HULL_L + 1.6 * Math.pow(u, 7) * up - 1.1 * Math.pow(1 - u, 6) * up;
      pos.push(x, y, w * Math.sin(phi) * (0.9 + 0.1 * up));
      uv.push(u * 7, (j / S) * 3);
      // paint: red antifouling, a dark boot-top at the waterline, then white topsides with two dark sheer stripes
      const fromTop = top - y;
      // as in the film: a deep navy bottom up past the waterline, warm cream topsides, a navy line under the rail
      if (y < 0.44) col.push(0.06, 0.09, 0.17);
      else if (fromTop < 0.14) col.push(0.08, 0.13, 0.25);
      else col.push(...HULL_CREAM);
    }
  }
  for (let i = 0; i < U; i++)
    for (let j = 0; j < S; j++) {
      const k = i * (S + 1) + j;
      idx.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1);
    }
  // close the stern with a transom
  const sternC = pos.length / 3;
  pos.push(-HULL_L / 2 - 0.5, (hullTop(0) + hullBottom(0)) / 2 + 0.6, 0);
  uv.push(0, 1.5);
  col.push(...HULL_CREAM);
  for (let j = 0; j < S; j++) idx.push(sternC, j + 1, j);
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  hg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  hg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  hg.setIndex(idx);
  hg.computeVertexNormals();
  mesh(hg, std({ vertexColors: true, rough: 0.52, side: THREE.DoubleSide }), 0, 0, 0, boat);
  // two dark sheer stripes along each side, following the sheer from the transom to the stem: flat bands laid just
  // proud of the hull (the hull's own mesh is too coarse to paint bands this thin)
  const stripeM = std({ color: 0x14243c, rough: 0.4, side: THREE.DoubleSide });
  [[0.5, 0.24]].forEach(([drop, h]) =>
    [-1, 1].forEach((s) => {
      const p: number[] = [], ix: number[] = [], n = 60;
      for (let i = 0; i <= n; i++) {
        const u = 0.015 + (0.97 * i) / n, top = hullTop(u), bot = hullBottom(u);
        [drop, drop + h].forEach((d) => {
          const q = hullAt(u, (top - d - bot) / (top - bot));
          p.push(q.x, q.y, s * (q.z + 0.025));
        });
        if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      mesh(g, stripeM, 0, 0, 0, boat).castShadow = false;
    }),
  );
  // the navy boot band: laid as its own smooth strip so its top edge runs clean along the waterline
  [-1, 1].forEach((s) => {
    const p: number[] = [], ix: number[] = [], n = 60;
    for (let i = 0; i <= n; i++) {
      const u = 0.015 + (0.97 * i) / n, top = hullTop(u), bot = hullBottom(u);
      [0.2, 0.95].forEach((y) => {
        const q = hullAt(u, Math.max(0, Math.min(1, (y - bot) / (top - bot))));
        p.push(q.x, q.y, s * (q.z + 0.02));
      });
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    mesh(g, std({ color: 0x0f1a30, rough: 0.45, side: THREE.DoubleSide }), 0, 0, 0, boat).castShadow = false;
  });
  // the stem post in lacquered red, from the forefoot up to the rail, as in the film
  {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) pts.push(hullAt(0.998, 0.08 + (0.92 * k) / 12).setZ(0));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.16, 6), std({ color: 0x9a2a22, rough: 0.45 }), 0.05, 0, 0, boat);
  }
  // the navy wave scroll on each bow
  {
    const scM = new THREE.MeshStandardMaterial({ map: scrollT, transparent: true, roughness: 0.5, side: THREE.DoubleSide, depthWrite: false });
    [-1, 1].forEach((s) => {
      const u = 0.88, top = hullTop(u), bot = hullBottom(u), q = hullAt(u, (top - 0.75 - bot) / (top - bot)), q2 = hullAt(u + 0.03, (top - 0.75 - bot) / (top - bot));
      const m = mesh(new THREE.PlaneGeometry(4.2, 1.5), scM, q.x, q.y, s * (q.z + 0.06), boat);
      m.rotation.y = (s > 0 ? 0 : Math.PI) - s * Math.atan2(q2.z - q.z, q2.x - q.x);
      m.castShadow = false;
    });
  }
  // a row of portholes in the white band below the stripes, both sides
  const portM = std({ color: 0x18222a, rough: 0.15, metal: 0.5 }), rimM = std({ color: 0xc9b48a, rough: 0.35, metal: 0.6 });
  const portG = new THREE.CircleGeometry(0.15, 16), rimG = new THREE.RingGeometry(0.15, 0.21, 16);
  for (let x = -9.5; x <= 8; x += 1.25) {
    const u = (x + HULL_L / 2) / HULL_L, top = hullTop(u), bot = hullBottom(u), up = (top - 1.02 - bot) / (top - bot);
    [-1, 1].forEach((s) => {
      const p = hullAt(u, up);
      [portG, rimG].forEach((g, n) => {
        const m = mesh(g, n ? rimM : portM, p.x, p.y, s * (p.z + 0.03), boat);
        m.rotation.y = s > 0 ? 0 : Math.PI;
        m.castShadow = false;
      });
    });
  }

  // deck and rails, following the sheer
  const dp: number[] = [], du: number[] = [], di: number[] = [];
  const railL: THREE.Vector3[] = [], railR: THREE.Vector3[] = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U, x = -HULL_L / 2 + u * HULL_L, w = hullW(u) * 0.97, y = hullTop(u) - 0.35;
    dp.push(x, y, -w, x, y, w);
    // planks run straight fore and aft and the narrowing hull cuts them off, as on a real deck: v by true distance
    // across, not stretched edge to edge (that pinched the planks at bow and stern and kinked them at every triangle)
    du.push(u * 10, 0.5 - w / (2 * HULL_B), u * 10, 0.5 + w / (2 * HULL_B));
    const rx = x + 1.6 * Math.pow(u, 7) - 1.1 * Math.pow(1 - u, 6);
    railL.push(V(rx, hullTop(u) + 0.05, -hullW(u)));
    railR.push(V(rx, hullTop(u) + 0.05, hullW(u)));
    if (i < U) di.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3));
  dg.setAttribute("uv", new THREE.Float32BufferAttribute(du, 2));
  dg.setIndex(di);
  dg.computeVertexNormals();
  mesh(dg, std({ map: rep(plankT, 1, 8), color: 0xc49a66, rough: 0.75, side: THREE.DoubleSide, bump: 0.35 }), 0, 0, 0, boat);
  const redM = std({ color: 0x9a2a22, rough: 0.45 }); // lacquered red trim: the cap rail and the deckhouse rails
  [railL, railR].forEach((r) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r), 80, 0.13, 6), redM, 0, 0, 0, boat));
  // teak balusters along the bulwarks, forward of the deckhouse
  const balG = cyl(0.035, 0.035, 0.6, 6);
  for (let x = -2; x <= 12.5; x += 0.55) {
    const u = (x + HULL_L / 2) / HULL_L;
    [-1, 1].forEach((s) => mesh(balG, M.teak, x, hullTop(u) + 0.35, s * hullW(u) * 0.985, boat).castShadow = false);
  }
  [-1, 1].forEach((s) => {
    const r: THREE.Vector3[] = [];
    for (let x = -2; x <= 12.5; x += 0.5) {
      const u = (x + HULL_L / 2) / HULL_L;
      r.push(V(x, hullTop(u) + 0.68, s * hullW(u) * 0.985));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r), 40, 0.05, 5), M.teak, 0, 0, 0, boat);
  });

  // the deckhouse: two storeys of white walls and dark windows under teak decks, each deck railed with balusters,
  // and a sun deck on top with a canopy. Its plan follows the hull, which narrows towards the stern.
  const AFT = -12.9, FORE = -2.3;
  const plan = (x0: number, x1: number, k: number) => {
    const sh = new THREE.Shape(), n = 14;
    const half = (x: number) => hullW((x + HULL_L / 2) / HULL_L) * k;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      i ? sh.lineTo(x, half(x)) : sh.moveTo(x, half(x));
    }
    for (let i = n; i >= 0; i--) {
      const x = x0 + ((x1 - x0) * i) / n;
      sh.lineTo(x, -half(x));
    }
    return { sh, half };
  };
  const slab = (x0: number, x1: number, k: number, y: number, h: number, mat: THREE.Material) => {
    const { sh, half } = plan(x0, x1, k);
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    mesh(g, mat, 0, y, 0, boat);
    return half;
  };
  const wallM = std({ color: 0xdfd6c2, rough: 0.55 }), winM = std({ color: 0x1a2630, rough: 0.12, metal: 0.45, emissive: 0xffb262 }); // cabin lights: the world turns them up at dusk
  winM.emissiveIntensity = 0;
  const windows = (x0: number, x1: number, half: (x: number) => number, y: number, h: number) => {
    for (let x = x0 + 0.7; x < x1 - 0.5; x += 1.05)
      [-1, 1].forEach((s) => {
        const z = half(x), dz = half(x + 0.2) - half(x - 0.2);
        const w = mesh(box(0.78, h, 0.05), winM, x, y, s * (z + 0.02), boat);
        w.rotation.y = -s * Math.atan2(dz, 0.4);
        w.castShadow = false;
      });
  };
  const railAround = (x0: number, x1: number, half: (x: number) => number, y: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) pts.push(V(x0 + ((x1 - x0) * i) / 20, y, half(x0 + ((x1 - x0) * i) / 20)));
    for (let i = 20; i >= 0; i--) pts.push(V(x0 + ((x1 - x0) * i) / 20, y, -half(x0 + ((x1 - x0) * i) / 20)));
    pts.push(pts[0].clone());
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(a.distanceTo(b) / 0.5));
      for (let j = 0; j < n; j++) mesh(balG, redM, a.x + ((b.x - a.x) * j) / n, y + 0.3, a.z + ((b.z - a.z) * j) / n, boat).castShadow = false;
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 90, 0.055, 5, true), redM, 0, 0.62, 0, boat);
  };
  const base = deckY(FORE) - 0.2, L1 = deckY(AFT) + 2.05, L2 = L1 + 1.75;
  const h1 = slab(AFT, FORE, 0.86, base, L1 - base, wallM);
  windows(AFT, FORE, h1, L1 - 0.85, 0.8);
  const d1 = slab(AFT - 0.2, FORE + 0.3, 0.9, L1, 0.14, M.teak);
  railAround(AFT - 0.1, FORE + 0.2, (x) => d1(x) - 0.08, L1 + 0.14);
  const U2A = AFT + 0.5, U2F = -5.6;
  const h2 = slab(U2A, U2F, 0.74, L1 + 0.14, L2 - L1 - 0.14, wallM);
  windows(U2A, U2F, h2, L2 - 0.75, 0.75);
  const d2 = slab(U2A - 0.15, U2F + 0.15, 0.77, L2, 0.12, M.teak);
  railAround(U2A - 0.05, U2F + 0.05, (x) => d2(x) - 0.08, L2 + 0.12);
  // the canopy over the forward half of the sun deck, on four posts
  const cx0 = -9.2, cx1 = U2F + 0.1, cy = L2 + 2.2;
  [cx0 + 0.2, cx1 - 0.2].forEach((x) => [-1, 1].forEach((s) => mesh(cyl(0.05, 0.05, cy - L2, 6), M.teak, x, (cy + L2) / 2, s * (d2(x) - 0.2), boat)));
  slab(cx0, cx1, 0.8, cy, 0.08, std({ color: 0xece4d4, rough: 0.9, side: THREE.DoubleSide }));
  const cabinTop = L2 + 0.12;

  // cargo hatch and coiled rope on the foredeck
  mesh(box(3.2, 0.5, 2.6), M.teak, 2.4, deckY(2.4) + 0.25, 0, boat);
  mesh(box(3.4, 0.08, 2.8), M.darkWood, 2.4, deckY(2.4) + 0.54, 0, boat);
  const coil = mesh(new THREE.TorusGeometry(0.36, 0.08, 6, 18), std({ color: 0xcdb88f, rough: 1 }), 8.4, deckY(8.4) + 0.09, 1.1, boat);
  coil.rotation.x = Math.PI / 2;

  // masts with crosstrees, a long bowsprit with a railed walkway, gaffs and booms
  const spars = new THREE.Group();
  boat.add(spars);
  const fx = 5.5, mx = -3.6, FT = 27, MT = 24; // mast tops: the foremast is the taller, as on a pinisi
  const fDeck = deckY(fx), mDeck = deckY(mx);
  spar(V(fx, fDeck, 0), V(fx - 0.5, FT, 0), 0.32, M.wood, spars, 0.14);
  spar(V(mx, mDeck, 0), V(mx - 0.5, MT, 0), 0.29, M.wood, spars, 0.13);
  // the lower masts lacquered red, as in the film, up to the foot of each square sail
  const mastRed = std({ color: 0xb4422c, rough: 0.45 });
  spar(V(fx, fDeck, 0), V(fx - 0.15, 7.5, 0), 0.36, mastRed, spars, 0.34);
  spar(V(mx, mDeck, 0), V(mx - 0.25, 11.1, 0), 0.33, mastRed, spars, 0.3);
  [[fx - 0.42, 21.5, 1.7], [mx - 0.42, 19.5, 1.5]].forEach(([x, y, w]) => {
    spar(V(x, y, -w), V(x, y, w), 0.07, M.wood, spars);
    spar(V(x - 0.5, y + 0.05, 0), V(x + 0.6, y + 0.05, 0), 0.06, M.wood, spars);
  });
  const bow0 = V(13.2, hullTop(0.96) + 0.1, 0), bow1 = V(24.5, 7.4, 0);
  spar(bow0, bow1, 0.2, M.darkWood, spars, 0.1);
  const foreSailM = std({ map: foreSailT, rough: 0.95, side: THREE.DoubleSide }), mainSailM = std({ map: mainSailT, rough: 0.95, side: THREE.DoubleSide });
  const sails: THREE.Mesh[] = [];
  // two square sails, each bent to a red yard at its head and stretched to another at its foot, braced round 45° so
  // they fill from astern and read from either side. Built flat across the ship, bellied forward (+z before bracing).
  const yardM = std({ color: 0x9a2f22, rough: 0.5 });
  const square = (x: number, foot: number, head: number, half: number, belly: number, m: THREE.Material) => {
    const g = new THREE.Group();
    g.position.set(x, 0, 0);
    g.rotation.y = Math.PI / 2 - Math.PI / 4;
    boat.add(g);
    const n = 12, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const s = i / n, t = j / n, flare = 1 + 0.08 * (1 - t); // the foot a little wider than the head
        pos.push((s * 2 - 1) * half * flare, foot + (head - foot) * t, belly * Math.sin(Math.PI * s) * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)));
        uv.push(s, t);
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const k = i * (n + 1) + j;
        idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const sm = mesh(geo, m, 0, 0, 0, g);
    sails.push(sm);
    spar(V(-half * 1.06, head + 0.15, 0.1), V(half * 1.06, head + 0.15, 0.1), 0.16, yardM, g, 0.11);
    spar(V(-half * 1.13, foot - 0.1, 0.25), V(half * 1.13, foot - 0.1, 0.25), 0.13, yardM, g, 0.09);
    return g;
  };
  square(fx - 0.35, 7.6, 23.6, 8.6, 2.2, mainSailM);
  square(mx - 0.4, 11.2, 21.8, 6.8, 1.7, foreSailM);
  // standing rigging: stays, shrouds with their rope ladders (ratlines), the bobstay and a pennant
  const rig: THREE.Vector3[] = [
    V(fx - 0.5, FT, 0), bow1, V(fx - 0.5, FT, 0), V(mx - 0.5, MT, 0), V(mx - 0.5, MT, 0), V(-14, hullTop(0) + 0.2, 0),
    bow1, V(14.6, 0.9, 0),
  ];
  const shrouds = (x: number, top: number, u0: number, u1: number) =>
    [-1, 1].forEach((s) => {
      const T = V(x - 0.5, top, 0), A = V(x - 1, deckY(x) + 0.4, s * hullW(u0)), B = V(x + 1, deckY(x) + 0.4, s * hullW(u1));
      rig.push(T, A, T, B);
      for (let k = 0.05; k < 0.62; k += 0.035) rig.push(A.clone().lerp(T, k), B.clone().lerp(T, k));
    });
  shrouds(fx, FT - 1, 0.68, 0.72);
  shrouds(mx, MT - 1, 0.36, 0.4);
  lines(rig, 0x241a12, boat);
  // an orange pennant at each masthead
  const penG = new THREE.BufferGeometry().setFromPoints([V(0, 0.45, 0), V(0, -0.45, 0), V(1.8, 0, 0)]); // hoist on the pole, streaming aft once turned
  penG.computeVertexNormals();
  const penM = std({ color: 0xe0782e, rough: 0.9, side: THREE.DoubleSide });
  const flag = mesh(penG, penM, mx - 0.5, MT + 0.4, 0, boat), foreFlag = mesh(penG, penM, fx - 0.5, FT + 0.4, 0, boat);
  spar(V(mx - 0.5, MT, 0), V(mx - 0.5, MT + 1, 0), 0.05, M.wood, spars);
  spar(V(fx - 0.5, FT, 0), V(fx - 0.5, FT + 1, 0), 0.05, M.wood, spars);
  flag.rotation.y = foreFlag.rotation.y = Math.PI;

  // where the oil lamp stands: a small teak stand on the foredeck
  const lampAt = new THREE.Group();
  lampAt.position.set(10.6, deckY(10.6), 0);
  boat.add(lampAt);
  mesh(box(0.5, 0.55, 0.5), M.teak, 0, 0.275, 0, lampAt);
  mesh(box(0.62, 0.05, 0.62), M.darkWood, 0, 0.575, 0, lampAt);
  // where Pip stands as crew. Before sailing: curled up beside the lamp, on the side the first view looks from,
  // kept inside the narrowing bow. Under way: on the sun deck at the stern, the part the following camera sees.
  const bx = 10.95, pipBow = new THREE.Group();
  pipBow.position.set(bx, deckY(bx), Math.min(0.55, hullW((bx + HULL_L / 2) / HULL_L) - 0.45));
  const pipStern = new THREE.Group();
  pipStern.position.set(-11.4, cabinTop, 0);
  boat.add(pipBow, pipStern);

  boat.traverse((o) => {
    if (o instanceof THREE.Mesh && o.castShadow !== false && o.geometry !== balG) o.castShadow = true;
  });
  return { boat, sails, flag, foreFlag, lampAt, pipBow, pipStern, cabinGlass: winM };
}

// ---------- the pelita: a brass oil lamp with a living flame ----------
export function buildLamp() {
  const lamp = new THREE.Group();
  const prof = [[0, 0], [0.105, 0], [0.115, 0.012], [0.11, 0.028], [0.06, 0.045], [0.028, 0.07], [0.024, 0.15], [0.04, 0.165], [0.042, 0.18], [0.026, 0.195], [0.03, 0.22], [0.09, 0.245], [0.15, 0.285], [0.166, 0.318], [0.16, 0.326], [0.146, 0.31], [0.1, 0.285], [0, 0.278]].map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(prof, 48), M.brass, 0, 0, 0, lamp);
  // oil in the bowl, the spout and its wick
  const oil = mesh(new THREE.CircleGeometry(0.146, 32), new THREE.MeshPhysicalMaterial({ color: 0x3a2206, roughness: 0.05, metalness: 0, clearcoat: 1 }), 0, 0.304, 0, lamp);
  oil.rotation.x = -Math.PI / 2;
  const spout = mesh(new THREE.ConeGeometry(0.045, 0.16, 16), M.brass, 0.2, 0.312, 0, lamp);
  spout.rotation.z = -Math.PI / 2 + 0.25;
  spout.scale.z = 0.8;
  mesh(cyl(0.007, 0.009, 0.05, 6), std({ color: 0x1a1410, rough: 1 }), 0.262, 0.35, 0, lamp);
  // a ring handle and three small feet catch the light
  const ring = mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 20), M.brass, -0.2, 0.3, 0, lamp);
  ring.rotation.y = Math.PI / 2;
  for (let i = 0; i < 12; i++) mesh(ball(0.008, 8, 6), M.gold, Math.cos((i / 12) * Math.PI * 2) * 0.163, 0.3, Math.sin((i / 12) * Math.PI * 2) * 0.163, lamp);

  const flameM = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uLit: { value: 0 } },
    vertexShader: `
      uniform float uTime; uniform float uLit;
      varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 p = position;
        float h = p.y + 0.5;
        vH = h;
        p.xz *= mix(1.0, 0.06, pow(h, 1.7)) * (0.55 + 0.45 * sin(h * 3.14159));
        p.y = (h * (0.75 + 0.25 * uLit) - 0.5);
        p.x += (sin(uTime * 8.0 + h * 4.0) * 0.07 + sin(uTime * 13.7) * 0.03) * h * h;
        p.z += sin(uTime * 6.3 + h * 5.0) * 0.05 * h * h;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uLit;
      varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){
        float core = pow(max(dot(normalize(vN), normalize(vV)), 0.0), 1.6);
        vec3 col = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.86, 0.5), core);
        col = mix(col, vec3(1.0, 0.97, 0.86), smoothstep(0.55, 1.0, core) * smoothstep(0.9, 0.25, vH));
        col = mix(vec3(0.25, 0.45, 1.0), col, smoothstep(0.02, 0.24, vH));
        float a = core * smoothstep(1.0, 0.72, vH) * (0.9 + 0.1 * sin(uTime * 21.0));
        gl_FragColor = vec4(col * 3.2 * a * uLit, a * uLit);
      }`,
  });
  const flame = new THREE.Mesh(ball(0.5, 28, 24), flameM);
  flame.scale.set(0.085, 0.2, 0.085);
  flame.position.set(0.262, 0.465, 0);
  lamp.add(flame);
  // a soft halo, and the light the flame throws on the brass, the deck and the sails
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, "rgba(255,214,140,1)");
        r.addColorStop(0.25, "rgba(255,160,70,.45)");
        r.addColorStop(1, "rgba(255,120,40,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
      }),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    }),
  );
  halo.scale.setScalar(0.9);
  halo.position.copy(flame.position);
  lamp.add(halo);
  const light = new THREE.PointLight(0xffa24a, 0, 40, 1.6);
  light.position.set(0.262, 0.5, 0);
  lamp.add(light);
  return {
    lamp,
    /** lit: 0 dark … 1 burning */
    update(t: number, lit: number) {
      flameM.uniforms.uTime.value = t;
      flameM.uniforms.uLit.value = lit;
      const f = 0.86 + 0.09 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23.7);
      light.intensity = lit * f * 9;
      (halo.material as THREE.SpriteMaterial).opacity = lit * 0.5 * f;
    },
  };
}

// ---------- Marea Dvīpa ----------
let gateStone: ReturnType<typeof makeGateStone> | null = null;
/** the gate's stone materials. They start plain, in the stone's own colour, and take their carving when the worker
 *  that cuts it reports back, a second or so in: by then the boat is still far out. */
function makeGateStone() {
  const m = (color: number, rough: number) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const mats = { wall: m(0xa8a296, 0.9), plain: m(0xb4aea2, 0.85), frieze: m(0x9a958a, 0.9), panel: m(0xc4bdb0, 0.85), frame: m(0xa8a296, 0.9), band: m(0x56534d, 0.92) };
  const tex2 = (b: Baked, data: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataTexture(data, b.W, b.H, THREE.RGBAFormat);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  const apply = (baked: GateStone) => {
    (Object.keys(baked) as (keyof GateStone)[]).forEach((k) => {
      const b = baked[k], mat = mats[k];
      mat.map = tex2(b, b.col, true);
      mat.normalMap = tex2(b, b.nor, false);
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
    });
    // the cornice bands share the frieze's carving, kept dark: on Lempuyang the crowns are the blackest stone
    mats.band.map = mats.frieze.map;
    mats.band.normalMap = mats.frieze.normalMap;
    mats.band.color.set(0x7a766e);
    mats.band.needsUpdate = true;
  };
  try {
    const w = new Worker(new URL("./carving.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<GateStone>) => {
      apply(e.data);
      w.terminate();
    };
    w.postMessage(COARSE ? 512 : 1024);
  } catch {
    // no workers: the gate keeps its plain stone, which still reads from the water
  }
  return mats;
}
/** a box whose texture keeps to scale on every face: tile metres to a repeat. band: on the sides the texture's height
 *  spans the box's height exactly, as a cornice's frieze does. */
function stoneBox(w: number, h: number, d: number, tile = 1, band = false) {
  const g = box(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], ou = rnd(), ov = rnd();
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k, [a, b] = dims[f], side = f < 2 || f > 3;
      uv.setXY(i, uv.getX(i) * (a / tile) + ou, band && side ? uv.getY(i) : uv.getY(i) * (b / tile) + ov);
    }
  return g;
}
/** karang simbar: the upturned flame-leaf that stands on every corner and along every cornice, pierced at its eye */
let simbarGeo: THREE.BufferGeometry | null = null;
function simbar() {
  if (simbarGeo) return simbarGeo;
  const sh = new THREE.Shape();
  sh.moveTo(-0.22, 0);
  sh.bezierCurveTo(-0.36, 0.3, -0.04, 0.48, -0.14, 0.74);
  sh.bezierCurveTo(-0.2, 0.9, 0.04, 1.06, 0.22, 0.95);
  sh.bezierCurveTo(0.1, 0.9, 0.04, 0.8, 0.12, 0.66);
  sh.bezierCurveTo(0.3, 0.44, 0.32, 0.2, 0.22, 0);
  sh.closePath();
  const eye = new THREE.Path();
  eye.absellipse(0.0, 0.36, 0.06, 0.09, 0, Math.PI * 2, true, 0);
  sh.holes.push(eye);
  simbarGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, curveSegments: 7 }).translate(0, 0, -0.035);
  return simbarGeo;
}

/** candi bentar: a carved temple tower split clean in two, the two halves mirror images, their inner faces sheer and
 *  plain where the cut runs. Round it: a pavilion either side, spiky agave and bougainvillea, two great shade trees,
 *  and a still pool laid before the steps. The path runs along x, out to the water at +x. */
export function buildGate() {
  const g = new THREE.Group();
  gateStone ??= makeGateStone();
  const S = gateStone;
  // what the carving is cut in, after Pura Lempuyang's gate: pale paras weathered grey, the hooked crowns and the great
  // flame gone near black with mould and lichen
  const sooty = rockSurface(new THREE.MeshStandardMaterial({ color: 0x6a665e, roughness: 0.92 }), 0.35);
  const greyed = rockSurface(new THREE.MeshStandardMaterial({ color: 0x8c877c, roughness: 0.9 }), 0.5);
  mesh(box(9, 0.7, 19), M.stone, 0, 0.35, 0, g);
  for (let i = 0; i < 4; i++) [-1, 1].forEach((s) => mesh(box(0.5, 0.175, 2.6), M.stone, s * (4.75 + i * 0.5), 0.61 - i * 0.175, 0, g));
  // Each half after Pura Lempuyang's gate: a stack of tiers leaning on the sheer face of the cut, stepping down outward
  // in two wings to a low wall, every step crowned by a dark hooked curl. Built in metres (y up from the paving, z out
  // from the cut, x along the path), 10 m to the tip and 4 m out, scaled a little; the plan's depth comes from the
  // Benoa shop drawing, and the niche on the inner face from its Tampak B.
  const K = 1.2, C = 1.5;
  const charcoal = rockSurface(new THREE.MeshStandardMaterial({ color: 0x3f3d39, roughness: 0.95 }), 0.3); // the hooks, blackest of all
  const medal = mergeGeometries([
    new THREE.CylinderGeometry(0.17, 0.17, 0.08, 8).rotateX(Math.PI / 2),
    new THREE.CylinderGeometry(0.12, 0.135, 0.07, 8).rotateX(Math.PI / 2).translate(0, 0, 0.07),
    new THREE.SphereGeometry(0.075, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, 0.1),
  ])!;
  const place = (out: THREE.BufferGeometry[], geo: THREE.BufferGeometry, x: number, y: number, z: number, face: number, sx: number, sy = sx, lean = 0) =>
    out.push((geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, face, 0, "YXZ")), V(sx, sy, sx))));
  // the hooked curl: it rises waisted off the ledge, swells into a round head turned outward with a fin on its crown,
  // and is pierced at the eye of the curl. Drawn 1 high, outward along +z.
  const hookShape = new THREE.Shape();
  hookShape.moveTo(0, 0);
  hookShape.lineTo(0.62, 0);
  hookShape.bezierCurveTo(0.7, 0.2, 0.6, 0.36, 0.72, 0.5);
  hookShape.bezierCurveTo(0.95, 0.62, 0.98, 0.92, 0.72, 1.0);
  hookShape.bezierCurveTo(0.56, 1.05, 0.44, 0.98, 0.4, 0.9);
  hookShape.lineTo(0.3, 1.14);
  hookShape.bezierCurveTo(0.22, 1.0, 0.18, 0.88, 0.14, 0.78);
  hookShape.bezierCurveTo(0.08, 0.55, 0.12, 0.3, 0, 0);
  hookShape.closePath();
  const eye = new THREE.Path();
  eye.absellipse(0.64, 0.74, 0.09, 0.11, 0, Math.PI * 2, true, 0);
  hookShape.holes.push(eye);
  const hookGeo = new THREE.ExtrudeGeometry(hookShape, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.2).rotateY(-Math.PI / 2);
  [-1, 1].forEach((s) => {
    const h = new THREE.Group();
    h.position.set(0, 0.7, s * C);
    h.scale.set(K, K, K * s);
    g.add(h);
    const dark: THREE.BufferGeometry[] = [], ribs: THREE.BufferGeometry[] = [];
    // a box in the half, from z0 to z1 out from the cut; one that starts at the cut shows its sheer plain face there
    const piece = (mat: THREE.Material, dx: number, y0: number, y1: number, z0: number, z1: number, tile = 1, band = false) =>
      mesh(stoneBox(dx, y1 - y0, z1 - z0, tile, band), z0 <= 0 ? [mat, mat, mat, mat, mat, S.plain] : mat, 0, (y0 + y1) / 2, (z0 + z1) / 2, h);
    // a hook at each corner of a ledge, front and back, scaled to height sc; its curl carved as a rib on both faces
    const hooks = (hd: number, y: number, z: number, sc: number) =>
      [-1, 1].forEach((e) => {
        const x = e * (hd - 0.24);
        dark.push(hookGeo.clone().applyMatrix4(new THREE.Matrix4().compose(V(x, y, z - 0.62 * sc), new THREE.Quaternion(), V(1, sc, sc))));
        [-1, 1].forEach((f) => {
          const pts = Array.from({ length: 22 }, (_, i) => {
            const t = i / 21, r = 0.24 * sc * (1 - 0.7 * t), a = Math.PI * 0.6 - t * Math.PI * 1.9;
            return V(x + f * 0.26, y + 0.74 * sc + Math.sin(a) * r, z - 0.62 * sc + 0.64 * sc + Math.cos(a) * r);
          });
          ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035 * Math.max(1, sc), 6, false));
        });
      });
    // a cornice: a plain lip, a dark carved band with a row of studs below it, and a top lip
    const cornice = (hd: number, y: number, z0: number, z1: number, ht = 0.42) => {
      piece(S.wall, 2 * hd + 0.12, y, y + 0.06, z0, z1 + 0.06);
      piece(S.band, 2 * hd + 0.26, y + 0.06, y + ht - 0.08, z0, z1 + 0.13, 0.4, true);
      piece(S.band, 2 * hd + 0.36, y + ht - 0.08, y + ht, z0, z1 + 0.18, 0.4, true);
      [-1, 1].forEach((e) => {
        for (let z = z0 + 0.2; z < z1; z += 0.34) place(dark, medal, e * (hd + 0.14), y + 0.12, z, (e * Math.PI) / 2, 0.55);
      });
      return y + ht;
    };
    // the dark foot course that runs under everything, and the low wall stepping away from the gate
    piece(S.frieze, 2.7, 0, 0.32, 0, 4.0, 0.4, true);
    piece(S.plain, 0.7, 0.32, 1.6, 3.6, 5.0);
    piece(S.frieze, 0.82, 1.6, 1.85, 3.6, 5.06, 0.4, true);
    // the outer wing, the inner wing, then the shaft at the cut: [z0, z1, half-depth, body top, hook size]
    ([[2.9, 3.6, 0.8, 2.1, 0.62], [1.5, 2.9, 1.0, 3.2, 1.1]] as const).forEach(([z0, z1, hd, top, hk]) => {
      piece(S.plain, 2 * hd, 0.32, top, z0, z1);
      piece(S.frieze, 2 * hd + 0.08, 1.1, 1.28, z0, z1 + 0.04, 0.4, true);
      [-1, 1].forEach((e) => mesh(box(0.06, (top - 1.4) * 0.8, (z1 - z0) * 0.6), S.frame, e * (hd + 0.03), 1.32 + (top - 1.32) / 2, (z0 + z1) / 2, h));
      const y = cornice(hd, top, z0, z1);
      hooks(hd, y, z1 + 0.05, hk);
    });
    // the shaft and its tiers, each narrower and set back from the last, the last a blade-thin tip at the cut
    piece(S.plain, 2.5, 0.32, 4.8, 0, 1.5);
    piece(S.frieze, 2.58, 1.1, 1.28, 0, 1.54, 0.4, true);
    [-1, 1].forEach((e) => mesh(box(0.06, 3.1, 0.75), S.frame, e * 1.28, 1.4 + 1.55, 0.5, h)); // the carved strip up the face
    let y = cornice(1.25, 4.8, 0, 1.6, 0.8);
    hooks(1.25, y, 1.85, 1.0);
    const tiers = [[1.1, 1.55, 1.15, 0.9], [0.98, 1.38, 0.85, 0.78], [0.85, 1.18, 0.62, 0.62]];
    tiers.forEach(([hd, w, ht, hk], i) => {
      piece(S.plain, 2 * hd, y, y + ht, 0, w);
      // a little niche window in each tier's face
      [-1, 1].forEach((e) => {
        mesh(box(0.04, ht * 0.55, w * 0.32), sooty, e * (hd + 0.01), y + ht * 0.48, w * 0.45, h);
        mesh(box(0.08, 0.08, w * 0.42), S.frieze, e * (hd + 0.03), y + ht * 0.8, w * 0.45, h);
      });
      y = cornice(hd, y + ht, 0, w, 0.32);
      hooks(hd, y, w + 0.12, hk);
      if (i === 2) {
        // the crest: a last little hook either side, and the tip rising sheer from the cut
        hooks(0.55, y, 0.78, 0.5);
        piece(S.wall, 0.5, y, y + 0.9, 0, 0.3);
        piece(S.frieze, 0.6, y + 0.9, y + 1.05, 0, 0.36, 0.4, true);
        const tip = new THREE.Shape();
        tip.moveTo(0, 0);
        tip.lineTo(0.3, 0);
        tip.quadraticCurveTo(0.24, 0.35, 0, 0.75);
        tip.closePath();
        mesh(new THREE.ExtrudeGeometry(tip, { depth: 0.4, bevelEnabled: false }).translate(0, 0, -0.2).rotateY(-Math.PI / 2), sooty, 0, y + 1.05, 0, h);
      }
    });
    // the niche on the sheer inner face (Tampak B): a pale paras frame standing out into the passage, dark at its back,
    // with a little shrine on the sill: a lotus seat, a bell and a bud, where an offering can be set
    {
      const nz = -0.01, ny = 2.5;
      mesh(box(0.9, 1.6, 0.02), sooty, 0, ny + 0.8, nz, h);
      [-1, 1].forEach((e) => mesh(stoneBox(0.14, 1.66, 0.16, 0.5), S.wall, e * 0.52, ny + 0.83, -0.08, h));
      mesh(stoneBox(1.26, 0.22, 0.22, 0.4, true), S.frieze, 0, ny + 1.77, -0.11, h);
      mesh(stoneBox(1.34, 0.08, 0.26), S.wall, 0, ny + 1.92, -0.13, h);
      mesh(stoneBox(1.22, 0.14, 0.32, 0.4, true), S.frieze, 0, ny - 0.07, -0.16, h);
      const crownLeaf: THREE.BufferGeometry[] = [];
      place(crownLeaf, simbar(), 0, ny + 1.96, -0.13, Math.PI, 0.55);
      [-1, 1].forEach((e) => place(crownLeaf, simbar(), e * 0.56, ny + 1.96, -0.13, Math.PI + e * 0.5, 0.38, 0.38, 0.2));
      mesh(mergeGeometries(crownLeaf)!, sooty, 0, 0, 0, h);
      mesh(stoneBox(0.42, 0.14, 0.26), S.wall, 0, ny + 0.07, -0.16, h);
      const seat = new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.2, 0.06], [0.13, 0.12], [0.16, 0.2], [0.1, 0.24], [0.11, 0.3], [0, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 10);
      mesh(seat, greyed, 0, ny + 0.14, -0.16, h);
      const bell = new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.12, 0.08], [0.07, 0.3], [0.04, 0.42], [0, 0.46]].map(([a, b]) => new THREE.Vector2(a, b)), 10);
      mesh(bell, sooty, 0, ny + 0.44, -0.16, h);
    }
    mesh(mergeGeometries(dark)!, charcoal, 0, 0, 0, h);
    mesh(mergeGeometries(ribs)!, charcoal, 0, 0, 0, h);
  });
  // the fabric and the janur: the ceremonial umbrellas, the penjor bowing
  // over the way down to the water, and the umbul-umbul banners
  tedung(g, 3.2, 3.0, 0xf4eee3);
  tedung(g, 3.2, -3.0, 0xf4eee3);
  [-1, 1].forEach((s) => {
    penjor(g, 13.4, s * 4.6, s > 0 ? -0.5 : 0.5);
    umbul(g, 8.2, s * 11, s > 0 ? "indigo" : "terracotta", Math.PI / 2 - 0.3 * s);
  });

  // a pavilion either side: a stone plinth, four posts and a tiled roof
  const roofM = std({ map: rep(tileT, 5, 2), color: 0x8e8580, rough: 0.85 });
  [-1, 1].forEach((s) => {
    const b = new THREE.Group();
    b.position.set(3.4, 0, s * 9);
    g.add(b);
    mesh(stoneBox(3.6, 0.9, 3.6), S.wall, 0, 0.45, 0, b);
    [-1, 1].forEach((a) => [-1, 1].forEach((c) => mesh(cyl(0.1, 0.12, 2.1, 8), M.darkWood, a * 1.4, 0.9 + 1.05, c * 1.4, b)));
    mesh(box(3.2, 0.14, 3.2), M.darkWood, 0, 3.0, 0, b);
    roofTier(0.35, 2.35, 1.5, roofM, 3.05, b);
    mesh(new THREE.ConeGeometry(0.12, 0.5, 6), M.darkWood, 0, 4.8, 0, b);
  });

  // planting: spiky yellow agave in stone pots either side of the steps, bougainvillea in flower about the wings
  const spikes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, tilt = 0.25 + (i % 5) * 0.2, len = 1.1 + (i % 3) * 0.25;
    spikes.push(new THREE.ConeGeometry(0.06, len, 3).translate(0, len / 2, 0).rotateZ(tilt).rotateY(a));
  }
  const agave = mergeGeometries(spikes)!, agaveM = std({ color: 0xcfd264, rough: 0.6 });
  [[5.7, 2.9], [5.7, -2.9], [-5.4, 3.1], [-5.4, -3.1]].forEach(([x, z]) => {
    mesh(cyl(0.42, 0.32, 0.7, 10), M.stone, x, 0.35, z, g);
    const a = mesh(agave, agaveM, x, 0.66, z, g);
    a.scale.setScalar(1.7);
    a.castShadow = false;
  });
  const leafM = std({ color: 0x3f6a2c, rough: 0.9 }), bloomM = std({ color: 0xe2576f, rough: 0.7 }), bloomG = ball(0.13, 6, 4);
  [[5.1, 4.9], [5.1, -4.9], [3.6, 6.2], [3.6, -6.2], [-4.2, 5.4], [-4.2, -5.4]].forEach(([x, z], j) => {
    const k = 1.35;
    mesh(ball(0.85, 10, 8), leafM, x, 0.6 * k, z, g).scale.set(1.2 * k, 0.85 * k, k);
    const pts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 70; i++) {
      // spread evenly over the dome of the bush: a golden-angle spiral, from its crown down to its sides
      const a = i * 2.39996 + j, e = Math.asin(1 - (i + 0.5) / 70 * 0.92);
      pts.push(bloomG.clone().translate(Math.cos(a) * Math.cos(e) * 0.98 * 1.2 * k, (0.6 + Math.sin(e) * 0.72) * k, Math.sin(a) * Math.cos(e) * 0.88 * k));
    }
    mesh(mergeGeometries(pts)!, bloomM, x, 0, z, g).castShadow = false;
  });
  // two great shade trees standing behind the pavilions, framing the gate as the banyans do
  const big = new THREE.Group();
  big.scale.setScalar(1.7);
  g.add(big);
  big.add(buildTrees([{ x: -5.2 / 1.7, z: 12.6 / 1.7, y: 0, r: 0.31 }, { x: -5.2 / 1.7, z: -12.6 / 1.7, y: 0, r: 0.77 }], true));

  // a still pool laid before the steps, so the gate stands in it twice over
  mesh(box(6.4, 0.3, 6.8), M.stone, 9.6, 0.15, 0, g);
  // a true mirror, kept small: it draws the world a second time only while it is on screen
  const pool = new Reflector(new THREE.PlaneGeometry(5.8, 6.2), { textureWidth: 512, textureHeight: 512, color: 0x7f949c, clipBias: 0.003 });
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(9.6, 0.31, 0);
  g.add(pool);
  // stone lamps down either side of the pool to the water: they light in pairs, from the gate outward, when someone comes
  const lamps = [0, 1, 2, 3].map((i) => {
    const m = glow(3.2, 2.1, 0.9);
    [-1, 1].forEach((s) => {
      mesh(box(0.4, 0.9, 0.4), M.stone, 7.0 + i * 1.7, 0.45, s * 4.0, g);
      mesh(ball(0.17), m, 7.0 + i * 1.7, 1.08, s * 4.0, g).castShadow = false;
    });
    return m;
  });
  return { group: g, lamps };
}

/** the studio's mark made solid: a meru, five roofs of black ijuk thatch over a brick shrine. It faces +x. */
export function buildPavilion() {
  const g = new THREE.Group();
  mesh(box(16, 1, 16), M.stone, 0, 0.5, 0, g);
  mesh(box(13.4, 1, 13.4), M.brick, 0, 1.5, 0, g);
  mesh(box(13.9, 0.3, 13.9), M.stone, 0, 2.15, 0, g);
  for (let i = 0; i < 7; i++) mesh(box(0.55, 0.33, 4), M.stone, 7.2 + i * 0.55, 2.13 - i * 0.33, 0, g);
  // festival banners at the foot of the steps and the back corners, and a penjor either side of the way up
  umbul(g, 9.4, 4.2, "pearl", Math.PI / 2 - 0.2);
  umbul(g, 9.4, -4.2, "pearl", Math.PI / 2 + 0.2);
  umbul(g, -8.6, 8.6, "indigo", 0.6);
  umbul(g, -8.6, -8.6, "terracotta", -0.6);
  penjor(g, 12.6, 3.2, -0.4);
  penjor(g, 12.6, -3.2, 0.4);
  const y0 = 2.3;
  mesh(box(5.2, 4.2, 5.2), M.brick, 0, y0 + 2.1, 0, g);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => mesh(box(0.7, 4.3, 0.7), M.stone, a * 2.6, y0 + 2.15, b * 2.6, g)));
  // carved doors, gilded
  mesh(box(0.2, 3.1, 2.1), M.stone, 2.66, y0 + 1.55, 0, g);
  [-1, 1].forEach((s) => mesh(box(0.14, 2.7, 0.8), M.lacquer, 2.78, y0 + 1.4, s * 0.42, g));
  [-1, 1].forEach((s) => mesh(box(0.05, 2.3, 0.5), M.gold, 2.87, y0 + 1.4, s * 0.42, g));
  mesh(box(0.3, 0.5, 2.6), M.gold, 2.7, y0 + 3.4, 0, g);
  // the colonnade
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12, r = 5.6;
    const px = Math.max(-5.2, Math.min(5.2, Math.cos(a) * r * 1.3)), pz = Math.max(-5.2, Math.min(5.2, Math.sin(a) * r * 1.3));
    mesh(cyl(0.17, 0.2, 4.3, 10), M.darkWood, px, y0 + 2.15, pz, g);
    mesh(box(0.5, 0.3, 0.5), M.stone, px, y0 + 0.15, pz, g);
    mesh(box(0.45, 0.16, 0.45), M.gold, px, y0 + 4.22, pz, g);
  }
  let y = y0 + 4.3;
  for (let i = 0; i < 5; i++) {
    const r = 7.6 - i * 1.3;
    mesh(box(r * 2 + 0.2, 0.22, r * 2 + 0.2), M.lacquer, 0, y + 0.02, 0, g);
    roofTier(r * 0.42, r, 1.75, M.thatch, y + 0.1, g);
    mesh(box(r * 0.8, 0.95, r * 0.8), i % 2 ? M.lacquer : M.darkWood, 0, y + 2.25, 0, g);
    y += 2.7;
  }
  mesh(new THREE.ConeGeometry(0.5, 1.5, 8), M.gold, 0, y + 0.35, 0, g);
  mesh(ball(0.3), M.gold, 0, y + 1.25, 0, g);
  mesh(new THREE.ConeGeometry(0.12, 0.9, 8), M.gold, 0, y + 1.9, 0, g);
  tedung(g, 8.3, 3.2, 0xe0c27e);
  tedung(g, 8.3, -3.2, 0xe0c27e);
  // lamps by the steps
  const lampM = glow(3.2, 2.1, 0.9);
  const lamps = [-1, 1].map((s) => {
    mesh(box(0.5, 1.3, 0.5), M.stone, 9.4, 2.3 - 1.6 + 0.65, s * 2.6, g);
    return mesh(ball(0.2), lampM, 9.4, 1.6, s * 2.6, g);
  });
  lamps.forEach((l) => (l.castShadow = false));
  return { group: g, lampM };
}

// ---------- Gong Perdamaian and Tugu Perdamaian: the peace gong and the peace monument on the hill above Palu ----------
/** grey pavers laid in a running bond, as on the monument's plaza */
const paverT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#8f8d87";
  g.fillRect(0, 0, w, h);
  for (let r = 0; r < 16; r++)
    for (let c = -1; c < 9; c++) {
      const v = 168 + rnd() * 26;
      g.fillStyle = `rgb(${v},${v - 1},${v - 5})`;
      g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14);
    }
});
/** light grey stone cladding, laid in thin courses */
const claddingT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#b9b6ae";
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 10)
    for (let x = (y / 10) % 2 ? -20 : 0; x < w; x += 40 + rnd() * 30) {
      const v = 170 + rnd() * 30;
      g.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
      g.fillRect(x + 1, y + 1, 38 + rnd() * 20, 8);
    }
});
/** black glazed tiles */
const blackTileT = tex(128, 128, (g, w, h) => {
  g.fillStyle = "#121212";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j++) {
      const v = 26 + rnd() * 22;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(i * 32 + 1, j * 16 + 1, 30, 14);
    }
});
/** Merah Putih: red over white */
const merahPutihT = tex(64, 32, (g, w, h) => {
  g.fillStyle = "#ce1126";
  g.fillRect(0, 0, w, h / 2);
  g.fillStyle = "#f8f8f6";
  g.fillRect(0, h / 2, w, h / 2);
});
/** a white figure: a draped body and a head, as the carved statues by the steps and in the niche */
function statue(parent: THREE.Object3D, x: number, y: number, z: number, k = 1, turn = 0) {
  const m = std({ color: 0xeeebe4, rough: 0.5 });
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.rotation.y = turn;
  s.scale.setScalar(k);
  parent.add(s);
  mesh(new THREE.LatheGeometry([[0.26, 0], [0.24, 0.45], [0.15, 0.88], [0.2, 1.08], [0.11, 1.22], [0, 1.26]].map(([r, yy]) => new THREE.Vector2(r, yy)), 12), m, 0, 0, 0, s);
  mesh(ball(0.13, 12, 10), m, 0, 1.38, 0, s);
  [-1, 1].forEach((e) => {
    const a = mesh(cyl(0.05, 0.05, 0.55, 6), m, 0.08, 0.92, e * 0.2, s);
    a.rotation.x = e * 0.35;
  });
  return s;
}
/** a spiky plant: agave (yellow-green) or red cordyline, as planted round the monument */
function spiky(parent: THREE.Object3D, x: number, y: number, z: number, color: number, k = 1, n = 26) {
  const sp: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const tilt = 0.2 + (i % 5) * 0.2, len = 1 + (i % 3) * 0.25;
    sp.push(new THREE.ConeGeometry(0.07, len, 3).translate(0, len / 2, 0).rotateZ(tilt).rotateY(i * 2.4));
  }
  const o = mesh(mergeGeometries(sp)!, std({ color, rough: 0.6 }), x, y, z, parent);
  o.scale.setScalar(k);
  o.castShadow = false;
  return o;
}
/** bougainvillea in flower: a green dome scattered evenly with pink */
function bougainvillea(parent: THREE.Object3D, x: number, y: number, z: number, k = 1, bloom = 0xe2577f) {
  mesh(ball(0.85, 10, 8), std({ color: 0x3f6a2c, rough: 0.9 }), x, y + 0.6 * k, z, parent).scale.set(1.2 * k, 0.85 * k, k);
  const pts: THREE.BufferGeometry[] = [], b = ball(0.13, 6, 4);
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996 + x, e = Math.asin(1 - ((i + 0.5) / 70) * 0.92);
    pts.push(b.clone().translate(Math.cos(a) * Math.cos(e) * 1.18 * k, (0.6 + Math.sin(e) * 0.72) * k, Math.sin(a) * Math.cos(e) * 0.88 * k));
  }
  mesh(mergeGeometries(pts)!, std({ color: bloom, rough: 0.7 }), x, y, z, parent).castShadow = false;
}

/** Gong Perdamaian, the peace gong above Palu, where the Media Lab lives, with Tugu Perdamaian. On a paved hilltop plaza: a raised
 *  platform of black and grey stone with red railings, climbed by steps lined with white statues, its front wall
 *  holding a white figure in an orange-framed niche. On it, under a dark tiled roof with a gold finial, Gong
 *  Perdamaian hangs in a gilded arch, with the seven kettles of the gamelan set before it. Across the plaza stands
 *  Tugu Perdamaian, the monument itself: a white tower of two balconied storeys and a slender column crowned in gold. Faces +x. */
export function buildBale() {
  const g = new THREE.Group();
  const y0 = 0.3;
  const plaza = mesh(cyl(11.6, 11.8, 0.3, 40), std({ map: rep(paverT, 6, 6), rough: 0.85 }), 0, 0.15, 0, g);
  plaza.receiveShadow = true;
  const black = std({ map: blackTileT, rough: 0.35 }), clad = std({ map: rep(claddingT, 2, 1), rough: 0.9 });
  const yellow = std({ color: 0xd9b23c, rough: 0.5, metal: 0.3 }), red = std({ color: 0x7a2a22, rough: 0.55, metal: 0.25 });
  const lamps: THREE.MeshBasicMaterial[] = [];

  // the platform: grey stone walls, black pillars with gold caps and lanterns, a niche framed in orange
  const PX = 1.0, PZ = -2.0, PD = 5.6, PW = 8.4, PH = 3.0, front = PX + PD / 2;
  mesh(box(PD, PH, PW), clad, PX, y0 + PH / 2, PZ, g);
  mesh(box(PD + 0.9, 0.55, PW + 0.9), black, PX, y0 + 0.27, PZ, g);
  mesh(box(PD + 0.7, 0.24, PW + 0.7), std({ color: 0xd6d3cc, rough: 0.7 }), PX, y0 + PH + 0.12, PZ, g);
  mesh(box(PD + 0.74, 0.2, PW + 0.74), yellow, PX, y0 + PH - 0.08, PZ, g);
  const lanternM = glow(3.4, 1.7, 0.6);
  lamps.push(lanternM);
  [-3.7, -1.35, 1.35, 3.7].forEach((dz) => {
    const z = PZ + dz;
    mesh(box(0.7, PH - 0.55, 0.7), black, front + 0.12, y0 + 0.55 + (PH - 0.55) / 2, z, g);
    mesh(box(0.86, 0.22, 0.86), yellow, front + 0.12, y0 + PH - 0.35, z, g);
    mesh(box(0.86, 0.2, 0.86), yellow, front + 0.12, y0 + 0.65, z, g);
    mesh(box(0.06, 0.4, 0.3), lanternM, front + 0.5, y0 + 2.0, z, g).castShadow = false;
  });
  mesh(box(0.14, 2.3, 2.3), std({ color: 0xe0571f, rough: 0.6 }), front + 0.02, y0 + 1.75, PZ, g);
  mesh(box(0.16, 1.95, 1.95), black, front + 0.04, y0 + 1.75, PZ, g);
  mesh(box(0.9, 0.45, 2.4), clad, front + 0.5, y0 + 0.77, PZ, g);
  mesh(box(0.5, 0.35, 0.5), yellow, front + 0.5, y0 + 1.17, PZ, g);
  statue(g, front + 0.5, y0 + 1.34, PZ, 1.05, 0);
  spiky(g, front + 0.55, y0 + 1.0, PZ - 0.85, 0x4f7a34, 0.45);
  spiky(g, front + 0.55, y0 + 1.0, PZ + 0.85, 0x4f7a34, 0.45);
  // red cordyline in the beds along the front
  [-4.6, -3.0, 3.0, 4.6].forEach((dz, i) => spiky(g, front + 1.0, y0, PZ + dz, i % 2 ? 0x8e1f33 : 0xa8283c, 0.75));

  // the steps up from the -z end, lined with white statues
  const steps = 9, rise = PH / steps, run = 0.44, SX = PX - 0.6, SW = 2.8, z0 = PZ - PW / 2;
  for (let i = 0; i < steps; i++) mesh(box(SW, rise * (i + 1), run), black, SX, y0 + (rise * (i + 1)) / 2, z0 - (steps - i - 0.5) * run, g);
  [-1, 1].forEach((s) => {
    mesh(box(0.5, PH, steps * run), black, SX + s * (SW / 2 + 0.25), y0 + PH / 2 - 0.4, z0 - (steps * run) / 2, g).scale.y = 0.75;
    [1, 4, 7].forEach((i) => statue(g, SX + s * (SW / 2 + 0.25), y0 + rise * (steps - i) * 0.75 + 0.2, z0 - (i + 0.5) * run, 0.55, s > 0 ? Math.PI : 0));
  });
  spiky(g, SX - 2.4, y0, z0 - steps * run - 0.4, 0xc9cf5a, 1.0); // an agave in its pot at the foot
  mesh(cyl(0.42, 0.32, 0.7, 10), M.stone, SX - 2.4, y0 + 0.35, z0 - steps * run - 0.4, g);

  // red railings round the top, open where the steps arrive
  const top = y0 + PH + 0.24;
  const railM = cutout(rep(railT, 1, 1));
  railM.color.setHex(0x8a3a2c);
  const railRun = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax), n = Math.max(1, Math.round(l / 1.3));
    const m = railM.clone();
    m.map = rep(railT, n, 1);
    const p = mesh(new THREE.PlaneGeometry(l, 0.85), m, (ax + bx) / 2, top + 0.5, (az + bz) / 2, g);
    p.rotation.y = -ang;
    p.castShadow = false;
    const r = mesh(box(l + 0.1, 0.09, 0.12), red, (ax + bx) / 2, top + 0.98, (az + bz) / 2, g);
    r.rotation.y = -ang;
    const posts = Math.max(1, Math.round(l / 1.6));
    for (let k = 0; k <= posts; k++) mesh(box(0.12, 1.05, 0.12), red, ax + ((bx - ax) * k) / posts, top + 0.52, az + ((bz - az) * k) / posts, g);
  };
  const x0 = PX - PD / 2 + 0.1, x1 = PX + PD / 2 - 0.1, za = PZ - PW / 2 + 0.1, zb = PZ + PW / 2 - 0.1;
  railRun(x0, zb, x1, zb);
  railRun(x1, za, x1, zb);
  railRun(x0, za, x0, zb);
  railRun(x0, za, SX - SW / 2, za);
  railRun(SX + SW / 2, za, x1, za);

  // the pavilion: a dark dais, four black columns with gold, the gong in its gilded arch, a dark tiled roof
  const CX = PX - 0.5, CZ = PZ, cH = 3.3, half = 1.9;
  mesh(box(4.6, 0.22, 4.6), black, CX, top + 0.11, CZ, g);
  mesh(box(4.1, 0.22, 4.1), black, CX, top + 0.33, CZ, g);
  const base = top + 0.44;
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => {
    const x = CX + a * half, z = CZ + b * half;
    mesh(box(0.42, cH, 0.42), black, x, base + cH / 2, z, g);
    mesh(box(0.62, 0.5, 0.62), M.gold, x, base + 0.25, z, g);
    mesh(box(0.6, 0.4, 0.6), M.gold, x, base + cH - 0.2, z, g);
  }));
  [-1, 1].forEach((s) => {
    mesh(box(2 * half + 0.6, 0.32, 0.3), black, CX, base + cH + 0.16, CZ + s * half, g);
    mesh(box(0.3, 0.32, 2 * half + 0.6), black, CX + s * half, base + cH + 0.16, CZ, g);
  });
  // Gong Perdamaian, in a gilded carved arch, hung on red ribbons
  const archR = 1.5;
  const arch = mesh(new THREE.TorusGeometry(archR, 0.17, 8, 28, Math.PI), M.gold, CX, base + 1.55, CZ, g);
  arch.rotation.y = Math.PI / 2;
  [-1, 1].forEach((s) => mesh(box(0.3, 1.55, 0.36), M.gold, CX, base + 0.78, CZ + s * archR, g));
  const gongM = std({ color: 0xb08a3a, rough: 0.32, metal: 1 });
  const gong = mesh(cyl(1.05, 1.05, 0.14, 44), gongM, CX + 0.05, base + 1.7, CZ, g);
  gong.rotation.z = Math.PI / 2;
  [0.95, 0.66, 0.4].forEach((r) => (mesh(new THREE.TorusGeometry(r, 0.035, 6, 40), M.gold, 0, -0.08, 0, gong).rotation.x = Math.PI / 2));
  mesh(ball(0.2, 14, 10), M.gold, 0, -0.1, 0, gong).scale.y = 0.6;
  [-1, 1].forEach((s) => mesh(box(0.05, 0.62, 0.08), std({ color: 0xc41e2a, rough: 0.8 }), CX + 0.05, base + 3.0, CZ + s * 0.5, g));
  // the kakula: seven bossed kettles on a lacquered frame before the gong, the instrument the Media Lab scores for
  const KX = CX + 1.25, ky = base + 0.35;
  mesh(box(0.7, 0.36, 3.2), M.lacquer, KX, ky, CZ, g);
  mesh(box(0.74, 0.05, 3.25), M.gold, KX, ky + 0.2, CZ, g);
  const kettles: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const m = std({ color: 0xb08a4a, rough: 0.3, metal: 1 });
    const k = mesh(ball(0.19, 16, 12), m, KX, ky + 0.3, CZ - 1.3 + i * 0.433, g);
    k.scale.y = 0.55;
    mesh(ball(0.06, 10, 8), m, 0, 0.17, 0, k);
    kettles.push(k);
  }
  // the roof: a gold fascia under dark tiles, upturned gold corners, a tall gold finial
  const ry = base + cH + 0.32;
  [-1, 1].forEach((s) => {
    mesh(box(5.6, 0.36, 0.12), M.gold, CX, ry + 0.18, CZ + s * 2.75, g);
    mesh(box(0.12, 0.36, 5.6), M.gold, CX + s * 2.75, ry + 0.18, CZ, g);
    mesh(box(5.62, 0.06, 0.13), std({ color: 0x2f5d47, rough: 0.6 }), CX, ry + 0.05, CZ + s * 2.76, g);
    mesh(box(0.13, 0.06, 5.62), std({ color: 0x2f5d47, rough: 0.6 }), CX + s * 2.76, ry + 0.05, CZ, g);
  });
  const roof = new THREE.Group();
  roof.position.set(CX, 0, CZ);
  g.add(roof);
  roofTier(0.35, 3.1, 1.9, std({ map: rep(tileT, 5, 2), color: 0x4e4c4a, rough: 0.8 }), ry + 0.3, roof);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => {
    const o = mesh(new THREE.ConeGeometry(0.16, 0.9, 5), M.gold, CX + a * 3.0, ry + 0.75, CZ + b * 3.0, g);
    o.rotation.set(b * 0.6, 0, -a * 0.6);
  }));
  mesh(ball(0.22, 12, 10), M.gold, CX, ry + 2.3, CZ, g);
  mesh(new THREE.ConeGeometry(0.22, 1.2, 8), M.gold, CX, ry + 3.0, CZ, g);

  // Tugu Perdamaian: a white tower of two balconied storeys, lamps at every post, and a slender column crowned in gold
  const TX = -4.4, TZ = 5.8, white = std({ map: plasterT, rough: 0.6 });
  const towerGlass = new THREE.MeshStandardMaterial({ color: 0x1c2833, roughness: 0.15, metalness: 0.4, emissive: 0xffc27a, emissiveIntensity: 0 });
  const storey = (w: number, h: number, y: number, n: number) => {
    mesh(box(w, h, w), white, TX, y + h / 2, TZ, g);
    for (let i = 0; i < n; i++)
      [0, 1, 2, 3].forEach((f) => {
        const a = (f * Math.PI) / 2, off = -w / 2 + (w / n) * (i + 0.5);
        const wnd = mesh(box(0.05, h * 0.5, (w / n) * 0.48), towerGlass, TX + Math.cos(a) * (w / 2 + 0.02) - Math.sin(a) * 0, y + h * 0.55, TZ + Math.sin(a) * (w / 2 + 0.02), g);
        wnd.rotation.y = -a;
        wnd.position.x += Math.sin(a) * off;
        wnd.position.z += Math.cos(a) * off;
        wnd.castShadow = false;
      });
    mesh(box(w + 0.3, 0.22, w + 0.3), white, TX, y + h + 0.11, TZ, g);
  };
  const balcony = (w: number, y: number, globe: THREE.MeshBasicMaterial) => {
    mesh(box(w, 0.2, w), white, TX, y + 0.1, TZ, g);
    const hw = w / 2 - 0.05;
    const c: [number, number][] = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]];
    c.forEach(([ax, az], i) => {
      const [bx, bz] = c[(i + 1) % 4];
      const l = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
      const m = railM.clone();
      m.map = rep(railT, Math.round(l / 1.2), 1);
      const p = mesh(new THREE.PlaneGeometry(l, 0.75), m, TX + (ax + bx) / 2, y + 0.58, TZ + (az + bz) / 2, g);
      p.rotation.y = -ang;
      p.castShadow = false;
      const r = mesh(box(l, 0.08, 0.1), red, TX + (ax + bx) / 2, y + 0.98, TZ + (az + bz) / 2, g);
      r.rotation.y = -ang;
      for (let k = 0; k < 3; k++) {
        const x = TX + ax + ((bx - ax) * k) / 3, z = TZ + az + ((bz - az) * k) / 3;
        mesh(cyl(0.05, 0.06, 1.2, 6), red, x, y + 0.8, z, g);
        mesh(ball(0.16, 10, 8), globe, x, y + 1.5, z, g).castShadow = false;
      }
    });
  };
  const orange = glow(3.4, 2.0, 0.8), pale = glow(3.2, 3.0, 2.6);
  lamps.push(orange, pale);
  mesh(box(6.4, 0.5, 6.4), white, TX, y0 + 0.25, TZ, g);
  for (let i = 0; i < 3; i++) mesh(box(2.2, 0.17, 0.4), white, TX + 3.3 + i * 0.4, y0 + 0.42 - i * 0.17, TZ, g);
  storey(5.6, 3.0, y0 + 0.5, 4);
  balcony(6.3, y0 + 3.72, orange);
  storey(4.4, 2.6, y0 + 3.92, 3);
  balcony(5.1, y0 + 6.74, pale);
  mesh(box(1.6, 1.2, 1.6), white, TX, y0 + 7.54, TZ, g);
  const col = mesh(cyl(0.36, 0.42, 9, 12), std({ color: 0xd9dcdc, rough: 0.5 }), TX, y0 + 8.14 + 4.5, TZ, g);
  col.castShadow = true;
  [0.25, 0.5, 0.75].forEach((f) => mesh(cyl(0.45, 0.45, 0.14, 12), std({ color: 0x7d8a92, rough: 0.5 }), TX, y0 + 8.14 + 9 * f, TZ, g));
  mesh(cyl(0.7, 0.55, 0.35, 12), white, TX, y0 + 17.3, TZ, g);
  const dome = mesh(new THREE.LatheGeometry([[0.5, 0], [0.6, 0.35], [0.5, 0.75], [0.25, 1.05], [0.05, 1.3], [0, 1.35]].map(([r, yy]) => new THREE.Vector2(r, yy)), 16), M.gold, TX, y0 + 17.47, TZ, g);
  dome.castShadow = true;
  mesh(new THREE.ConeGeometry(0.05, 0.7, 6), M.gold, TX, y0 + 19.1, TZ, g);
  // Merah Putih on a white pole beside the tower
  mesh(cyl(0.06, 0.08, 9, 8), white, TX + 4.2, y0 + 4.5, TZ + 3.4, g);
  const flag = mesh(new THREE.PlaneGeometry(1.8, 1.2, 8, 1), std({ map: merahPutihT, rough: 0.9, side: THREE.DoubleSide }), TX + 4.2 + 0.92, y0 + 8.3, TZ + 3.4, g);
  flag.castShadow = false;

  // bougainvillea round the plaza's edge, and an agave by the tower's steps
  [[6.5, 6.5], [-0.5, 9.8], [-9.6, 1.5], [-8.8, -4.5], [4.5, -8.6], [8.8, 2.2]].forEach(([x, z], i) => bougainvillea(g, x, y0, z, 1.1 + (i % 2) * 0.25, i % 3 ? 0xe2577f : 0xd6407a));
  spiky(g, TX + 3.0, y0, TZ - 2.6, 0xc9cf5a, 0.9);
  return { group: g, kettles, gongs: [gong], lamps, towerGlass };
}

/** a small guest house with a pool: the hospitality websites. The veranda faces +x. */
export function buildGuestHouse() {
  const g = new THREE.Group();
  mesh(box(15, 0.9, 11), M.stone, 0, 0.45, 0, g);
  const y0 = 0.9;
  mesh(box(10, 3.3, 8), M.plaster, -1.5, y0 + 1.65, 0, g);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => mesh(box(0.3, 3.4, 0.3), M.darkWood, -1.5 + a * 5, y0 + 1.7, b * 4, g)));
  mesh(box(0.06, 2.3, 1.2), new THREE.MeshBasicMaterial({ color: 0x2a1a0c }), 3.52, y0 + 1.15, 0, g); // the dark of the doorway
  const door = new THREE.Group(); // hinged on its left edge
  door.position.set(3.58, y0, -0.6);
  g.add(door);
  mesh(box(0.1, 2.3, 1.2), M.wood, 0, 1.15, 0.6, door);
  mesh(ball(0.05, 8, 6), M.brass, 0.07, 1.1, 1.05, door);
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2a30, roughness: 0.15, metalness: 0.5, emissive: 0xffb45a, emissiveIntensity: 0 });
  [-2.6, 2.6].forEach((z) => {
    mesh(box(0.1, 1.5, 1.3), glass, 3.54, y0 + 1.75, z, g);
    [-1, 1].forEach((s) => mesh(box(0.08, 1.6, 0.62), M.teal, 3.6, y0 + 1.75, z + s * 0.98, g));
  });
  // veranda
  for (let i = 0; i < 4; i++) mesh(cyl(0.12, 0.14, 3.1, 8), M.darkWood, 6.6, y0 + 1.55, -4.5 + i * 3, g);
  mesh(box(3.4, 0.14, 10), M.teak, 5.1, y0 + 0.07, 0, g);
  // a joglo roof: a shallow skirt under a steep crown
  roofTier(4.4, 9.4, 1.7, M.tile, y0 + 3.3, g, 0.74).parent!.position.x = 0.4;
  roofTier(0.5, 4.4, 3.0, M.tile, y0 + 5.0, g, 0.74).parent!.position.x = 0.4;
  mesh(box(1.4, 0.25, 0.3), M.darkWood, 0.4, y0 + 8.1, 0, g);
  // the pool, loungers and lanterns
  const pool = new THREE.Group();
  pool.position.set(11.5, 0, 0);
  g.add(pool);
  mesh(box(7.4, 0.9, 5.4), M.stone, 0, 0.45, 0, pool);
  const water = mesh(box(6.4, 0.1, 4.4), new THREE.MeshPhysicalMaterial({ color: 0x39b3ad, roughness: 0.06, metalness: 0, clearcoat: 1, emissive: 0x0b4b4a, emissiveIntensity: 0.5 }), 0, 0.88, 0, pool);
  water.castShadow = false;
  [-1.3, 1.3].forEach((z) => {
    const l = mesh(box(2.1, 0.12, 0.75), M.teak, 0.2, y0 + 0.4, 4.2 + (z > 0 ? 1.2 : 0), g);
    l.position.set(11.5 + z, y0 + 0.35, 3.6);
    l.rotation.y = Math.PI / 2;
    mesh(box(1.9, 0.1, 0.65), M.cream, 0, 0.1, 0, l);
  });
  const lanternM = glow(3.2, 2.1, 0.9);
  [[7.2, 5], [7.2, -5], [15.6, 3.2], [15.6, -3.2]].forEach(([x, z]) => {
    mesh(cyl(0.05, 0.06, 1.5, 6), M.iron, x, y0 + 0.75, z, g);
    mesh(box(0.3, 0.42, 0.3), lanternM, x, y0 + 1.65, z, g).castShadow = false;
  });
  // a frame loom on the veranda, a length of cloth half woven: the work of making a place, thread by thread
  const loom = new THREE.Group();
  loom.position.set(5.4, y0 + 0.14, -3.1);
  loom.rotation.y = Math.PI / 2 - 0.35;
  g.add(loom);
  [-1, 1].forEach((s) => {
    mesh(box(0.09, 1.6, 0.09), M.darkWood, s * 0.9, 0.8, 0, loom);
    mesh(box(0.09, 0.09, 1.4), M.darkWood, s * 0.9, 0.05, 0.4, loom);
  });
  mesh(cyl(0.055, 0.055, 2.0, 10), M.wood, 0, 1.52, 0, loom).rotation.z = Math.PI / 2;
  mesh(cyl(0.065, 0.065, 2.0, 10), M.wood, 0, 0.48, 1.0, loom).rotation.z = Math.PI / 2;
  const warpT = tex(128, 128, (c, w, h) => {
    c.fillStyle = "#02213d";
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      c.fillStyle = x % 16 === 0 ? "#c39b65" : "rgba(244,238,227,.5)";
      c.fillRect(x, 0, 1, h);
    }
    c.fillStyle = "#c39b65";
    for (let y = 92; y < h; y += 6) c.fillRect(0, y, w, 2);
  });
  const cloth = mesh(new THREE.PlaneGeometry(1.6, 1.48), std({ map: warpT, rough: 0.9, side: THREE.DoubleSide }), 0, 1.0, 0.5, loom);
  cloth.rotation.x = -0.76;
  const beater = new THREE.Group();
  beater.position.set(0, 1.52, 0.02);
  loom.add(beater);
  mesh(box(1.76, 0.11, 0.06), M.lacquer, 0, -0.74, 0.48, beater);
  [-0.85, 0.85].forEach((x) => (mesh(box(0.04, 0.86, 0.04), M.darkWood, x, -0.38, 0.24, beater).rotation.x = -0.55));
  const shuttle = mesh(box(0.28, 0.05, 0.08), M.gold, -0.55, 0.82, 0.74, loom);
  return { group: g, door, glass, lanternM, beater, shuttle };
}

/** a stepped plinth for the Barong; the engine sets the sculpture on `seat` */
export function buildPlinth() {
  const g = new THREE.Group();
  mesh(box(7, 0.6, 7), M.stone, 0, 0.3, 0, g);
  mesh(box(5, 0.6, 5), M.stone, 0, 0.9, 0, g);
  mesh(box(2.8, 2.0, 2.8), M.brick, 0, 2.2, 0, g);
  mesh(box(3.3, 0.3, 3.3), M.stone, 0, 3.35, 0, g);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => mesh(new THREE.ConeGeometry(0.22, 0.6, 4), M.stone, a * 1.5, 3.8, b * 1.5, g)));
  tedung(g, 0, 3.4, 0xe0c27e);
  tedung(g, 0, -3.4, 0xe0c27e);
  const seat = new THREE.Group();
  seat.position.y = 3.5;
  g.add(seat);
  return { group: g, seat };
}

/** the Dua Pulau medallion afloat in the strait: contact */
export function buildBuoy() {
  const g = new THREE.Group();
  mesh(cyl(2.3, 2.6, 0.9, 24), std({ map: rep(plankT, 4, 1), color: 0x7a5232, rough: 0.8 }), 0, 0.2, 0, g);
  mesh(new THREE.TorusGeometry(2.36, 0.09, 8, 36), M.brass, 0, 0.66, 0, g).rotation.x = Math.PI / 2;
  mesh(cyl(0.16, 0.2, 1.0, 10), M.brass, 0, 1.1, 0, g);
  const spin = new THREE.Group();
  spin.position.y = 3.75;
  g.add(spin);
  mesh(new THREE.TorusGeometry(2.1, 0.13, 10, 48), M.gold, 0, 0, 0, spin);
  mesh(cyl(2.02, 2.02, 0.06, 48), std({ color: 0x02213d, rough: 0.5 }), 0, 0, 0, spin).rotation.x = Math.PI / 2;
  const art = new THREE.TextureLoader().load("/motifs/dua-pulau-medallion.png");
  art.colorSpace = THREE.SRGBColorSpace;
  [-1, 1].forEach((s) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(1.9, 48), new THREE.MeshStandardMaterial({ map: art, transparent: true, roughness: 0.4, metalness: 0.6, emissive: 0x8a6a30, emissiveMap: art, emissiveIntensity: 0.35 }));
    d.position.z = s * 0.04;
    if (s < 0) d.rotation.y = Math.PI;
    spin.add(d);
  });
  const lightM = glow(3.2, 2.1, 0.9);
  const light = mesh(ball(0.2), lightM, 0, 6.15, 0, g);
  light.castShadow = false;
  mesh(cyl(0.03, 0.03, 0.4, 6), M.brass, 0, 5.95, 0, g);
  return { group: g, spin, lightM };
}

// ---------- Windfall ----------
// ---------- Brighton's Victorian bandstand, where Marea Dvīpa's look began ----------
const GREEN = "#2f5d47";
/** a cut-out texture: white ironwork drawn on clear, so a flat plane reads as lace */
const lace = (w: number, h: number, draw: Draw) => {
  const t = tex(w, h, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = g.fillStyle = "#f6f2ea";
    g.lineCap = "round";
    draw(g, W, H);
  });
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
/** one bay of railing: rails top and bottom and a pair of mirrored scrolls meeting in a ring */
const railT = lace(128, 96, (g, w, h) => {
  g.lineWidth = 6;
  g.strokeRect(3, 3, w - 6, h - 6);
  g.lineWidth = 4.5;
  [-1, 1].forEach((s) => {
    g.beginPath();
    g.moveTo(w / 2, h - 6);
    g.bezierCurveTo(w / 2 + s * 4, h * 0.55, w / 2 + s * 46, h * 0.85, w / 2 + s * 44, h * 0.42);
    g.bezierCurveTo(w / 2 + s * 42, h * 0.16, w / 2 + s * 18, h * 0.2, w / 2 + s * 22, h * 0.38);
    g.stroke();
    g.beginPath();
    g.arc(w / 2 + s * 52, h * 0.7, 9, 0, Math.PI * 2);
    g.stroke();
  });
  g.beginPath();
  g.arc(w / 2, h * 0.3, 10, 0, Math.PI * 2);
  g.stroke();
  g.fillRect(w / 2 - 2.5, 4, 5, h * 0.18);
});
/** the lace between two columns, as Lockwood drew it in the "Hindu" style of the town's pleasure buildings: a cusped
 *  Moorish arch hung from the beam, its spandrels filled with rings and scrolls, a pendant drop at its crown and a
 *  green and gold rosette in each upper corner */
const spandrelT = lace(256, 160, (g, w, h) => {
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(0, 5);
  g.lineTo(w, 5);
  g.stroke();
  // the arch: springing low at each column, rising to a point under the beam
  const arch = (t: number) => {
    const s = t < 0.5 ? -1 : 1, u = t < 0.5 ? t * 2 : (1 - t) * 2; // 0 at a column, 1 at the crown
    return [w / 2 + s * (w / 2 - 6) * (1 - u), h - 4 - (h * 0.6) * Math.sin((u * Math.PI) / 2) ** 0.8] as const;
  };
  // the cusps: small lobes along the arch's underside
  g.lineWidth = 5;
  const lobes = 9;
  for (let i = 0; i < lobes; i++) {
    const [x0, y0] = arch(i / lobes), [x1, y1] = arch((i + 1) / lobes);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    g.beginPath();
    g.arc(mx, my, r, ang, ang + Math.PI);
    g.stroke();
  }
  // above the arch: a row of rings and a lattice of scrolls, denser toward the beam
  g.lineWidth = 3.5;
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * ((w - 40) / 8), r = 8 + (i % 2) * 3;
    g.beginPath();
    g.arc(x, 22, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = 10 + i * ((w - 20) / 11), y = 46 + (Math.abs(i - 5.5) / 5.5) * 30;
    g.beginPath();
    g.moveTo(x, 34);
    g.bezierCurveTo(x - 10, y * 0.7, x + 10, y * 0.85, x, y);
    g.stroke();
  }
  [-1, 1].forEach((s) => {
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.arc(w / 2 + s * (34 + k * 26), h * 0.36 + 10 + k * 13, 11 - k * 2, 0, Math.PI * 2);
      g.stroke();
    }
  });
  // the rosettes: a dark green disc ringed in gold
  [24, w - 24].forEach((x) => {
    g.fillStyle = "#c9a44c";
    g.beginPath();
    g.arc(x, h * 0.46, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = GREEN;
    g.beginPath();
    g.arc(x, h * 0.46, 7.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c9a44c";
    g.beginPath();
    g.arc(x, h * 0.46, 3, 0, Math.PI * 2);
    g.fill();
  });
  // the pendant at the crown
  g.fillStyle = "#f6f2ea";
  g.beginPath();
  g.moveTo(w / 2 - 7, h * 0.38);
  g.lineTo(w / 2, h * 0.62);
  g.lineTo(w / 2 + 7, h * 0.38);
  g.fill();
  g.beginPath();
  g.arc(w / 2, h * 0.64, 5, 0, Math.PI * 2);
  g.fill();
});
/** cresting along the top of the canopy: little fleurs between arches */
const crestT = lace(128, 32, (g, w, h) => {
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, h - 3);
  g.lineTo(w, h - 3);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const x = 16 + i * 32;
    g.beginPath();
    g.arc(x, h - 3, 12, Math.PI, 0);
    g.stroke();
    g.beginPath();
    g.moveTo(x, h - 15);
    g.lineTo(x, 4);
    g.stroke();
    g.beginPath();
    g.arc(x, 6, 3.5, 0, Math.PI * 2);
    g.fill();
  }
});
/** the fascia: white edges and a band of green ironwork lattice between them */
const friezeT = tex(256, 64, (g, w, h) => {
  g.fillStyle = "#f3efe6";
  g.fillRect(0, 0, w, h);
  g.fillStyle = GREEN;
  g.fillRect(0, h * 0.28, w, h * 0.5);
  g.strokeStyle = "#e9e2d2";
  g.lineWidth = 2;
  for (let x = -h; x < w + h; x += 16) {
    g.beginPath();
    g.moveTo(x, h * 0.28);
    g.lineTo(x + h * 0.5, h * 0.78);
    g.moveTo(x + h * 0.5, h * 0.28);
    g.lineTo(x, h * 0.78);
    g.stroke();
  }
  g.fillStyle = "#c9a44c";
  g.fillRect(0, h * 0.26, w, 2);
  g.fillRect(0, h * 0.77, w, 2);
});
/** pale square floor tiles */
const floorT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#a7a49c";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const v = 214 + rnd() * 14;
      g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      g.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29);
    }
});
/** the black and white diamond border that edges the floor */
const borderT = tex(64, 32, (g, w, h) => {
  g.fillStyle = "#f1eee6";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#1d1d1b";
  for (let x = 0; x < w; x += 32) {
    g.beginPath();
    g.moveTo(x, h / 2);
    g.lineTo(x + 16, 0);
    g.lineTo(x + 32, h / 2);
    g.lineTo(x + 16, h);
    g.fill();
  }
});
const cutout = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 });

/** The bandstand and its landing stage. Brighton's octagonal Victorian bandstand stands as the real one does, on the
 *  paved promenade, its café in the storey below and a stair up to the platform; from the promenade's edge a timber
 *  jetty runs out to sea along +x, with bollards and fenders down its berth side (+z), where the pinisi lies alongside.
 *  ground: the promenade's height (the group stands at sea level). */
export function buildPier(length = 52, ground = 3.1) {
  const root = new THREE.Group();
  const green = std({ color: 0x2f5d47, rough: 0.45, metal: 0.35 }), white = M.white;
  const spanM = cutout(spandrelT);
  /** a run of railing from a to b at height y: scroll panels, a green handrail, green posts with finials */
  const railRun = (ax: number, az: number, bx: number, bz: number, y: number, par: THREE.Object3D) => {
    const l = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax), n = Math.max(1, Math.round(l / 1.3));
    const p = mesh(new THREE.PlaneGeometry(l, 0.95), cutout(rep(railT, n, 1)), (ax + bx) / 2, y + 0.55, (az + bz) / 2, par);
    p.rotation.y = -ang;
    p.castShadow = false;
    const r = mesh(box(l + 0.1, 0.1, 0.14), green, (ax + bx) / 2, y + 1.08, (az + bz) / 2, par);
    r.rotation.y = -ang;
    const posts = Math.max(1, Math.round(l / 3.2));
    for (let k = 0; k <= posts; k++) {
      const x = ax + ((bx - ax) * k) / posts, z = az + ((bz - az) * k) / posts;
      mesh(box(0.14, 1.15, 0.14), green, x, y + 0.58, z, par);
      mesh(ball(0.1, 8, 6), green, x, y + 1.25, z, par);
      mesh(new THREE.ConeGeometry(0.05, 0.2, 6), green, x, y + 1.42, z, par);
    }
  };

  // ---- the promenade: a round of paving on a stone sea wall, Brighton's pale turquoise railings along its seaward edge
  const P = 13, G = ground;
  const wallM = std({ map: rep(parasT, 10, 1), color: 0xbab3a5, rough: 0.95 });
  mesh(cyl(P, P + 0.6, G + 4, 32), wallM, 0, (G - 4) / 2, 0, root);
  const pave = mesh(new THREE.CircleGeometry(P - 0.35, 32), std({ map: rep(paverT, 7, 7), rough: 0.8, bump: 0.4 }), 0, G + 0.01, 0, root);
  pave.rotation.x = -Math.PI / 2;
  const kerb = mesh(new THREE.RingGeometry(P - 0.4, P + 0.02, 32, 1), std({ color: 0xd8d2c4, rough: 0.8 }), 0, G + 0.015, 0, root);
  kerb.rotation.x = -Math.PI / 2;
  const blue = std({ color: 0x67aea6, rough: 0.5, metal: 0.3 });
  const JW = 3.6, gap = Math.asin((JW / 2 + 0.4) / P); // the opening for the jetty
  for (let i = 0; i < 40; i++) {
    const a0 = -Math.PI * 0.55 + (i / 40) * Math.PI * 1.1, a1 = a0 + (Math.PI * 1.1) / 40;
    if (Math.abs(a0) < gap || Math.abs(a1) < gap || (a0 < 0 && a1 > 0)) continue;
    const r = P - 0.25, [x0, z0, x1, z1] = [Math.cos(a0) * r, Math.sin(a0) * r, Math.cos(a1) * r, Math.sin(a1) * r];
    mesh(box(0.1, 1.05, 0.1), blue, x0, G + 0.53, z0, root);
    [0.5, 1.02].forEach((h) => {
      const rl = mesh(box(Math.hypot(x1 - x0, z1 - z0), h > 1 ? 0.08 : 0.05, 0.06), blue, (x0 + x1) / 2, G + h, (z0 + z1) / 2, root);
      rl.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    });
  }
  // benches facing the sea, either side of the jetty's head of steps
  [-1, 1].forEach((sd) => {
    const a = sd * 0.62, x = Math.cos(a) * (P - 2.2), z = Math.sin(a) * (P - 2.2);
    const bench = new THREE.Group();
    bench.position.set(x, G, z);
    bench.rotation.y = -a;
    root.add(bench);
    mesh(box(0.5, 0.06, 2.2), M.teak, 0, 0.45, 0, bench);
    mesh(box(0.06, 0.45, 2.2), M.teak, -0.26, 0.78, 0, bench);
    [-0.95, 0.95].forEach((zz) => mesh(box(0.5, 0.45, 0.06), green, 0, 0.22, zz, bench));
  });

  // ---- the bandstand itself, standing on the promenade
  const g = new THREE.Group();
  g.position.y = G;
  root.add(g);
  const deckH = 3.3, head = 0, R = 6.2;
  // the platform: an octagon of tiles with its diamond border, a fretwork skirt below, railed all round but for the way in
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return [head + Math.cos(a) * r, Math.sin(a) * r] as const; });
  const plat = mesh(cyl(R, R, 0.34, 8), white, head, deckH - 0.17, 0, g);
  plat.rotation.y = Math.PI / 8;
  const fl = mesh(new THREE.CircleGeometry(R - 0.15, 8), std({ map: rep(floorT, 3, 3), rough: 0.6 }), head, deckH + 0.005, 0, g);
  fl.rotation.set(-Math.PI / 2, 0, Math.PI / 8);
  const ring = mesh(new THREE.RingGeometry(R - 0.75, R - 0.3, 8, 1), std({ map: rep(borderT, 12, 1), rough: 0.55 }), head, deckH + 0.007, 0, g);
  ring.rotation.set(-Math.PI / 2, 0, Math.PI / 8);
  const skirt = mesh(new THREE.CylinderGeometry(R + 0.01, R + 0.01, 0.6, 8, 1, true), cutout(rep(crestT, 16, 1)), head, deckH - 0.6, 0, g);
  skirt.rotation.set(Math.PI, Math.PI / 8, 0);
  // under the platform, as on the seafront since the 2009 restoration: an octagonal storey of grey rendered block
  // (the café), a tall window in each face and a green door opening onto the promenade on the seaward side
  const cafeGlass = new THREE.MeshStandardMaterial({ color: 0x1c2224, roughness: 0.12, metalness: 0.4, emissive: 0xffb866, emissiveIntensity: 0 });
  const wallR = R - 0.9, wallH = deckH - 0.34;
  const wall = mesh(cyl(wallR, wallR, wallH, 8), std({ map: rep(plasterT, 4, 1), color: 0xb2ab9f, rough: 0.9 }), head, wallH / 2, 0, g);
  wall.rotation.y = Math.PI / 8;
  const face = 2 * wallR * Math.sin(Math.PI / 8); // one face's width
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, d = wallR * Math.cos(Math.PI / 8) + 0.08;
    const x = head + Math.cos(a) * d, z = Math.sin(a) * d, door = i === 0;
    if (Math.cos(a) < -0.9) continue; // the face behind the stair
    const w = door ? 1.1 : face * 0.5, hh = door ? 2.1 : 1.6, y = door ? 1.25 : 1.6;
    const pane = mesh(new THREE.PlaneGeometry(w, hh), door ? std({ color: 0x24563f, rough: 0.5 }) : cafeGlass, x, y, z, g);
    pane.rotation.y = Math.PI / 2 - a;
    const fr = mesh(box(w + 0.24, hh + 0.24, 0.1), white, x - Math.cos(a) * 0.08, y, z - Math.sin(a) * 0.08, g);
    fr.rotation.y = Math.PI / 2 - a;
    if (door) {
      const fan = mesh(new THREE.PlaneGeometry(w, 0.4), cafeGlass, x + Math.cos(a) * 0.001, 2.55, z, g);
      fan.rotation.y = Math.PI / 2 - a;
    }
  }
  // a white cornice where the wall meets the platform's underside
  const corn = mesh(cyl(wallR + 0.18, wallR + 0.05, 0.22, 8), white, head, wallH - 0.11, 0, g);
  corn.rotation.y = Math.PI / 8;
  const o = oct(R - 0.1);
  for (let i = 0; i < 8; i++) {
    const [ax, az] = o[i], [bx, bz] = o[(i + 1) % 8];
    if ((ax + bx) / 2 < head - R * 0.8) continue; // the landward side stays open to the stair
    railRun(ax, az, bx, bz, deckH, g);
  }
  // the bandstand: eight slim green columns with white bases and capitals, lace between them, a white and green
  // fascia under cresting, a bell roof of dark green and a lantern on top
  const cR = 4.2, colH = 3.7, top = deckH + colH;
  const cols = oct(cR);
  cols.forEach(([x, z]) => {
    mesh(cyl(0.3, 0.34, 0.45, 8), white, x, deckH + 0.22, z, g);
    mesh(cyl(0.14, 0.14, colH, 10), green, x, deckH + colH / 2, z, g);
    mesh(cyl(0.2, 0.2, 0.5, 8), white, x, deckH + 1.1, z, g);
    mesh(cyl(0.34, 0.16, 0.5, 8), white, x, top - 0.3, z, g);
    mesh(box(0.62, 0.12, 0.62), white, x, top, z, g);
  });
  for (let i = 0; i < 8; i++) {
    const [ax, az] = cols[i], [bx, bz] = cols[(i + 1) % 8], l = Math.hypot(bx - ax, bz - az);
    const s = mesh(new THREE.PlaneGeometry(l - 0.25, 1.75), spanM, (ax + bx) / 2, top - 0.82, (az + bz) / 2, g);
    s.rotation.y = -Math.atan2(bz - az, bx - ax);
    s.castShadow = false;
  }
  const eaveR = 5.0;
  const fascia = mesh(new THREE.CylinderGeometry(eaveR, eaveR, 0.75, 8, 1, true), std({ map: rep(friezeT, 8, 1), rough: 0.6, side: THREE.DoubleSide }), head, top + 0.4, 0, g);
  fascia.rotation.y = Math.PI / 8;
  const ceil = mesh(new THREE.CircleGeometry(eaveR, 8), std({ color: 0xf1e9d8, rough: 0.8, side: THREE.DoubleSide }), head, top + 0.04, 0, g);
  ceil.rotation.set(Math.PI / 2, 0, Math.PI / 8);
  const crest = mesh(new THREE.CylinderGeometry(eaveR + 0.05, eaveR + 0.05, 0.42, 8, 1, true), cutout(rep(crestT, 10, 1)), head, top + 0.98, 0, g);
  crest.rotation.y = Math.PI / 8;
  oct(eaveR + 0.05).forEach(([x, z]) => {
    mesh(box(0.08, 0.6, 0.08), white, x, top + 1.1, z, g);
    mesh(ball(0.09, 8, 6), white, x, top + 1.45, z, g);
  });
  // the roof: a short dark lead skirt from the eaves, then the squat ribbed onion dome that gives the bandstand
  // its "birdcage" name, a little glazed lantern and a spike on top, all in the near-black green it is painted
  const roofM = std({ color: 0x18201d, rough: 0.5, metal: 0.15 });
  roofM.flatShading = true;
  const lathe = (pts: number[][], seg: number, y: number) => {
    const m = mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), roofM, head, y, 0, g);
    m.rotation.y = Math.PI / 8;
    return m;
  };
  lathe([[eaveR + 0.12, 0], [eaveR - 0.1, 0.12], [3.7, 0.55], [3.35, 0.62]], 8, top + 0.78);
  const lid = mesh(new THREE.CircleGeometry(eaveR, 8), std({ color: 0xf3efe6, rough: 0.6, side: THREE.DoubleSide }), head, top + 0.77, 0, g);
  lid.rotation.set(Math.PI / 2, 0, Math.PI / 8);
  const db = top + 1.35; // the dome's foot
  mesh(cyl(3.4, 3.4, 0.2, 16), white, head, db - 0.05, 0, g);
  lathe([[3.25, 0], [3.65, 0.45], [3.7, 0.8], [3.35, 1.3], [2.5, 1.8], [1.4, 2.1], [0.7, 2.22], [0.55, 2.25]], 16, db);
  // ribs down the dome, one at each of its sixteen seams
  const ribPts = [[3.3, 0], [3.7, 0.45], [3.75, 0.8], [3.4, 1.3], [2.55, 1.8], [1.45, 2.1], [0.7, 2.23]].map(([r, h]) => V(r, db + h, 0));
  const ribGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 16, 0.045, 4);
  for (let i = 0; i < 16; i++) {
    const rib = mesh(ribGeo, roofM, head, 0, 0, g);
    rib.rotation.y = (i / 16) * Math.PI * 2;
    rib.castShadow = false;
  }
  const kioskGlass = new THREE.MeshStandardMaterial({ color: 0x2a3034, roughness: 0.15, metalness: 0.3, emissive: 0xffc27a, emissiveIntensity: 0 });
  const ly = db + 2.2;
  const drum = mesh(cyl(0.6, 0.6, 0.7, 8), kioskGlass, head, ly + 0.35, 0, g);
  drum.rotation.y = Math.PI / 8;
  oct(0.62).forEach(([x, z]) => mesh(box(0.07, 0.75, 0.07), white, x, ly + 0.35, z, g));
  lathe([[0.78, 0], [0.82, 0.12], [0.6, 0.35], [0.25, 0.6], [0.06, 0.7]], 16, ly + 0.7);
  mesh(ball(0.12, 10, 8), roofM, head, ly + 1.45, 0, g);
  // the finial: a ball and a slim spike
  const flag = new THREE.Group();
  flag.position.set(head, ly + 1.55, 0);
  g.add(flag);
  mesh(new THREE.ConeGeometry(0.05, 1.1, 8), roofM, 0, 0.55, 0, flag);
  mesh(ball(0.07, 8, 6), roofM, 0, 0.35, 0, flag);
  // its lights: a ring of bulbs along the eaves, lit warm at dusk and when someone moors
  const kioskM = glow(3.2, 2.1, 0.9);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    mesh(ball(0.09, 8, 6), kioskM, head + Math.cos(a) * (eaveR - 0.25), top - 0.05, Math.sin(a) * (eaveR - 0.25), g).castShadow = false;
  }
  // the stair from the promenade up to the platform's open side, stone steps with white nosings, green handrails
  {
    const n = 19, tread = 0.3, sw = 2.4, topX = -R * Math.cos(Math.PI / 8) + 0.05, stoneM = std({ color: 0xc9c2b4, rough: 0.85 });
    for (let k = 0; k < n; k++) {
      const t = deckH - (k + 1) * (deckH / n), x = topX - (k + 0.5) * tread;
      mesh(box(tread, t + 0.02, sw), stoneM, x, t / 2, 0, g);
      mesh(box(tread + 0.02, 0.04, sw + 0.02), white, x - 0.01, t - 0.02, 0, g).castShadow = false;
    }
    const botX = topX - n * tread;
    [-1, 1].forEach((sd) => {
      const z = sd * (sw / 2 + 0.05);
      spar(V(topX, deckH + 1.05, z), V(botX, 1.05, z), 0.05, green, g);
      for (let k = 0; k <= 4; k++) mesh(box(0.1, 1.0, 0.1), green, topX + (botX - topX) * (k / 4), deckH * (1 - k / 4) + 0.5, z, g);
    });
  }

  // ---- the landing stage: a timber jetty out from the promenade, down a ramp to a deck a man's height above the sea
  const J = 1.7, E = length + 6, x0 = P - 0.6, rampEnd = x0 + 9;
  const deck = (xa: number, ya: number, xb: number, yb: number) => {
    const l = Math.hypot(xb - xa, yb - ya);
    const d = mesh(box(l, 0.28, JW), std({ map: rep(plankT, l / 4, 1), color: 0xa98763, rough: 0.85, bump: 0.3 }), (xa + xb) / 2, (ya + yb) / 2 - 0.14, 0, root);
    d.rotation.z = Math.atan2(yb - ya, xb - xa);
  };
  deck(x0, G, rampEnd, J);
  deck(rampEnd, J, E, J);
  const yAt = (x: number) => (x < rampEnd ? G + ((J - G) * (x - x0)) / (rampEnd - x0) : J);
  // its piles, braced, and a heavy timber wale along the berth side with fenders where the hull lies
  const pileM = M.darkWood;
  for (let x = x0 + 3; x <= E - 0.3; x += 4) {
    const top = yAt(x) - 0.28;
    [-1, 1].forEach((sd) => mesh(cyl(0.2, 0.22, top + 7, 8), pileM, x, (top - 7) / 2, sd * (JW / 2 - 0.15), root));
    spar(V(x, top - 0.3, -(JW / 2 - 0.15)), V(x, -1.2, JW / 2 - 0.15), 0.07, pileM, root);
  }
  mesh(box(E - rampEnd, 0.35, 0.25), pileM, (E + rampEnd) / 2, J - 0.3, JW / 2 + 0.1, root);
  for (let x = rampEnd + 2; x < E; x += 2.5) mesh(box(0.25, 2.2, 0.2), std({ color: 0x2a2522, rough: 0.9 }), x, J - 1.3, JW / 2 + 0.3, root);
  // cast-iron bollards down the berth side, and a cleat between each pair
  const ironM = std({ color: 0x1d1f20, rough: 0.55, metal: 0.5 });
  for (let x = rampEnd + 3; x < E - 0.5; x += 6) {
    const z = JW / 2 - 0.35;
    mesh(cyl(0.17, 0.21, 0.5, 12), ironM, x, J + 0.25, z, root);
    mesh(cyl(0.26, 0.24, 0.1, 12), ironM, x, J + 0.53, z, root);
    mesh(box(0.5, 0.06, 0.08), ironM, x + 3, J + 0.12, z + 0.05, root);
  }
  // a ladder down to the water, and a life ring on its post at the end
  {
    const lx = rampEnd + 13.5, lz = JW / 2 + 0.45;
    [-0.25, 0.25].forEach((o) => mesh(box(0.06, J + 1.6, 0.06), ironM, lx + o, (J + 1.6) / 2 - 0.6, lz, root));
    for (let y = -0.4; y < J; y += 0.35) mesh(box(0.5, 0.04, 0.04), ironM, lx, y, lz, root);
    mesh(box(0.1, 1.3, 0.1), white, E - 0.6, J + 0.65, -(JW / 2 - 0.3), root);
    const ring = mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 20), std({ color: 0xe8662e, rough: 0.6 }), E - 0.6, J + 0.95, -(JW / 2 - 0.42), root);
    ring.castShadow = false;
  }
  // white scroll railings along the jetty's landward side and down the ramp; the berth side stays open to the ship
  railRun(rampEnd, -(JW / 2 - 0.08), E - 0.1, -(JW / 2 - 0.08), J, root);
  railRun(E - 0.1, -(JW / 2 - 0.08), E - 0.1, JW / 2 - 0.4, J, root);
  [-1, 1].forEach((sd) => {
    const z = sd * (JW / 2 - 0.08);
    spar(V(x0, G + 1.05, z), V(rampEnd, J + 1.05, z), 0.05, green, root);
    for (let k = 0; k <= 3; k++) {
      const x = x0 + ((rampEnd - x0) * k) / 3;
      mesh(box(0.12, 1.1, 0.12), green, x, yAt(x) + 0.55, z, root);
    }
  });
  // lamp standards down the jetty's landward side, in the bandstand's green, with white globes
  const lamps: THREE.MeshBasicMaterial[] = []; // shore first
  for (let x = rampEnd + 1; x < E; x += 9) {
    const lm = glow(3.2, 2.1, 0.9), z = -(JW / 2 + 0.05);
    lamps.push(lm);
    mesh(cyl(0.07, 0.1, 3.3, 8), green, x, J + 1.65, z, root);
    mesh(box(0.06, 0.06, 0.9), green, x, J + 3.3, z, root);
    [-0.4, 0.4].forEach((off) => (mesh(ball(0.19, 12, 10), lm, x, J + 3.48, z + off, root).castShadow = false));
  }
  return { group: root, flag, lamps, kioskM, kioskGlass, cafeGlass, /** the jetty's seaward end and its width */ end: E, width: JW };
}

/** what Pip is doing: waving hello, looking out to sea, cheering a find, or asleep */
export type PipMood = "wave" | "look" | "cheer" | "sleep";

/** Pip, Windfall's mascot, from the app's own model: a soft cream body, leaf ears, a yellow scarf and a glowing bulb */
/** how far Pip's face tips over asleep: gentle, so the two closed eyes stay near level */
const SLEEP_TIP = 0.14;

export function buildPip() {
  // Pip exactly as Windfall draws them (windfall/scripts/art/pip.js, the model the app's own pictures are rendered
  // from): the same shapes and colours, cel-shaded in three tones, with the dark outline that makes Pip a drawing.
  const g = new THREE.Group();
  // the three tones are lifted from the original's: this world's sun is far stronger than the studio lights Pip was
  // drawn under and its exposure far lower, and without the lift Pip's peach comes out tan
  const grad = new THREE.DataTexture(new Uint8Array([150, 205, 245, 255]), 4, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  const toons: THREE.MeshToonMaterial[] = [];
  const toon = (hex: number) => {
    const m = new THREE.MeshToonMaterial({ color: hex, gradientMap: grad, emissive: hex, emissiveIntensity: 0.34 });
    m.userData.toon = true;
    toons.push(m);
    return m;
  };
  const bodyM = toon(0xffe1b0), leafM = toon(0x7fbf5a), leafD = toon(0x5f9e44), scarfM = toon(0xffc928), scarfD = toon(0xf0a91a), cheekM = toon(0xff9a8a), footM = toon(0xf3c58e);
  const white = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), black = new THREE.MeshToonMaterial({ color: 0x24182e, gradientMap: grad });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, par: THREE.Object3D = g) => {
    const m = mesh(geo, mat, x, y, z, par);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const V2 = (a: number[][]) => a.map(([x, y]) => new THREE.Vector2(x, y));
  const profile = new THREE.SplineCurve(V2([[0, 0.05], [0.42, 0.08], [0.62, 0.35], [0.66, 0.8], [0.6, 1.3], [0.5, 1.75], [0.32, 2.02], [0, 2.1]])).getPoints(60);
  add(new THREE.LatheGeometry(profile, 48), bodyM, 0, 0, 0, 1, 1, 0.92);
  /** how far out the body's skin is at this height */
  const girth = (y: number) => {
    const n = profile.findIndex((p, k) => k > 0 && p.y >= y && profile[k - 1].y <= y);
    if (n < 1) return 0.5;
    const p0 = profile[n - 1], p1 = profile[n];
    return p0.x + ((p1.x - p0.x) * (y - p0.y)) / (p1.y - p0.y || 1);
  };
  [-0.24, 0.24].forEach((x) => add(ball(0.17, 16, 12), footM, x, 0.06, 0.22, 1, 0.55, 1.3));
  add(new THREE.TorusGeometry(0.58, 0.09, 12, 40), scarfM, 0, 1.2, 0, 1, 1, 0.9).rotation.x = Math.PI / 2;
  add(new THREE.CapsuleGeometry(0.08, 0.38, 6, 12), scarfD, 0.34, 0.95, 0.5, 1, 1, 0.6).rotation.set(0.2, 0, 0.35);
  // the two leaves: a leaf's own outline, given a little thickness
  const es = new THREE.Shape();
  es.moveTo(0, 0);
  es.bezierCurveTo(0.32, 0.18, 0.3, 0.7, 0, 1);
  es.bezierCurveTo(-0.3, 0.7, -0.32, 0.18, 0, 0);
  const earGeo = new THREE.ExtrudeGeometry(es, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 20 });
  const ears = [-1, 1].map((sx) => {
    const e = new THREE.Group();
    e.position.set(sx * 0.2, 1.98, -0.02);
    e.rotation.set(-0.15, 0, -sx * 0.7);
    g.add(e);
    add(earGeo, sx < 0 ? leafM : leafD, 0, 0, -0.045, 0.7, 0.75, 1, e);
    return e;
  });
  const ant = new THREE.CatmullRomCurve3([V(0, 2.06, 0), V(0.04, 2.35, 0.05), V(0.2, 2.55, 0.08), V(0.32, 2.48, 0.1)]);
  add(new THREE.TubeGeometry(ant, 24, 0.025, 8), leafD, 0, 0, 0);
  const tip = ant.getPoint(1);
  const bulb = add(ball(0.09, 16, 12), glow(2.6, 2.3, 1.1), tip.x, tip.y, tip.z);
  bulb.castShadow = false;
  // the face, in its happy look: lids a little lowered into arches, a wide smile, the head tipped
  const lids: THREE.Mesh[] = [], eyes: THREE.Group[] = [], shut: THREE.Mesh[] = [];
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0.47);
  head.rotation.z = 0.08;
  g.add(head);
  [-0.17, 0.17].forEach((x) => {
    const eye = new THREE.Group();
    eye.position.set(x, 0.02, 0);
    head.add(eye);
    eyes.push(eye);
    add(ball(0.11, 20, 16), white, 0, 0, 0, 1, 1.25, 0.5, eye);
    add(ball(0.07, 16, 12), black, 0, 0, 0.035, 1, 1.15, 0.5, eye);
    add(ball(0.022, 8, 6), glow(1.5, 1.5, 1.5), 0.025, 0.04, 0.07, 1, 1, 1, eye).castShadow = false;
    lids.push(add(new THREE.SphereGeometry(0.118, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), bodyM, 0, 0, 0, 1, 1.27, 0.56, eye)); // the lid, lifted further than in the drawings: here Pip is seen from above, which closes the eyes
    // the eye closed in sleep: one soft downward curve lying on the face (the open eye squashed flat read as a drooping sliver).
    // It is laid on the body itself, already tipped the way the sleeping head tips, and each point is set on the skin at
    // its own height: drawn in the tipped head it sank into the body on one side and stood off it on the other.
    const c = Math.cos(SLEEP_TIP), sn = Math.sin(SLEEP_TIP);
    const on = (dx: number, dy: number) => {
      const hx = x + dx, hy = 0.02 + dy, bx = hx * c - hy * sn, by = 1.72 + hx * sn + hy * c, r = girth(by);
      return V(bx, by, 0.92 * Math.sqrt(Math.max(r * r - bx * bx, 0)) + 0.012);
    };
    const closed = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([on(-0.09, 0.02), on(-0.05, -0.014), on(0, -0.026), on(0.05, -0.014), on(0.09, 0.02)]), 24, 0.017, 8), black, 0, 0, 0, 1, 1, 1, g);
    closed.visible = false;
    shut.push(closed);
  });
  const smile = new THREE.Group();
  smile.position.set(0, -0.17, 0.07);
  smile.scale.set(1.3, 1.6, 1);
  head.add(smile);
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.09, 0.025, -0.01), V(-0.035, -0.03, 0.015), V(0.035, -0.03, 0.015), V(0.09, 0.025, -0.01)]), 20, 0.02, 8), black, 0, 0, 0, 1, 1, 1, smile);
  [-0.3, 0.3].forEach((x) => add(ball(0.07, 12, 10), cheekM, x, -0.12, -0.03, 1, 0.65, 0.35, head));
  const arm = (par: THREE.Object3D, p: number[][], hand: number[]) => {
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => V(x, y, z))), 28, 0.085, 12), bodyM, 0, 0, 0, 1, 1, 1, par);
    add(ball(0.15, 16, 12), bodyM, hand[0], hand[1], hand[2], 1, 1, 1, par);
  };
  arm(g, [[-0.6, 1.15, 0.05], [-0.86, 0.85, 0.12], [-0.92, 0.55, 0.2]], [-0.93, 0.48, 0.22]);
  // the waving arm hangs from a shoulder so it can swing
  const shoulder = new THREE.Group();
  shoulder.position.set(0.6, 1.2, 0.05);
  g.add(shoulder);
  arm(shoulder, [[0, 0, 0], [0.35, 0.3, 0.1], [0.45, 0.75, 0.15]], [0.46, 0.83, 0.17]);
  // the outline: each cel-shaded part again, turned inside out, pushed out along its normals and painted dark
  g.updateMatrixWorld(true);
  const ws = V(0, 0, 0), outs: THREE.Mesh[] = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.material as THREE.Material).userData.toon) outs.push(m);
  });
  outs.forEach((o) => {
    o.getWorldScale(ws);
    const th = 0.022 / ((Math.abs(ws.x) + Math.abs(ws.y) + Math.abs(ws.z)) / 3 || 1);
    const m = new THREE.MeshBasicMaterial({ color: 0x2b1d33, side: THREE.BackSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.ot = { value: th };
      sh.vertexShader = "uniform float ot;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * ot;");
    };
    m.customProgramCacheKey = () => "pip-outline-" + th.toFixed(4);
    const line = new THREE.Mesh(o.geometry, m);
    line.castShadow = false;
    o.add(line);
  });
  // each mood is a pose Pip eases into: how open the eyes are, where the waving arm rests, how the ears hold
  // (closed eyes are the eyes squashed to a line: turning the flattened lid down only stands it on edge)
  const POSE: Record<PipMood, { lid: number; open: number; arm: number; ear: number; tip: number }> = {
    wave: { lid: -0.34, open: 1, arm: 0, ear: 0.7, tip: 0.08 },
    look: { lid: -0.2, open: 0.9, arm: -2.1, ear: 0.62, tip: 0.02 },
    cheer: { lid: -0.5, open: 0.55, arm: 0.3, ear: 0.55, tip: 0.12 },
    sleep: { lid: -0.34, open: 0.1, arm: -2.25, ear: 1.05, tip: SLEEP_TIP },
  };
  const now = { ...POSE.wave };
  let last = -1;
  return {
    group: g,
    /** dark: 1 at night, 0 by day. Pip's own lift of colour is for the sun; in the dark it would make a lamp of them.
     *  mood: the pose to ease into (the supper table's Pip only ever waves). With `still` (Reduce Motion) Pip takes
     *  the pose at once and nothing loops. */
    update(t: number, still: boolean, dark = 0, mood: PipMood = "wave") {
      toons.forEach((m) => (m.emissiveIntensity = 0.05 + 0.29 * (1 - dark)));
      const want = POSE[mood], k = still || last < 0 ? 1 : 1 - Math.exp(-(t - last) * 4);
      last = t;
      (Object.keys(now) as (keyof typeof now)[]).forEach((key) => (now[key] += (want[key] - now[key]) * k));
      lids.forEach((l) => (l.rotation.x = now.lid));
      const asleepNow = now.open < 0.3;
      eyes.forEach((e) => ((e.scale.y = now.open), (e.visible = !asleepNow)));
      shut.forEach((c) => (c.visible = asleepNow));
      head.rotation.z = now.tip;
      const asleep = mood === "sleep";
      if (still) {
        shoulder.rotation.z = now.arm;
        ears.forEach((e, n) => (e.rotation.z = (n ? -1 : 1) * now.ear));
        return;
      }
      // the arm moves round its resting place: a wave, a quick cheer, a slow sway at sea, nothing asleep
      const swing = mood === "wave" ? 0.35 * Math.sin(t * 4) : mood === "cheer" ? 0.5 * Math.sin(t * 9) : mood === "look" ? 0.08 * Math.sin(t * 1.3) : 0;
      shoulder.rotation.z = now.arm + swing;
      ears.forEach((e, n) => (e.rotation.z = (n ? -1 : 1) * (now.ear + (asleep ? 0.02 : 0.06) * Math.sin(t * (asleep ? 0.9 : 3.1) + n * 1.7))));
      bulb.scale.setScalar(asleep ? 0.75 + 0.1 * Math.sin(t * 1.1) : 1 + 0.18 * Math.sin(t * 3));
      g.scale.y = g.scale.x * (1 + (asleep ? 0.03 * Math.sin(t * 1.1) : 0.012 * Math.sin(t * 2.2)));
    },
  };
}

/** a Windfall supper on Brighton's shingle: a trestle laid for eight on a strip of boardwalk, a striped windbreak
 *  against the breeze (land side, -z), festoon lights overhead, and the host's cargo bike with crates of the day's
 *  surplus, Pip riding in its box. Long side along x; +z faces the sea. Colours are Windfall's own (DESIGN.md). */
const windbreakT = tex(512, 128, (g, w, h) => {
  const cols = ["#C67139", "#FAF7F2", "#7A8A5E", "#FAF7F2", "#1C7EAB", "#FAF7F2"];
  const sw = w / 12;
  for (let i = 0; i < 12; i++) {
    g.fillStyle = cols[i % cols.length];
    g.fillRect(i * sw, 0, sw + 1, h);
  }
  g.globalAlpha = 0.25;
  speckle(g, w, h, 700, ["#3a3026", "#ffffff"], 1); // canvas weave
  g.globalAlpha = 1;
  const sun = g.createLinearGradient(0, 0, 0, h);
  sun.addColorStop(0, "rgba(255,250,236,.12)");
  sun.addColorStop(1, "rgba(60,48,32,.18)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);
});
const boardT = tex(256, 256, (g) => {
  g.fillStyle = "#9c8a72";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const v = rnd();
    g.fillStyle = `rgb(${142 + v * 30},${124 + v * 26},${100 + v * 22})`;
    g.fillRect(0, y + 3, 256, 27);
  }
  speckle(g, 256, 256, 1800, ["#5d5040", "#c9b89c"], 2);
});
const signT = tex(256, 320, (g, w, h) => {
  g.fillStyle = "#1f2420";
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, 1400, ["#3a403a", "#151815"], 3);
  g.textAlign = "center";
  g.fillStyle = "#FFC6A5";
  g.font = "bold 44px Georgia, serif";
  g.fillText("Windfall", w / 2, 70);
  g.fillStyle = "#f5ead8";
  g.font = "30px Georgia, serif";
  g.fillText("supper tonight", w / 2, 130);
  g.fillText("on the beach", w / 2, 168);
  g.fillStyle = "#CCDBB2";
  g.font = "26px Georgia, serif";
  g.fillText("8 seats", w / 2, 228);
  g.fillText("bring a plate", w / 2, 264);
});

export function buildSupper() {
  const g = new THREE.Group();
  // a strip of boardwalk on the shingle, its timber skirt running down into the beach where the ground falls away
  mesh(box(11, 0.12, 5.6), std({ map: rep(boardT, 6, 3), rough: 0.95 }), 0, 0.06, -0.2, g);
  mesh(box(10.9, 1.6, 5.5), std({ map: rep(woodT, 6, 1), color: 0x7a6a58, rough: 0.95 }), 0, -0.8, -0.2, g);
  const y0 = 0.12;
  // the trestle: a board on two A-frames, a terracotta cloth falling over the long sides, a pearl runner with sage hems
  const top = y0 + 0.76;
  mesh(box(4.8, 0.05, 0.95), M.wood, 0, top - 0.03, 0, g);
  [-1.7, 1.7].forEach((x) => {
    [-1, 1].forEach((s) => {
      [-0.1, 0.1].forEach((dx) => spar(V(x + dx, y0, s * 0.42), V(x + dx * 0.6, top - 0.06, s * 0.08), 0.035, M.darkWood, g));
    });
    mesh(box(0.06, 0.05, 0.84), M.darkWood, x, y0 + 0.28, 0, g);
  });
  const cloth = std({ color: 0xc67139, rough: 0.95, side: THREE.DoubleSide });
  mesh(box(5.0, 0.02, 1.15), cloth, 0, top, 0, g);
  [-1, 1].forEach((s) => mesh(box(5.0, 0.26, 0.02), cloth, 0, top - 0.13, s * 0.575, g));
  mesh(box(4.4, 0.012, 0.34), std({ color: 0xfaf7f2, rough: 0.9 }), 0, top + 0.016, 0, g);
  [-1, 1].forEach((s) => mesh(box(4.4, 0.013, 0.03), M.sage, 0, top + 0.017, s * 0.17, g));
  // eight mismatched chairs: painted ladder-backs, a folding bistro chair, a stool, in Windfall's colours
  const paint = [0xc67139, 0x7a8a5e, 0x1c7eab, 0xfaf7f2, 0xcc3f2f, 0x3b793f, 0x3f616f, 0xe08a52].map((c) => std({ color: c, rough: 0.7 }));
  const xs = [-1.8, -0.6, 0.6, 1.8];
  let k = 0;
  xs.forEach((x, i) =>
    [-1, 1].forEach((s) => {
      const c = new THREE.Group(), m = paint[k], kind = (i * 2 + (s > 0 ? 1 : 0) + k) % 3;
      c.position.set(x + (rnd() - 0.5) * 0.14, y0, s * 0.92);
      c.rotation.y = (s > 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.28;
      g.add(c);
      if (kind === 0) {
        // ladder-back
        mesh(box(0.44, 0.05, 0.42), m, 0, 0.46, 0, c);
        [-0.19, 0.19].forEach((a) => [-0.18, 0.18].forEach((b) => mesh(box(0.04, b < 0 ? 0.95 : 0.46, 0.04), m, a, b < 0 ? 0.475 : 0.23, b, c)));
        [0.62, 0.76, 0.9].forEach((y) => mesh(box(0.38, 0.05, 0.02), m, 0, y, -0.18, c));
      } else if (kind === 1) {
        // folding bistro chair: round seat, splayed metal legs, a slatted back
        mesh(cyl(0.21, 0.21, 0.035, 18), m, 0, 0.46, 0, c);
        [-1, 1].forEach((a) => {
          spar(V(a * 0.18, 0, 0.18), V(a * 0.16, 0.9, -0.2), 0.014, M.iron, c);
          spar(V(a * 0.18, 0, -0.2), V(a * 0.16, 0.45, 0.16), 0.014, M.iron, c);
        });
        [0.66, 0.74, 0.82].forEach((y) => mesh(box(0.34, 0.05, 0.015), m, 0, y, -0.17 - (y - 0.66) * 0.04, c));
      } else {
        // a tall stool brought out from the kitchen
        mesh(cyl(0.18, 0.18, 0.05, 16), m, 0, 0.5, 0, c);
        [0, 1, 2, 3].forEach((q) => {
          const a = q * Math.PI / 2 + Math.PI / 4;
          spar(V(Math.cos(a) * 0.13, 0.48, Math.sin(a) * 0.13), V(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2), 0.016, M.darkWood, c);
        });
        mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 20).rotateX(Math.PI / 2), M.darkWood, 0, 0.2, 0, c);
      }
      // place setting: plate, sage napkin, glass
      mesh(cyl(0.14, 0.11, 0.022, 20), M.white, x, top + 0.02, s * 0.36, g);
      mesh(box(0.1, 0.008, 0.18), M.sage, x - 0.22, top + 0.016, s * 0.36, g);
      mesh(cyl(0.032, 0.028, 0.11, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.05 }), x + 0.2, top + 0.065, s * 0.28, g);
      k++;
    }),
  );
  // shared dishes down the runner: bread, salad, a pie, a bowl of apples, a jug of water
  {
    const loaf = mesh(ball(0.15, 14, 10), std({ color: 0xb5793a, rough: 0.8 }), -1.25, top + 0.08, 0, g);
    loaf.scale.set(1.7, 0.7, 0.9);
    mesh(box(0.5, 0.025, 0.22), M.wood, -1.25, top + 0.025, 0, g);
    const bowl = (x: number, col: number, fill: number) => {
      mesh(new THREE.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: col, rough: 0.4, side: THREE.DoubleSide }), x, top + 0.18, 0, g);
      const f = mesh(ball(0.14, 12, 8), std({ color: fill, rough: 0.9 }), x, top + 0.13, 0, g);
      f.scale.y = 0.45;
    };
    bowl(-0.45, 0xfaf7f2, 0x6a9a3a);
    mesh(cyl(0.19, 0.16, 0.06, 22), std({ color: 0xc67139, rough: 0.5 }), 0.35, top + 0.04, 0, g);
    mesh(cyl(0.17, 0.17, 0.03, 22), std({ color: 0xd9a441, rough: 0.85 }), 0.35, top + 0.075, 0, g);
    bowl(1.2, 0x3f616f, 0xcc3f2f);
    for (let i = 0; i < 5; i++) mesh(ball(0.055, 10, 8), std({ color: 0xcc3f2f, rough: 0.45 }), 1.2 + Math.cos(i * 1.3) * 0.07, top + 0.17, Math.sin(i * 1.3) * 0.07, g);
    mesh(cyl(0.07, 0.09, 0.24, 14), new THREE.MeshPhysicalMaterial({ color: 0xdff2f5, roughness: 0.05, transmission: 0.85, thickness: 0.2 }), 1.85, top + 0.12, 0.08, g);
  }
  // jam-jar candles
  const candles = [-1.85, -0.85, 0.8].map((x) => {
    mesh(cyl(0.05, 0.05, 0.12, 12), new THREE.MeshPhysicalMaterial({ color: 0xffe6c0, roughness: 0.1, transmission: 0.7, thickness: 0.1 }), x, top + 0.06, 0.02, g);
    const f = mesh(ball(0.026, 8, 6), glow(4, 2.4, 0.8), x, top + 0.09, 0.02, g);
    f.castShadow = false;
    return f;
  });
  // the windbreak: striped canvas between timber stakes, bellied by the wind off the sea, on the land side
  {
    const zW = -2.55, xs = [-4.8, -2.4, 0, 2.4, 4.8], H = 1.35;
    xs.forEach((x) => mesh(cyl(0.035, 0.045, H + 0.35, 8), M.darkWood, x, y0 + (H + 0.35) / 2 - 0.1, zW, g));
    const geo = new THREE.PlaneGeometry(9.6, H, 48, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), u = ((x + 4.8) / 2.4) % 1;
      p.setZ(i, -Math.sin(Math.PI * u) * 0.16);
    }
    geo.computeVertexNormals();
    const wb = mesh(geo, std({ map: rep(windbreakT, 2, 1), rough: 0.9, side: THREE.DoubleSide, bump: 0.3 }), 0, y0 + H / 2 + 0.12, zW, g);
    wb.castShadow = true;
  }
  // festoon lights from the windbreak's end stakes to two poles on the sea side
  const P = [V(-4.8, y0 + 2.6, -2.55), V(4.8, y0 + 2.6, -2.55), V(4.8, y0 + 2.6, 2.4), V(-4.8, y0 + 2.6, 2.4)];
  [P[0], P[1]].forEach((p) => mesh(cyl(0.03, 0.035, 1.2, 6), M.darkWood, p.x, y0 + 2.0, p.z, g));
  [P[2], P[3]].forEach((p) => mesh(cyl(0.05, 0.07, 2.6, 8), M.iron, p.x, y0 + 1.3, p.z, g));
  const bulbs: THREE.BufferGeometry[] = [], wire: THREE.Vector3[] = [];
  [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]].forEach(([a, b]) => {
    const n = Math.round(P[a].distanceTo(P[b]) / 0.7);
    let prev = P[a].clone();
    for (let i = 1; i <= n; i++) {
      const t = i / n, q = P[a].clone().lerp(P[b], t);
      q.y -= Math.sin(Math.PI * t) * 0.55;
      wire.push(prev, q.clone());
      prev = q.clone();
      if (i < n) bulbs.push(ball(0.065, 8, 6).translate(q.x, q.y - 0.09, q.z));
    }
  });
  lines(wire, 0x1a1a1a, g);
  const festoonM = glow(3.4, 2.3, 1.0);
  g.add(new THREE.Mesh(mergeGeometries(bulbs)!, festoonM));
  // the host's long-john cargo bike, parked at the sea end, its box full of the day's surplus; Pip rides on top
  const pipSeat = new THREE.Object3D();
  {
    const b = new THREE.Group();
    b.position.set(4.0, y0, 0.9);
    b.rotation.y = -0.35;
    g.add(b);
    const frameM = std({ color: 0x1c7eab, rough: 0.35, metal: 0.4 });
    const wheel = (x: number, r: number) => {
      mesh(new THREE.TorusGeometry(r, 0.03, 8, 28), M.iron, x, r, 0, b);
      mesh(new THREE.TorusGeometry(r - 0.035, 0.012, 6, 28), M.brass, x, r, 0, b);
      const sp: THREE.Vector3[] = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        sp.push(V(x, r, 0), V(x + Math.cos(a) * (r - 0.03), r + Math.sin(a) * (r - 0.03), 0));
      }
      lines(sp, 0x9a9a9a, b);
      mesh(cyl(0.03, 0.03, 0.1, 8).rotateX(Math.PI / 2), M.iron, x, r, 0, b);
    };
    wheel(-1.05, 0.34); // rear
    wheel(0.95, 0.24); // small front wheel under the box
    // frame: rear triangle, the long low spine under the box, head tube and bars
    spar(V(-1.05, 0.34, 0), V(-0.55, 0.95, 0), 0.025, frameM, b);
    spar(V(-1.05, 0.34, 0), V(-0.45, 0.32, 0), 0.025, frameM, b);
    spar(V(-0.45, 0.32, 0), V(-0.55, 0.95, 0), 0.028, frameM, b);
    spar(V(-0.45, 0.32, 0), V(0.95, 0.24, 0), 0.03, frameM, b);
    spar(V(-0.55, 0.95, 0), V(-0.05, 0.88, 0), 0.025, frameM, b);
    spar(V(-0.05, 1.05, 0), V(-0.1, 0.45, 0), 0.025, frameM, b);
    spar(V(-0.15, 1.08, -0.28), V(-0.15, 1.08, 0.28), 0.015, M.iron, b);
    mesh(box(0.22, 0.05, 0.12), M.darkWood, -0.6, 1.0, 0, b); // saddle
    // the box between the bars and the front wheel
    const bx = 0.45, by = 0.62;
    mesh(box(0.9, 0.04, 0.62), M.teak, bx, by - 0.2, 0, b);
    [-1, 1].forEach((s) => mesh(box(0.9, 0.44, 0.03), M.teak, bx, by, s * 0.31, b));
    [-1, 1].forEach((s) => mesh(box(0.03, 0.44, 0.62), M.teak, bx + s * 0.45, by, 0, b));
    // crates in the box: apples, squash, greens
    [[0.2, 0xcc3f2f], [0.68, 0xe08a2a]].forEach(([x, col]) => {
      for (let i = 0; i < 9; i++) mesh(ball(0.07, 10, 8), std({ color: col, rough: 0.5 }), x - 0.12 + (i % 3) * 0.12, by + 0.06, -0.15 + Math.floor(i / 3) * 0.15, b);
    });
    for (let i = 0; i < 4; i++) {
      const lf = mesh(new THREE.ConeGeometry(0.07, 0.3, 6), std({ color: 0x3b793f, rough: 0.7 }), 0.75 + (i % 2) * 0.08, by + 0.2, -0.18 + i * 0.12, b);
      lf.rotation.z = -0.3 + i * 0.15;
    }
    pipSeat.position.set(0.45, by - 0.02, 0);
    b.add(pipSeat);
    // more crates stacked on the boards beside the bike
    [[-0.1, -0.85, 0, 0xcc3f2f], [-0.1, -0.85, 0.47, 0xd9a441], [0.75, -0.9, 0, 0x7a8a5e]].forEach(([x, z, y, col]) => {
      mesh(box(0.62, 0.42, 0.45), std({ map: plankT, color: 0xb08a5a, rough: 0.9 }), x, y + 0.21, z, b);
      for (let i = 0; i < 6; i++) mesh(ball(0.09, 10, 8), std({ color: col, rough: 0.55 }), x - 0.18 + (i % 3) * 0.18, y + 0.45, z - 0.1 + Math.floor(i / 3) * 0.2, b);
    });
  }
  // an A-board at the top of the beach, chalked for tonight
  {
    const sgn = new THREE.Group();
    sgn.position.set(-4.3, y0, 1.6);
    sgn.rotation.y = 0.4;
    g.add(sgn);
    [-1, 1].forEach((s) => {
      const leaf = new THREE.Group();
      leaf.position.set(0, 0.9, 0);
      leaf.rotation.x = -s * 0.2;
      sgn.add(leaf);
      mesh(box(0.66, 0.92, 0.04), M.darkWood, 0, -0.46, s * 0.02, leaf);
      mesh(new THREE.PlaneGeometry(0.56, 0.7).rotateY(s > 0 ? 0 : Math.PI), std({ map: signT, rough: 0.95, bump: 0 }), 0, -0.44, s * 0.045, leaf);
    });
  }
  return { group: g, festoonM, candles, pipSeat };
}

/** upright tongue-and-groove boards for the huts, pale so the paint tints them */
const vboardT = tex(256, 256, (g, w, h) => {
  g.fillStyle = "#ece6da";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = i % 2 ? "rgba(90,70,50,.12)" : "rgba(255,255,255,.28)";
    const x = rnd() * w;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + rnd() * 3 - 1.5, h);
    g.stroke();
  }
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = "rgba(30,20,10,.5)";
    g.fillRect(x, 0, 2, h);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(x + 2, 0, 1, h);
  }
});
age(vboardT, { streak: 0.25, blot: 0.6 });
const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");
/** the poster on a hut's back wall: what the project was, lit when the doors open */
function posterT(name: string, line: string, accent: number) {
  return tex(256, 360, (g, w, h) => {
    g.fillStyle = "#f6efe2";
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 500, ["#d9cdb6", "#fffaf0"], 2);
    g.fillStyle = hex(accent);
    g.fillRect(0, 0, w, 64);
    g.fillRect(18, h - 30, w - 36, 6);
    g.textAlign = "center";
    g.fillStyle = "#1f2420";
    let size = 34;
    g.font = `bold ${size}px Georgia, serif`;
    while (g.measureText(name).width > w - 30 && size > 18) g.font = `bold ${--size}px Georgia, serif`;
    g.fillText(name, w / 2, 112);
    g.font = "19px Georgia, serif";
    g.fillStyle = "#3a3f3a";
    const words = line.split(" ");
    let row = "", y = 158;
    for (const wd of words) {
      const t = row ? row + " " + wd : wd;
      if (g.measureText(t).width > w - 40) {
        g.fillText(row, w / 2, y);
        row = wd;
        y += 26;
      } else row = t;
    }
    if (row) g.fillText(row, w / 2, y);
  });
}
/** the name painted on the board over a hut's door */
function nameT(name: string, ground: number) {
  return tex(512, 96, (g, w, h) => {
    g.fillStyle = hex(ground);
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.7)";
    g.lineWidth = 4;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#f7f1e6";
    g.textAlign = "center";
    g.textBaseline = "middle";
    let size = 46;
    g.font = `bold ${size}px Georgia, serif`;
    while (g.measureText(name).width > w - 40 && size > 20) g.font = `bold ${--size}px Georgia, serif`;
    g.fillText(name, w / 2, h / 2 + 2);
  });
}
const stripeT = (cols: string[]) =>
  tex(128, 128, (g, w, h) => {
    const n = cols.length * 2;
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[i % cols.length];
      g.fillRect((i * w) / n, 0, w / n + 1, h);
    }
    speckle(g, w, h, 300, ["#fff", "#000"], 1);
  });

export type HutProject = { name: string; line: string };
/** a terrace of Hove-style beach huts on a concrete promenade, one for each project that came before, and the last to
 * let. Each is hollow: its doors swing open on a poster of the project lit inside. Doors face +z. */
export function buildHuts(projects: HutProject[], toLet = true) {
  const g = new THREE.Group();
  const colours = [0xc67139, 0x6aa7a8, 0xf2c14e, 0xd9667b, 0x8fb0d9, 0x7a8a5e, 0xf4eee3];
  const doorCols = [0x2f5d73, 0xf4eee3, 0x3b793f, 0xf4eee3, 0xcc3f2f, 0xf4eee3, 0x1c7eab];
  // toLet: the seventh hut stands to let, as on the portfolio; without it (the race game) a seventh board is shown instead
  const list = toLet ? [...projects.slice(0, 6), { name: "To let", line: "Your project could be next. Say hello at the medallion in the strait." }] : projects.slice(0, 7);
  // the promenade: a concrete apron with a kerb, stepping down to the shingle at the front
  const conc = std({ map: rep(parasT, 6, 1), color: 0xcfc8ba, rough: 0.95 });
  mesh(box(27.5, 0.5, 6.2), conc, 0, 0.0, 0.4, g);
  mesh(box(27.5, 0.22, 0.8), conc, 0, -0.18, 3.9, g);
  mesh(box(27.5, 1.6, 6.0), conc, 0, -1.05, 0.5, g); // its footing, down into the beach where the ground falls away
  const W = 2.8, D = 3.2, H = 2.3, Y0 = 0.6, rise = 0.95, half = W / 2 + 0.22;
  const slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  const huts: { doors: THREE.Group[]; inside: THREE.MeshBasicMaterial; lit: THREE.MeshBasicMaterial[] }[] = [];
  const felt = [std({ color: 0x3a4648, rough: 0.85 }), std({ color: 0xf3efe6, rough: 0.7 })];
  const gableS = new THREE.Shape();
  gableS.moveTo(-W / 2, 0);
  gableS.lineTo(W / 2, 0);
  gableS.lineTo(0, rise * (W / 2 / half));
  gableS.closePath();
  const gableG = new THREE.ExtrudeGeometry(gableS, { depth: 0.08, bevelEnabled: false });
  list.forEach((p, i) => {
    const c = colours[i], h = new THREE.Group();
    h.position.set(-10.8 + i * 3.6, 0, 0);
    g.add(h);
    const paint = std({ map: rep(vboardT, 2, 1), color: c, rough: 0.72, bump: 0.5 });
    // a timber base on bearers, raising the floor off the promenade
    mesh(box(W + 0.1, 0.3, D + 0.1), M.darkWood, 0, 0.4, 0, h);
    // walls: back, sides, and a front with the doorway left open
    mesh(box(W, H, 0.08), paint, 0, Y0 + H / 2, -D / 2 + 0.04, h);
    [-1, 1].forEach((sd) => mesh(box(0.08, H, D), paint, sd * (W / 2 - 0.04), Y0 + H / 2, 0, h));
    const dw = 1.3, dh = 1.95, jamb = (W - dw) / 2;
    [-1, 1].forEach((sd) => mesh(box(jamb, H, 0.08), paint, sd * (dw / 2 + jamb / 2), Y0 + H / 2, D / 2 - 0.04, h));
    mesh(box(dw, H - dh, 0.08), paint, 0, Y0 + dh + (H - dh) / 2, D / 2 - 0.04, h);
    // gables front and back, and the roof: two felted slabs with white bargeboards and a finial
    [D / 2 - 0.08, -D / 2].forEach((z) => mesh(gableG, paint, 0, Y0 + H, z, h));
    [-1, 1].forEach((sd) => {
      const r = mesh(box(slope, 0.08, D + 0.5), felt[i % 2], (sd * half) / 2, Y0 + H + rise / 2 + 0.04, 0, h);
      r.rotation.z = -sd * ang;
      [1, -1].forEach((zs) => {
        const bb = mesh(box(slope, 0.2, 0.05), M.white, (sd * half) / 2, Y0 + H + rise / 2 - 0.02, zs * (D / 2 + 0.27), h);
        bb.rotation.z = -sd * ang;
      });
    });
    mesh(box(0.1, 0.06, D + 0.55), felt[i % 2], 0, Y0 + H + rise + 0.07, 0, h);
    mesh(cyl(0.035, 0.05, 0.5, 6), M.white, 0, Y0 + H + rise - 0.05, D / 2 + 0.3, h);
    // white corner boards
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => mesh(box(0.1, H, 0.1), M.white, sx * (W / 2 - 0.02), Y0 + H / 2, sz * (D / 2 - 0.02), h)));
    // the name board over the door
    mesh(new THREE.PlaneGeometry(1.5, 0.28), std({ map: nameT(p.name, doorCols[i] === 0xf4eee3 ? 0x2f3b3e : doorCols[i]), rough: 0.6, bump: 0 }), 0, Y0 + dh + 0.2, D / 2 + 0.01, h);
    // inside: a lining that warms when the doors open, the poster on the back wall, a shelf of jars and a stool
    const lining = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
    lining.userData.base = new THREE.Color(0.42, 0.32, 0.22);
    const room = mesh(box(W - 0.18, H - 0.04, D - 0.18), lining, 0, Y0 + H / 2, 0, h);
    room.castShadow = false;
    const poster = new THREE.MeshBasicMaterial({ map: posterT(p.name, p.line, c === 0xf4eee3 ? 0xc67139 : c), color: 0x000000 });
    poster.userData.base = new THREE.Color(1, 0.96, 0.88);
    mesh(new THREE.PlaneGeometry(1.15, 1.6), poster, 0, Y0 + 1.3, -D / 2 + 0.1, h).castShadow = false;
    const shelfM = new THREE.MeshBasicMaterial({ color: 0x000000 });
    shelfM.userData.base = new THREE.Color(0.55, 0.4, 0.26);
    mesh(box(0.9, 0.04, 0.25), shelfM, -0.75 + (i % 2) * 1.5, Y0 + 1.35, -D / 2 + 0.25, h).castShadow = false;
    const jarM = new THREE.MeshBasicMaterial({ color: 0x000000 });
    jarM.userData.base = new THREE.Color(new THREE.Color(colours[(i + 3) % 7]).multiplyScalar(0.8));
    for (let k = 0; k < 3; k++) mesh(cyl(0.06, 0.06, 0.16, 8), jarM, -0.75 + (i % 2) * 1.5 - 0.28 + k * 0.28, Y0 + 1.45, -D / 2 + 0.25, h).castShadow = false;
    const inside = glow(0.5, 0.33, 0.14); // the bulb under the ridge
    mesh(ball(0.07, 10, 8), inside, 0, Y0 + H - 0.15, 0.2, h).castShadow = false;
    // the doors, cross-braced, and the step up to them
    const doorM = std({ map: rep(vboardT, 1, 1), color: doorCols[i], rough: 0.65, bump: 0.5 });
    const doors = [-1, 1].map((s) => {
      const hinge = new THREE.Group();
      hinge.position.set(s * (dw / 2), Y0 + dh / 2, D / 2);
      h.add(hinge);
      mesh(box(dw / 2 - 0.01, dh, 0.05), doorM, (-s * dw) / 4, 0, 0, hinge);
      [-0.7, 0.7].forEach((y) => mesh(box(dw / 2 - 0.08, 0.1, 0.03), doorM, (-s * dw) / 4, y, 0.04, hinge));
      const br = mesh(box(0.08, 1.45, 0.03), doorM, (-s * dw) / 4, 0, 0.04, hinge);
      br.rotation.z = s * 0.5;
      mesh(ball(0.035, 8, 6), M.brass, -s * (dw / 2 - 0.08), 0.02, 0.06, hinge);
      return hinge;
    });
    mesh(box(1.5, 0.16, 0.5), M.teak, 0, 0.33, D / 2 + 0.3, h);
    huts.push({ doors, inside, lit: [lining, poster, shelfM, jarM] });
  });
  // bunting along the terrace front, under the eaves
  {
    const cols = [0xc67139, 0xfaf7f2, 0x7a8a5e, 0x1c7eab, 0xf2c14e, 0xcc3f2f];
    const flag = new THREE.BufferGeometry().setFromPoints([V(-0.13, 0, 0), V(0.13, 0, 0), V(0, -0.3, 0)]);
    flag.computeVertexNormals();
    const mats = cols.map((c) => std({ color: c, rough: 0.9, side: THREE.DoubleSide }));
    const y = Y0 + H + 0.1, z = D / 2 + 0.55;
    for (let k = 0; k < 6; k++) {
      const x0 = -10.8 + k * 3.6, x1 = x0 + 3.6;
      const pts = Array.from({ length: 9 }, (_, j) => V(x0 + ((x1 - x0) * j) / 8, y - Math.sin((Math.PI * j) / 8) * 0.35, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      mesh(new THREE.TubeGeometry(curve, 12, 0.008, 4), M.iron, 0, 0, 0, g).castShadow = false;
      for (let j = 1; j < 8; j++) {
        const f = mesh(flag, mats[(k * 7 + j) % mats.length], 0, 0, 0, g);
        f.position.copy(curve.getPoint(j / 8));
        f.castShadow = false;
      }
    }
  }
  // deckchairs in striped canvas
  const chair = (x: number, z: number, r: number, cols: string[]) => {
    const d = new THREE.Group();
    d.position.set(x, 0.25, z);
    d.rotation.y = r;
    g.add(d);
    const canvasM = std({ map: stripeT(cols), rough: 0.95, side: THREE.DoubleSide, bump: 0 });
    const seat = mesh(new THREE.PlaneGeometry(0.5, 1.3, 1, 6), canvasM, 0, 0.45, 0, d);
    const pos = seat.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) pos.setZ(k, -Math.sin(((pos.getY(k) + 0.65) / 1.3) * Math.PI) * 0.12);
    seat.geometry.computeVertexNormals();
    seat.rotation.x = -0.95;
    [-0.29, 0.29].forEach((s) => {
      mesh(box(0.04, 0.04, 1.45), M.wood, s, 0.45, 0, d).rotation.x = -0.95 + Math.PI / 2 - Math.PI / 2;
      const leg = mesh(box(0.04, 0.04, 1.05), M.wood, s, 0.3, 0.15, d);
      leg.rotation.x = 0.75;
    });
    mesh(box(0.62, 0.04, 0.04), M.wood, 0, 0.03, 0.55, d);
  };
  chair(-5.6, 2.9, 0.35, ["#C67139", "#FAF7F2"]);
  chair(-4.5, 3.0, -0.15, ["#1C7EAB", "#FAF7F2"]);
  chair(6.6, 2.9, 0.25, ["#7A8A5E", "#F2C14E"]);
  // a folding table with a kettle and mugs outside the second hut
  {
    const t = new THREE.Group();
    t.position.set(-7.2, 0.25, 2.7);
    g.add(t);
    mesh(box(0.7, 0.04, 0.5), M.white, 0, 0.62, 0, t);
    [-1, 1].forEach((s) => (mesh(box(0.03, 0.75, 0.03), M.iron, s * 0.3, 0.3, 0, t).rotation.z = s * 0.35));
    mesh(cyl(0.08, 0.1, 0.18, 12), M.brass, -0.15, 0.73, 0, t);
    [0.05, 0.17, 0.27].forEach((x, k) => mesh(cyl(0.035, 0.035, 0.08, 10), [M.terracotta, M.cream, M.teal][k], x, 0.68, (k - 1) * 0.08, t));
  }
  // a surfboard against the fifth hut, a bucket and spade, and a lifebuoy on its post at the end of the terrace
  {
    const sb = mesh(new THREE.CapsuleGeometry(0.24, 1.6, 6, 12), std({ color: 0xfaf7f2, rough: 0.4 }), 3.6 + 1.62, 1.55, 1.2, g);
    sb.scale.set(1, 1, 0.18);
    sb.rotation.set(0, Math.PI / 2, -0.22);
    const stripe = mesh(box(0.06, 1.9, 0.07), M.terracotta, 3.6 + 1.66, 1.55, 1.2, g);
    stripe.rotation.z = -0.22;
    const bucket = mesh(cyl(0.13, 0.1, 0.22, 14), std({ color: 0xcc3f2f, rough: 0.5 }), 1.9, 0.36, 3.3, g);
    bucket.castShadow = true;
    const spade = mesh(box(0.03, 0.55, 0.03), M.wood, 2.1, 0.5, 3.35, g);
    spade.rotation.z = -0.4;
    mesh(box(0.14, 0.16, 0.02), std({ color: 0x1c7eab, rough: 0.5 }), 2.0, 0.32, 3.35, g);
    const post = new THREE.Group();
    post.position.set(13.2, 0.25, 2.8);
    g.add(post);
    mesh(box(0.12, 1.7, 0.12), M.white, 0, 0.85, 0, post);
    mesh(box(0.8, 0.9, 0.06), std({ color: 0xcc3f2f, rough: 0.6 }), 0, 1.2, 0.06, post);
    const ring = mesh(new THREE.TorusGeometry(0.28, 0.07, 10, 24), std({ color: 0xe8772e, rough: 0.6 }), 0, 1.2, 0.14, post);
    [0, 1, 2, 3].forEach((k) => {
      const b = mesh(new THREE.TorusGeometry(0.28, 0.075, 6, 4, 0.35), M.white, 0, 1.2, 0.14, post);
      b.rotation.z = k * (Math.PI / 2) - 0.17;
    });
    ring.castShadow = true;
  }
  return { group: g, huts };
}

/** a lighthouse with a weather vane and a spinning anemometer: the Weather Dashboard */
export function buildLighthouse() {
  const g = new THREE.Group();
  const rock = mesh(new THREE.DodecahedronGeometry(4.6, 1), std({ color: 0x6a625a, rough: 1 }), 0, 0.2, 0, g);
  rock.scale.set(1.3, 0.5, 1.2);
  mesh(cyl(3.0, 3.5, 1.4, 20), M.stone, 0, 2.0, 0, g);
  const bands = tex(64, 256, (c, w, h) => {
    c.fillStyle = "#f3efe6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#c2552b";
    c.fillRect(0, 44, w, 46);
    c.fillRect(0, 150, w, 46);
  });
  bands.wrapS = bands.wrapT = THREE.ClampToEdgeWrapping;
  mesh(cyl(1.55, 2.6, 15, 28), std({ map: bands, rough: 0.55 }), 0, 10.2, 0, g);
  mesh(box(0.1, 1.9, 0.9), M.teal, 2.5, 3.7, 0, g);
  [7, 11, 15].forEach((y, i) => mesh(box(0.1, 0.8, 0.45), std({ color: 0x1a2a30, rough: 0.2, metal: 0.5 }), 2.2 - i * 0.22, y, 0, g));
  mesh(cyl(2.5, 2.2, 0.3, 24), M.iron, 0, 17.85, 0, g);
  const railT = mesh(new THREE.TorusGeometry(2.4, 0.04, 6, 36), M.iron, 0, 18.9, 0, g);
  railT.rotation.x = Math.PI / 2;
  for (let i = 0; i < 16; i++) mesh(cyl(0.03, 0.03, 1, 5), M.iron, Math.cos((i / 16) * 6.283) * 2.4, 18.4, Math.sin((i / 16) * 6.283) * 2.4, g);
  const glass = mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.1, 12, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xeaf6f6, roughness: 0.05, transmission: 0.85, thickness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 0, 19.05, 0, g);
  glass.castShadow = false;
  const lampM = glow(5, 4.2, 2.4);
  const lampBall = mesh(ball(0.5), lampM, 0, 19.05, 0, g);
  lampBall.castShadow = false;
  mesh(new THREE.ConeGeometry(1.7, 1.4, 12), M.sage, 0, 20.8, 0, g);
  mesh(ball(0.22), M.gold, 0, 21.6, 0, g);
  // the beam sweeps; two soft cones back to back
  const beam = new THREE.Group();
  beam.position.y = 19.05;
  g.add(beam);
  const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.0, 0.9, 0.6), transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  [-1, 1].forEach((s) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(4, 70, 20, 1, true), beamM);
    c.rotation.z = (s * Math.PI) / 2;
    c.position.x = s * 35;
    beam.add(c);
  });
  // weather vane and anemometer
  const vane = new THREE.Group();
  vane.position.y = 22.5;
  g.add(vane);
  mesh(cyl(0.03, 0.03, 1.8, 6), M.iron, 0, -0.5, 0, g).position.y = 22.2;
  mesh(box(1.5, 0.05, 0.05), M.gold, 0, 0.3, 0, vane);
  mesh(new THREE.ConeGeometry(0.14, 0.4, 4), M.gold, 0.85, 0.3, 0, vane).rotation.z = -Math.PI / 2;
  mesh(box(0.4, 0.3, 0.03), M.gold, -0.7, 0.3, 0, vane);
  const cups = new THREE.Group();
  cups.position.y = 23.3;
  g.add(cups);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    mesh(box(0.5, 0.03, 0.03), M.iron, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, cups).rotation.y = -a;
    mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI), M.brass, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, cups).rotation.y = -a;
  }
  // the keeper's cottage
  mesh(box(5, 2.6, 3.6), M.plaster, -5.4, 2.6, 0.6, g);
  const cr = roofTier(0.3, 3.2, 1.6, std({ color: 0x3a4648, rough: 0.7 }), 3.9, g, 0.62);
  cr.parent!.position.set(-5.4, 0, 0.6);
  mesh(box(0.08, 1.7, 0.8), M.teal, -2.88, 2.2, 0.6, g);
  return { group: g, beam, vane, cups, lampM, beamM };
}

// ---------- planting ----------
const frondT = tex(256, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.lineCap = "round";
  for (let x = 6; x < w - 4; x += 5) {
    const len = (h / 2 - 3) * Math.sin(Math.PI * Math.min(1, (x / w) * 0.86 + 0.14)) * (0.8 + rnd() * 0.2);
    g.strokeStyle = `rgb(${46 + rnd() * 40},${96 + rnd() * 50},${30 + rnd() * 20})`;
    g.lineWidth = 3.4;
    [-1, 1].forEach((s) => {
      g.beginPath();
      g.moveTo(x, h / 2);
      g.lineTo(x + 12, h / 2 + s * len);
      g.stroke();
    });
  }
  g.strokeStyle = "#8a8a3a";
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(w, h / 2);
  g.stroke();
});
frondT.wrapS = frondT.wrapT = THREE.ClampToEdgeWrapping;

type Spot = { x: number; z: number; y: number; r: number };
const dummy = new THREE.Object3D();
function instances(geo: THREE.BufferGeometry, mat: THREE.Material, spots: Spot[], place: (s: Spot, o: THREE.Object3D, c: THREE.Color) => void, tint = false) {
  const im = new THREE.InstancedMesh(geo, mat, spots.length);
  const c = new THREE.Color();
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    c.setRGB(1, 1, 1);
    place(s, dummy, c);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    if (tint) im.setColorAt(i, c);
  });
  im.castShadow = im.receiveShadow = true;
  return im;
}

export function buildPalms(spots: Spot[]) {
  const curve = new THREE.CatmullRomCurve3([V(0, -0.4, 0), V(0.3, 3, 0), V(0.9, 6, 0), V(1.9, 8.8, 0)]);
  const nuts = [0, 1, 2, 3].map((i) => ball(0.2, 8, 6).translate(1.9 + Math.cos(i * 1.6) * 0.28, 8.45, Math.sin(i * 1.6) * 0.28));
  const trunk = mergeGeometries([new THREE.TubeGeometry(curve, 12, 0.22, 7), ...nuts])!;
  const fronds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 15; i++) {
    const inner = i >= 10;
    const L = inner ? 3.6 : 5.2, f = new THREE.PlaneGeometry(L, 1.7, 10, 2);
    const p = f.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k) + L / 2, wy = p.getY(k), t = x / L;
      const rise = inner ? 1.9 * t - 0.9 * t * t : 1.1 * t - 2.6 * t * t;
      p.setXYZ(k, x, rise - Math.abs(wy) * 0.35, wy);
    }
    f.rotateY((i / (inner ? 5 : 10)) * Math.PI * 2 + (inner ? 0.3 : 0) + rnd() * 0.3);
    f.translate(1.9, 8.8, 0);
    fronds.push(f);
  }
  const crown = mergeGeometries(fronds)!;
  crown.computeVertexNormals();
  const place = (s: Spot, o: THREE.Object3D) => {
    o.rotation.y = s.r * Math.PI * 2;
    o.scale.setScalar(0.75 + ((s.r * 7) % 1) * 0.6);
  };
  const g = new THREE.Group();
  g.add(instances(trunk, std({ color: 0x7c6a55, rough: 1 }), spots, place));
  g.add(instances(crown, new THREE.MeshStandardMaterial({ map: frondT, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75 }), spots, place));
  return g;
}

/** a spray of leaves on clear ground: the canopy is built from many of these, so its edge is leaves, not a ball */
const sprayT = tex(512, 512, (g, w, h) => {
  // a spray of real leaves: pointed blades on short stalks, each with a paler midrib and its own shade of near-white
  // green (the tree's colour tints them), the inner ones darker as they sit in the shade of the outer ones
  g.clearRect(0, 0, w, h);
  const leaf = (x: number, y: number, len: number, wid: number, a: number, v: number, depth: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const k = 0.72 + 0.28 * depth;
    g.fillStyle = `rgb(${(140 + v * 95) * k},${(160 + v * 90) * k},${(105 + v * 70) * k})`;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.45, -wid, len, 0);
    g.quadraticCurveTo(len * 0.45, wid, 0, 0);
    g.fill();
    g.strokeStyle = `rgba(255,255,240,${0.18 + v * 0.15})`;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(len * 0.05, 0);
    g.lineTo(len * 0.9, 0);
    g.stroke();
    g.restore();
  };
  // twigs first, then leaves along them, back to front
  for (let t = 0; t < 7; t++) {
    const a0 = rnd() * Math.PI * 2, L = 120 + rnd() * 90, cx = w / 2, cy = h / 2;
    g.strokeStyle = "rgba(90,70,50,.9)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - Math.cos(a0) * 40, cy - Math.sin(a0) * 40);
    g.lineTo(cx + Math.cos(a0) * L, cy + Math.sin(a0) * L);
    g.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const depth = i / 260, a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 215;
    leaf(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 26 + rnd() * 26, 7 + rnd() * 6, rnd() * Math.PI * 2, rnd(), depth);
  }
});
sprayT.wrapS = sprayT.wrapT = THREE.ClampToEdgeWrapping;

/**
 * One tree: a trunk that forks, and a crown of leaf sprays set on a few overlapping lobes. Every spray's normal points
 * out from its lobe's middle, so the crown takes the light as one soft round mass while its outline stays ragged.
 * spread > 1 gives the low, wide crown of a tree grown in sea wind.
 */
function treeGeometry(spread: number) {
  const sprays: THREE.BufferGeometry[] = [];
  const lobes = [[0, 5.2, 0, 2.5], [1.9, 4.5, 0.5, 1.9], [-1.6, 4.4, -0.9, 1.8], [0.3, 6.3, 1.0, 1.5], [-0.5, 4.2, 1.7, 1.6], [0.8, 4.1, -1.7, 1.5]];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), n = new THREE.Vector3();
  lobes.forEach(([lx, ly, lz, lr]) => {
    const count = Math.round(lr * lr * (COARSE ? 6 : 9.5));
    for (let i = 0; i < count; i++) {
      // points over the lobe's shell, a few sunk inside so no gap shows the far side
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = lr * (0.62 + rnd() * 0.42), s = Math.sqrt(1 - u * u);
      n.set(s * Math.cos(a), u * 0.8 + 0.12, s * Math.sin(a)).normalize();
      const size = 1.15 + rnd() * 0.9, g = new THREE.PlaneGeometry(size, size);
      q.setFromEuler(e.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3));
      g.applyQuaternion(q);
      g.translate((lx + n.x * rr) * spread, ly * (spread > 1 ? 0.82 : 1) + n.y * rr * (spread > 1 ? 0.7 : 1), (lz + n.z * rr) * spread);
      const nrm = g.attributes.normal as THREE.BufferAttribute, shade = (0.5 + 0.5 * Math.min(1, Math.max(0, n.y * 0.7 + 0.55)) * (0.75 + 0.25 * (rr / lr))) * (0.85 + rnd() * 0.3);
      const col = new Float32Array(12);
      for (let k = 0; k < 4; k++) {
        nrm.setXYZ(k, n.x, n.y * 0.9 + 0.25, n.z);
        col.set([shade, shade, shade], k * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      sprays.push(g);
    }
  });
  const crown = mergeGeometries(sprays)!;
  crown.normalizeNormals();
  // the trunk leans a little and forks into three boughs that reach into the lobes
  const limb = (a: number[], b: number[], r0: number, r1: number) => {
    const A = V(a[0], a[1], a[2]), B = V(b[0], b[1], b[2]), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    return g;
  };
  const k = spread > 1 ? 0.82 : 1;
  // a bough out to every lobe, so wherever the crown thins a branch shows through it as on a real tree
  const boughs = lobes.map(([lx, ly, lz, lr]) => limb([0.15, 2.6 * k, 0.05], [lx * spread * 0.8, (ly - lr * 0.3) * k, lz * spread * 0.8], 0.15, 0.05));
  const trunk = mergeGeometries([
    ...boughs,
    limb([0, -0.4, 0], [0.15, 2.6 * k, 0.05], 0.34, 0.24),
    limb([0.15, 2.6 * k, 0.05], [1.5 * spread, 4.3 * k, 0.4 * spread], 0.2, 0.09),
    limb([0.15, 2.6 * k, 0.05], [-1.3 * spread, 4.2 * k, -0.7 * spread], 0.19, 0.09),
    limb([0.15, 2.6 * k, 0.05], [0.1, 5.0 * k, 0.5], 0.21, 0.09),
  ])!;
  return { crown, trunk };
}
/** broadleaf trees. west: the tall dark crowns of a wet island. east: lower, wider and greyer, shaped by the sea wind */
export function buildTrees(spots: Spot[], west: boolean) {
  const { crown, trunk } = treeGeometry(west ? 1 : 1.28);
  const place = (s: Spot, o: THREE.Object3D, c: THREE.Color) => {
    o.rotation.y = s.r * 6.283;
    const k = (west ? 0.85 : 0.7) + ((s.r * 13) % 1) * (west ? 0.85 : 0.6);
    o.scale.set(k, k * (0.9 + ((s.r * 5) % 1) * 0.3), k);
    const v = (s.r * 3) % 1;
    if (west) c.setRGB(0.2 + v * 0.1, 0.42 + v * 0.16, 0.12 + v * 0.06);
    else c.setRGB(0.42 + v * 0.1, 0.5 + v * 0.1, 0.27 + v * 0.07);
  };
  const g = new THREE.Group();
  g.add(instances(trunk, rockSurface(new THREE.MeshStandardMaterial({ color: 0x5a4433, roughness: 1 }), 0.6), spots, place)); // bark: the stone grain reads as fissured bark at this size
  const leaves = instances(crown, new THREE.MeshStandardMaterial({ map: sprayT, alphaTest: 0.5, vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), spots, place, true);
  // shadows are cut to the leaves too, so the ground under a tree is dappled, not a blot
  leaves.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: sprayT, alphaTest: 0.5 });
  g.add(leaves);
  return g;
}
/** a groyne: the timber breakwaters that comb Brighton's shingle, running from the beach down into the sea along +x */
export function buildGroyne(len = 15) {
  const g = new THREE.Group();
  const wet = std({ map: rep(plankT, 5, 1), color: 0x5a4a3c, rough: 0.7 }), post = std({ map: woodT, color: 0x4a3d32, rough: 0.75 });
  const parts: THREE.BufferGeometry[] = [], posts: THREE.BufferGeometry[] = [];
  // the wall steps down toward the sea, as each bay is a plank lower than the last
  for (let i = 0; i < len / 2.5; i++) {
    const x = i * 2.5, top = 1.25 - i * 0.2;
    parts.push(box(2.5, 2.6, 0.16).translate(x + 1.25, top - 1.3, 0));
    posts.push(box(0.3, 3.4, 0.3).translate(x, top - 1.2, 0.2), box(0.3, 3.4, 0.3).translate(x, top - 1.2, -0.2));
  }
  posts.push(cyl(0.2, 0.22, 4.4, 8).translate(len + 0.1, 0.2, 0));
  mesh(mergeGeometries(parts)!, wet, 0, 0, 0, g);
  mesh(mergeGeometries(posts)!, post, 0, 0, 0, g);
  // a marker on the seaward post, green over the weed line
  mesh(cyl(0.21, 0.21, 0.5, 8), std({ color: 0x3f6b3a, rough: 0.6 }), len + 0.1, 2.15, 0, g);
  return g;
}

/** a raised bed of the sort an allotment is made of: what Windfall's suppers are cooked from. Long side along x. */
export function buildPlanter(seed = 0) {
  const g = new THREE.Group();
  const timber = std({ map: rep(plankT, 2, 1), color: 0x8a6e4e, rough: 0.9 });
  mesh(box(2.6, 0.5, 1.2), timber, 0, 0.25, 0, g);
  mesh(box(2.4, 0.06, 1.0), std({ color: 0x2e2218, rough: 1, bump: 0 }), 0, 0.5, 0, g);
  const leaves: THREE.BufferGeometry[] = [], fruit: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const x = -1.0 + (i % 6) * 0.4, z = i < 6 ? -0.26 : 0.26, k = 0.75 + (((i + seed) * 0.37) % 1) * 0.5;
    leaves.push(ball(0.2, 8, 6).scale(1, 0.85 * k, 1).translate(x, 0.6 + 0.08 * k, z));
    if ((i + seed) % 3 === 0) fruit.push(ball(0.07, 8, 6).translate(x + 0.1, 0.72, z + 0.08));
  }
  mesh(mergeGeometries(leaves)!, std({ color: seed % 2 ? 0x4f7a34 : 0x6a8f3c, rough: 0.85, bump: 0 }), 0, 0, 0, g);
  if (fruit.length) mesh(mergeGeometries(fruit)!, std({ color: seed % 2 ? 0xd9482f : 0xf2a03a, rough: 0.5, bump: 0 }), 0, 0, 0, g);
  return g;
}

/** the soft shadow a building keeps round its own foot, whatever the sun is doing: without it a model sits on the ground like a toy on a table */
const shadeT = tex(128, 128, (g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, "rgba(0,0,0,.62)");
  grd.addColorStop(0.55, "rgba(0,0,0,.4)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
});
export function groundShade(r: number) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
  m.renderOrder = 1;
  return m;
}

/** a boulder: a ball pushed out of round by a few broad swells, so it reads as worn by water, not broken */
function boulder() {
  // a weathered stone: lumpy all over, then split along a few flat planes the way rock really breaks
  const raw = new THREE.IcosahedronGeometry(1, 4);
  raw.deleteAttribute("normal");
  raw.deleteAttribute("uv");
  const g = mergeVertices(raw, 1e-3);
  const p = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const cuts = [V(0.2, 1, 0.1), V(1, 0.15, 0.3), V(-0.6, 0.3, 0.8), V(-0.3, -0.2, -1), V(0.7, -0.5, -0.5), V(-1, 0.6, -0.2)].map((n) => n.normalize());
  const offs = [0.72, 0.8, 0.86, 0.78, 0.9, 0.84];
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let k = 1 + 0.16 * Math.sin(x * 2.3 + y * 1.7) * Math.cos(z * 2.1 + x * 1.3) + 0.08 * Math.sin(y * 3.9 + z * 2.6) + 0.03 * Math.sin(x * 9 + z * 7) * Math.cos(y * 8) + 0.012 * Math.sin(x * 23 + y * 19 + z * 17);
    d.set(x, y, z).normalize();
    cuts.forEach((n, j) => {
      const dn = d.dot(n);
      if (dn > 0.05 && k * dn > offs[j]) k = offs[j] / dn + 0.006 * Math.sin(x * 31 + z * 27); // a split face, not quite flat
    });
    p.setXYZ(i, d.x * k, d.y * k, d.z * k);
    const shade = 0.6 + 0.4 * Math.min(1, Math.max(0, d.y * 0.7 + 0.5));
    col.set([shade, shade, shade], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** stone up close: a grain of mineral flecks and hairline cracks, darker in the hollows, with lichen and a paler
 *  weathered skin on the faces that look up at the sky. Worked out from where each point is in the world, so no two
 *  rocks match and nothing needs unwrapping. */
export function rockSurface(mat: THREE.MeshStandardMaterial, lichen = 1) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRP;\nvarying vec3 vRN;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
mat4 rM = modelMatrix;
#ifdef USE_INSTANCING
rM = modelMatrix * instanceMatrix;
#endif
vRP = (rM * vec4(transformed, 1.0)).xyz;
vRN = normalize(mat3(rM) * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vRP;
varying vec3 vRN;
float rH;
float rHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(rHash(i), rHash(i + vec3(1,0,0)), f.x), mix(rHash(i + vec3(0,1,0)), rHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(rHash(i + vec3(0,0,1)), rHash(i + vec3(1,0,1)), f.x), mix(rHash(i + vec3(0,1,1)), rHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 rBump(vec3 p, vec3 n, vec2 dH, float fd) {
  vec3 sx = normalize(dFdx(p)), sy = normalize(dFdy(p));
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * fd;
  return normalize(abs(det) * n - sign(det) * (dH.x * r1 + dH.y * r2));
}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec3 q = vRP * 1.7;
  float n1 = rNoise(q), n2 = rNoise(q * 3.1 + 7.0), n3 = rNoise(q * 9.7 + 3.0), n4 = rNoise(q * 27.0);
  float crack = smoothstep(0.035, 0.0, abs(rNoise(q * 1.3 + 11.0) - 0.5)) * 0.8 + smoothstep(0.03, 0.0, abs(n2 - 0.5)) * 0.4;
  rH = n1 * 0.45 + n2 * 0.3 + n3 * 0.17 + n4 * 0.08 - crack * 0.35;
  float fleck = smoothstep(0.82, 0.95, n4) * 0.25 - smoothstep(0.25, 0.1, n4) * 0.12;
  diffuseColor.rgb *= 0.72 + 0.5 * rH + fleck;
  float up = smoothstep(0.35, 0.9, vRN.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + 0.03, up * 0.35); // the weathered top
  float li = smoothstep(0.62, 0.72, rNoise(vRP * 2.3 + 5.0) * 0.7 + n3 * 0.3) * up * ${lichen.toFixed(2)};
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.6, 0.38), vec3(0.78, 0.62, 0.3), n2), li * 0.75);
}`
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nnormal = rBump(-vViewPosition, normal, vec2(dFdx(rH), dFdy(rH)) * 2.2, faceDirection);"
      );
  };
  return mat;
}
export function buildRocks(spots: Spot[]) {
  // dark basalt on the volcanic island, brown flint on the other, every one a little lighter on top where the weather reaches it
  return instances(
    boulder(),
    rockSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })),
    spots,
    (s, o, c) => {
      o.rotation.set(s.r * 3, s.r * 7, s.r * 5);
      const k = 0.5 + ((s.r * 11) % 1) * 1.6;
      o.scale.set(k * 1.35, k * 0.66, k * 1.05);
      const v = ((s.r * 3) % 1) * 0.1;
      if (s.x < 0) c.setRGB(0.2 + v, 0.185 + v, 0.175 + v);
      else c.setRGB(0.33 + v, 0.29 + v, 0.24 + v);
    },
    true,
  );
}
