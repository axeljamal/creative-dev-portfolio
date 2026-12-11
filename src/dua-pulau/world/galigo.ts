// Ships from I La Galigo, the Bugis epic, built from the reference panels of Axelle's La Galigo project
// (~/Apps/la-galigo/art/concept/epic-things) and nothing else: every part below is on the panel or in its text.
// They load only when chosen in the ship chooser, and keep the pinisi's length (28), keel and waterline, so one hull
// shape serves them all in the collisions.
//
// Batara Lattuq's golden ship (panel 13, "13-lattuq-ship.png"): a golden ship with a golden mast, a golden outrigger
// with an ivory float, and one large sail of his teal cloth with gold naga dragons, crescent moons and stars, a band of
// gold lozenges along its foot (the cloth itself, la-galigo-fabrics/07-batara-lattuq-fabric.png, is the sail's
// texture). "The ship lights the sea like a rainbow or the moon": her gold glows as the light goes. On the panel: a long
// carved hull rising to a high curled prow, a lower curl at the stern, a gold rail on knobbed posts, an open pavilion
// with a tiered roof aft, the mast banded and crowned, the yard slanting down toward the bow, gold rigging to the stern.
// No pennant, oars or rudder are shown, so none are built (flag and foreFlag are empty stand-ins for the vessel to swing).
import * as THREE from "three";
import type { Floats } from "./hull";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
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
function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
/** a round bar from p to q */
function bar(p: THREE.Vector3, q: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D) {
  const d = q.clone().sub(p), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat, 0, 0, 0, parent);
  m.position.copy(p).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}

/** carved gold: a running scroll of leaves and flowers in relief, as along the panel's hull and pavilion */
const carvedT = (ground = "#b8862f", dark = "#6e4a14", hi = "#f3d27a", petal = "#f6dc8c") =>
  tex(512, 128, (g, w, h) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = dark;
    g.lineWidth = 7;
    g.beginPath();
    for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 4) * h * 0.28);
    g.stroke();
    g.strokeStyle = hi;
    g.lineWidth = 3;
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * (w / 8), y = h / 2 + Math.sin(((i + 0.5) / 8) * Math.PI * 4) * h * 0.28, up = i % 2 ? 1 : -1;
      g.fillStyle = dark;
      g.beginPath();
      g.arc(x, y - up * 26, 14, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = petal;
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.ellipse(x + Math.cos((k * Math.PI) / 3) * 8, y - up * 26 + Math.sin((k * Math.PI) / 3) * 8, 5, 3, (k * Math.PI) / 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = hi;
    g.fillRect(0, 0, w, 6);
    g.fillRect(0, h - 6, w, 6);
  });

export function buildLattuqShip() {
  const boat = new THREE.Group();
  const L = 28;
  const goldM = new THREE.MeshStandardMaterial({ color: 0xd49a3a, roughness: 0.28, metalness: 1 });
  // the carving and the pavilion glow as the light goes ("she lights the sea like the moon"): the world turns this up at dusk
  const carved = carvedT();
  const glowM = new THREE.MeshStandardMaterial({ map: carved, bumpMap: carved, bumpScale: 1.4, color: 0xffe2a0, roughness: 0.34, metalness: 0.9, emissive: 0xffb84a, emissiveMap: carved, emissiveIntensity: 0, side: THREE.DoubleSide });
  const ivoryM = new THREE.MeshStandardMaterial({ color: 0xd8cdb6, roughness: 0.45 });

  // ---- the hull: long and slender, the prow sweeping up high, the stern lower
  const w = (u: number) => 3.1 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * u)), 0.65);
  const top = (u: number) => 2.0 + 5.2 * Math.pow(u, 5) + 1.1 * Math.pow(1 - u, 6);
  const bot = (u: number) => -2.0 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * u)), 0.5);
  const xAt = (u: number) => -L / 2 + u * L;
  const deck = (u: number) => 1.7 + 0.25 * u;
  const U = 64, S = 20, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    for (let j = 0; j <= S; j++) {
      const phi = -Math.PI / 2 + (Math.PI * j) / S, up = 1 - Math.pow(Math.cos(phi), 1.2);
      pos.push(xAt(u) + 0.9 * Math.pow(u, 6) * up, bot(u) + (top(u) - bot(u)) * up, w(u) * Math.sin(phi));
    }
  }
  for (let i = 0; i < U; i++)
    for (let j = 0; j < S; j++) {
      const k = i * (S + 1) + j;
      idx.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1);
    }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  hg.setIndex(idx);
  hg.computeVertexNormals();
  mesh(hg, new THREE.MeshStandardMaterial({ color: 0xc98a2c, roughness: 0.3, metalness: 1, side: THREE.DoubleSide }), 0, 0, 0, boat);
  // the carved band along each side, under the sheer: a ribbon laid just proud of the hull
  [-1, 1].forEach((s) => {
    const p: number[] = [], uv: number[] = [], ix: number[] = [], n = 70;
    for (let i = 0; i <= n; i++) {
      const u = 0.03 + (0.92 * i) / n, t = top(u), b = bot(u);
      [1.5, 0.35].forEach((drop, k) => {
        const y = Math.max(b + 0.4, t - drop), upF = (y - b) / (t - b), phi = Math.acos(Math.min(1, 1 - upF)) * 0.999;
        p.push(xAt(u) + 0.9 * Math.pow(u, 6) * upF, y, s * (w(u) * Math.sin(phi) + 0.03));
        uv.push((u * L) / 4.2, k);
      });
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    bg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    bg.setIndex(ix);
    bg.computeVertexNormals();
    mesh(bg, glowM, 0, 0, 0, boat).castShadow = false;
  });
  // her deck, inside the bulwarks
  {
    const p: number[] = [], ix: number[] = [], n = 40;
    for (let i = 0; i <= n; i++) {
      const u = 0.04 + (0.86 * i) / n, half = Math.max(0.2, w(u) * 0.92 - 0.15);
      p.push(xAt(u), deck(u), -half, xAt(u), deck(u), half);
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    dg.setIndex(ix);
    dg.computeVertexNormals();
    mesh(dg, new THREE.MeshStandardMaterial({ color: 0x9c6d22, roughness: 0.55, metalness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, boat);
  }
  // the prow's curl, and the smaller one at the stern
  const curl = (x0: number, y0: number, dir: number, size: number, turns: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, a = -Math.PI / 2 + t * turns * Math.PI * 2, r = size * (1 - 0.72 * t);
      pts.push(V(x0 + dir * (Math.cos(a) * r - Math.cos(-Math.PI / 2) * size), y0 + size + Math.sin(a) * r, 0));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, size * 0.13, 8);
    return mesh(g, goldM, 0, 0, 0, boat);
  };
  curl(xAt(1) + 0.9 - 0.15, top(1) - 0.3, -1, 1.6, 0.9);
  curl(xAt(0) + 0.1, top(0) - 0.2, 1, 0.6, 0.8);

  // ---- the rail: gold posts with knobs, a gold rail between
  [-1, 1].forEach((s) => {
    const pts: THREE.Vector3[] = [];
    for (let u = 0.3; u <= 0.84; u += 0.0285) {
      const x = xAt(u), z = s * (w(u) * 0.92 - 0.12), y = Math.max(top(u), deck(u) + 0.9);
      mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 6), goldM, x, y - 0.03, z, boat);
      mesh(new THREE.SphereGeometry(0.1, 8, 6), goldM, x, y + 0.42, z, boat);
      pts.push(V(x, y + 0.32, z));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 5), goldM, 0, 0, 0, boat);
  });

  // ---- the pavilion aft: an open hall on gold posts, carved lattice to waist height, a two-tier roof with finials
  const px0 = xAt(0.05), px1 = xAt(0.3), pw = 2.3, pd = deck(0.15), ph = 2.6;
  for (let i = 0; i <= 5; i++) {
    const x = px0 + ((px1 - px0) * i) / 5;
    [-1, 1].forEach((s) => mesh(new THREE.CylinderGeometry(0.09, 0.1, ph, 8), goldM, x, pd + ph / 2, s * pw, boat));
  }
  [-1, 1].forEach((s) => {
    const panel = mesh(new THREE.PlaneGeometry(px1 - px0, 1.0), glowM, (px0 + px1) / 2, pd + 0.5, s * pw, boat);
    panel.castShadow = false;
  });
  const roofM = new THREE.MeshStandardMaterial({ color: 0xcf9d3c, roughness: 0.4, metalness: 1, flatShading: true });
  /** a hipped roof: a four-sided pyramid stretched over the hall, its eaves flaring out at the corners */
  const roof = (y: number, len: number, wid: number, h: number) => {
    const r = mesh(new THREE.ConeGeometry(1, h, 4, 1).rotateY(Math.PI / 4), roofM, (px0 + px1) / 2, y + h / 2, 0, boat);
    r.scale.set(len / Math.SQRT2, 1, wid / Math.SQRT2);
    [-1, 1].forEach((sx) =>
      [-1, 1].forEach((sz) => {
        const horn = mesh(new THREE.ConeGeometry(0.1, 0.7, 6), goldM, (px0 + px1) / 2 + sx * len * 0.5, y + 0.2, sz * wid * 0.5, boat);
        horn.rotation.set(sz * -0.9, 0, sx * 0.9);
      }),
    );
  };
  roof(pd + ph, px1 - px0 + 1.6, pw * 2 + 1.4, 1.5);
  roof(pd + ph + 1.05, (px1 - px0) * 0.62, pw * 1.4, 1.3);
  // the finials: a spire over the centre, one at each end of the ridge
  [[(px0 + px1) / 2, pd + ph + 2.35 + 0.6, 1.2], [px0 + 0.4, pd + ph + 1.6, 0.7], [px1 - 0.4, pd + ph + 1.6, 0.7]].forEach(([x, y, h]) => {
    mesh(new THREE.ConeGeometry(0.12, h, 8), goldM, x, y, 0, boat);
    mesh(new THREE.SphereGeometry(0.14, 8, 6), goldM, x, y - h / 2, 0, boat);
  });

  // ---- the mast: a gold column banded with carving, crowned with a flame finial
  const mx = xAt(0.37), md = deck(0.37), mh = 19;
  mesh(new THREE.CylinderGeometry(0.22, 0.32, mh, 12), goldM, mx, md + mh / 2, 0, boat);
  for (let k = 0; k < 7; k++) {
    const y = md + 1 + k * 2.6;
    mesh(new THREE.CylinderGeometry(0.36 - k * 0.012, 0.36 - k * 0.012, 0.5, 12), glowM, mx, y, 0, boat).castShadow = false;
  }
  const crownY = md + mh;
  mesh(new THREE.SphereGeometry(0.34, 12, 8), goldM, mx, crownY + 0.2, 0, boat);
  mesh(new THREE.ConeGeometry(0.16, 1.4, 8), goldM, mx, crownY + 1.1, 0, boat);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, prong = mesh(new THREE.ConeGeometry(0.07, 0.8, 6), goldM, mx + Math.cos(a) * 0.32, crownY + 0.65, Math.sin(a) * 0.32, boat);
    prong.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
  }

  // ---- the sail: one great sail of his cloth, its head laced to a yard that slants down toward the prow
  const sailT = new THREE.TextureLoader().load("/galigo/lattuq-sail.jpg");
  sailT.colorSpace = THREE.SRGBColorSpace;
  sailT.wrapS = THREE.RepeatWrapping;
  sailT.anisotropy = 8;
  const sailM = new THREE.MeshStandardMaterial({ map: sailT, roughness: 0.82, side: THREE.DoubleSide });
  const tack = V(mx + 0.35, md + 1.9, 0), throat = V(mx + 0.35, md + 17, 0), peak = V(xAt(0.88), md + 5.6, 0), clew = V(xAt(0.86), md + 1.9, 0);
  const sg = new THREE.PlaneGeometry(1, 1, 16, 16), sp = sg.getAttribute("position") as THREE.BufferAttribute, suv = sg.getAttribute("uv") as THREE.BufferAttribute;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < sp.count; i++) {
    const s = sp.getX(i) + 0.5, t = sp.getY(i) + 0.5; // s: luff to leech, t: foot to head
    a.lerpVectors(tack, clew, s);
    b.lerpVectors(throat, peak, s);
    a.lerp(b, t);
    sp.setXYZ(i, a.x, a.y, 2.0 * Math.sin(Math.PI * s) * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - 0.3 * t));
    suv.setXY(i, s * 1.35, t); // the cloth's own proportions, its lozenge border along the foot
  }
  sg.computeVertexNormals();
  const sail = mesh(sg, sailM, 0, 0, 0, boat);
  // the yard along its head, and a light boom along its foot
  bar(throat.clone().add(V(-0.6, 0.25, 0)), peak.clone().add(V(0.5, -0.17, 0)), 0.13, goldM, boat);
  bar(tack, clew, 0.07, goldM, boat);
  for (let k = 1; k < 12; k++) {
    // the lacing rings along the yard
    const p = new THREE.Vector3().lerpVectors(throat, peak, k / 12);
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 12), goldM, p.x, p.y, 0, boat);
    ring.rotation.y = Math.PI / 2;
  }

  // ---- the rigging: gold ropes from the masthead down to the stern and to either side
  const ropes: THREE.Vector3[] = [];
  const mt = V(mx, md + mh - 0.6, 0);
  [[xAt(0.06), top(0.06) + 0.3, 0], [xAt(0.18), top(0.18) + 0.3, 1.6], [xAt(0.18), top(0.18) + 0.3, -1.6], [xAt(0.28), deck(0.28) + 0.9, 2.5], [xAt(0.28), deck(0.28) + 0.9, -2.5], [xAt(0.45), deck(0.45) + 0.9, 2.6], [xAt(0.45), deck(0.45) + 0.9, -2.6]].forEach(([x, y, z]) => ropes.push(mt, V(x, y, z)));
  ropes.push(peak, V(xAt(0.95), top(0.95), 0));
  boat.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ropes), new THREE.LineBasicMaterial({ color: 0xc89a46 })));

  // ---- the outrigger: two curved gold booms out over the water to a long ivory float, upturned at both ends
  const oz = 6.4;
  [xAt(0.2), xAt(0.36)].forEach((x) => {
    const root = V(x, deck(0.28) + 0.9, w(0.28) * 0.9);
    const curve = new THREE.QuadraticBezierCurve3(root, V(x - 0.6, deck(0.28) + 1.9, (root.z + oz) / 2), V(x - 1.3, 0.55, oz));
    mesh(new THREE.TubeGeometry(curve, 24, 0.16, 8), goldM, 0, 0, 0, boat);
    // the carved collar where each boom meets the float
    mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.55, 12), glowM, x - 1.3, 0.2, oz, boat).rotation.x = Math.PI / 2;
  });
  {
    const fx0 = xAt(0.04), fx1 = xAt(0.44), rise = (t: number) => 0.1 + 0.55 * Math.pow(Math.abs(t - 0.5) * 2, 4);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) pts.push(V(fx0 + ((fx1 - fx0) * i) / 20, rise(i / 20), oz));
    const fl = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.42, 12);
    // taper its ends to points
    const fp = fl.getAttribute("position") as THREE.BufferAttribute, c = new THREE.Vector3();
    for (let i = 0; i < fp.count; i++) {
      c.fromBufferAttribute(fp, i);
      const t = Math.min(1, Math.max(0, (c.x - fx0) / (fx1 - fx0))), k = 0.25 + 0.75 * Math.min(1, Math.sin(Math.PI * t) * 2.4), cy = rise(t);
      fp.setY(i, cy + (c.y - cy) * k);
      fp.setZ(i, oz + (c.z - oz) * k);
    }
    fl.computeVertexNormals();
    mesh(fl, ivoryM, 0, 0, 0, boat);
  }

  // ---- where the oil lamp stands, and where Pip sits: on the foredeck before sailing, by the pavilion under way
  const lampAt = new THREE.Group();
  lampAt.position.set(xAt(0.74), deck(0.74), 0);
  boat.add(lampAt);
  mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), goldM, 0, 0.275, 0, lampAt);
  mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), goldM, 0, 0.575, 0, lampAt);
  const pipBow = new THREE.Group();
  pipBow.position.set(xAt(0.755), deck(0.755), 0.62);
  const pipStern = new THREE.Group();
  pipStern.position.set(px1 + 0.9, deck(0.33), 0);
  boat.add(pipBow, pipStern);

  const flag = new THREE.Object3D(), foreFlag = new THREE.Object3D();
  boat.add(flag, foreFlag);
  return { boat, sails: [sail], flag, foreFlag, lampAt, pipBow, pipStern, cabinGlass: glowM, /** the float's outer edge */ reach: oz + 0.5, floats: [-12, -9, -6, -3].map((o) => [o, oz, 0.55]) as Floats };
}

/** a hull swept along u (0 stern, 1 bow): a U section from the keel up to the sheer, its bow raked forward as it rises */
function sweptHull(w: (u: number) => number, top: (u: number) => number, bot: (u: number) => number, xAt: (u: number) => number, rake: number, U = 64, S = 20) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    for (let j = 0; j <= S; j++) {
      const phi = -Math.PI / 2 + (Math.PI * j) / S, up = 1 - Math.pow(Math.abs(Math.cos(phi)), 1.2);
      pos.push(xAt(u) + rake * Math.pow(u, 6) * up, bot(u) + (top(u) - bot(u)) * up, w(u) * Math.sin(phi));
      uv.push(u, j / S);
    }
  }
  for (let i = 0; i < U; i++)
    for (let j = 0; j < S; j++) {
      const k = i * (S + 1) + j;
      idx.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** a hipped roof with a ridge: eaves 2a by 2b, rising h */
function hipRoof(a: number, b: number, h: number) {
  const r = Math.max(0, a - b), E = [V(-a, 0, -b), V(a, 0, -b), V(a, 0, b), V(-a, 0, b)], R0 = V(-r, h, 0), R1 = V(r, h, 0);
  const tris = [E[0], E[1], R1, E[0], R1, R0, E[2], E[3], R0, E[2], R0, R1, E[1], E[2], R1, E[3], E[0], R0];
  const g = new THREE.BufferGeometry().setFromPoints(tris);
  g.computeVertexNormals();
  return g;
}

// Sawérigading's flagship, the Wélenréng (panel 12, "12-welenreng-ship.png"), cut from the sky tree of that name. From
// the text: double outriggers, golden masts, large tilted sails of red and gold patola silk, carved deck-houses,
// lateral rudders, many rowers' oars. From the panel: a red hull carved with gold, its stem rising to a gold bird's
// head; three gold masts, the middle one tallest, each with a spire finial; each sail between a yard above and a boom
// below, rising toward the stern; a small house forward, a great hall amidships with tiered tiled roofs and a carved
// gable, a two-storey house aft; gold rails; two carved floats each side on curved gold booms; a row of oars; the
// rudders at her quarters. (The text speaks of a tripod mast; Axelle chose the three masts of the painting.) His own
// patola cloth (la-galigo-fabrics/08-sawerigading-fabric.png) is the sails' silk. No pennant shows, so none is built.
export function buildWelenrengShip() {
  const boat = new THREE.Group();
  const L = 28;
  const goldM = new THREE.MeshStandardMaterial({ color: 0xd49a3a, roughness: 0.28, metalness: 1 });
  const carved = carvedT("#7c2418", "#3e0f08", "#e9b54a", "#f2c55c");
  const glowM = new THREE.MeshStandardMaterial({ map: carved, bumpMap: carved, bumpScale: 1.2, roughness: 0.45, metalness: 0.45, emissive: 0xffb060, emissiveMap: carved, emissiveIntensity: 0, side: THREE.DoubleSide });
  const woodM = new THREE.MeshStandardMaterial({ color: 0x7a2618, roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide });
  const deckM = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7, side: THREE.DoubleSide });
  const tileM = new THREE.MeshStandardMaterial({ color: 0x8a3f2a, roughness: 0.75, flatShading: true, side: THREE.DoubleSide });
  const oarM = new THREE.MeshStandardMaterial({ color: 0xa8742e, roughness: 0.5, metalness: 0.4 });

  // ---- the hull: beamy and deep, a long rising prow, the stern lifting too
  const w = (u: number) => 3.4 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * u)), 0.6);
  const top = (u: number) => 2.4 + 4.0 * Math.pow(u, 6) + 2.0 * Math.pow(1 - u, 6);
  const bot = (u: number) => -2.2 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * u)), 0.5);
  const xAt = (u: number) => -L / 2 + u * L;
  const deck = (u: number) => 2.1 + 0.15 * u;
  const RAKE = 0.9;
  /** how far out her side is at height y */
  const sideZ = (u: number, y: number) => {
    const b = bot(u), up = Math.min(1, Math.max(0, (y - b) / (top(u) - b))), c = Math.pow(1 - up, 1 / 1.2);
    return w(u) * Math.sqrt(Math.max(0, 1 - c * c));
  };
  mesh(sweptHull(w, top, bot, xAt, RAKE), woodM, 0, 0, 0, boat);
  // the gold carving under her sheer, broad at the prow where the panel's scrolls are richest
  [-1, 1].forEach((s) => {
    const p: number[] = [], uv: number[] = [], ix: number[] = [], n = 80;
    for (let i = 0; i <= n; i++) {
      const u = 0.02 + (0.96 * i) / n, t = top(u), drop = 1.2 + 2.4 * Math.pow(u, 4) + 1.0 * Math.pow(1 - u, 4);
      [drop, 0.12].forEach((d, k) => {
        const y = Math.max(bot(u) + 0.5, t - d), b = bot(u), upF = (y - b) / (t - b);
        p.push(xAt(u) + RAKE * Math.pow(u, 6) * upF, y, s * (sideZ(u, y) + 0.03));
        uv.push((u * L) / 4.5, k);
      });
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    bg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    bg.setIndex(ix);
    bg.computeVertexNormals();
    mesh(bg, glowM, 0, 0, 0, boat).castShadow = false;
  });
  // her deck
  {
    const p: number[] = [], ix: number[] = [], n = 44;
    for (let i = 0; i <= n; i++) {
      const u = 0.04 + (0.9 * i) / n, half = Math.max(0.2, sideZ(u, deck(u)) - 0.1);
      p.push(xAt(u), deck(u), -half, xAt(u), deck(u), half);
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    dg.setIndex(ix);
    dg.computeVertexNormals();
    mesh(dg, deckM, 0, 0, 0, boat);
  }
  // the stem rising from her prow into a gold bird's head, beak forward, crest swept back
  {
    const x0 = xAt(1) + RAKE, y0 = top(1);
    const neck = new THREE.CatmullRomCurve3([V(x0 - 0.3, y0 - 0.6, 0), V(x0 + 0.5, y0 + 1.0, 0), V(x0 + 0.6, y0 + 2.2, 0), V(x0 + 1.2, y0 + 2.8, 0)]);
    mesh(new THREE.TubeGeometry(neck, 40, 0.26, 10), goldM, 0, 0, 0, boat);
    const hx = x0 + 1.45, hy = y0 + 2.85;
    const head = mesh(new THREE.SphereGeometry(0.42, 16, 12), goldM, hx, hy, 0, boat);
    head.scale.set(1.25, 0.9, 0.8);
    const beak = mesh(new THREE.ConeGeometry(0.17, 1.15, 10), goldM, hx + 0.95, hy - 0.12, 0, boat);
    beak.rotation.z = -Math.PI / 2 - 0.18;
    [-1, 1].forEach((s) => mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2a1408, roughness: 0.3 }), hx + 0.22, hy + 0.1, s * 0.3, boat));
    for (let k = 0; k < 5; k++) {
      const c = mesh(new THREE.ConeGeometry(0.07, 0.75 - k * 0.06, 6), goldM, hx - 0.25 - k * 0.12, hy + 0.35 - k * 0.05, 0, boat);
      c.rotation.z = 0.5 + k * 0.22;
    }
  }
  // a carved scroll finial at her stern
  {
    const x0 = xAt(0) + 0.2, y0 = top(0) - 0.2, pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, a = -Math.PI / 2 + t * 0.8 * Math.PI * 2, r = 0.8 * (1 - 0.72 * t);
      pts.push(V(x0 + (Math.cos(a) * r - Math.cos(-Math.PI / 2) * 0.8), y0 + 0.8 + Math.sin(a) * r, 0));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.11, 8), goldM, 0, 0, 0, boat);
  }

  // ---- gold rails along her deck
  [-1, 1].forEach((s) => {
    const pts: THREE.Vector3[] = [];
    for (let u = 0.12; u <= 0.86; u += 0.025) {
      const x = xAt(u), z = s * (sideZ(u, deck(u) + 0.6) - 0.08), y = Math.max(deck(u) + 0.75, Math.min(top(u), deck(u) + 1.2));
      mesh(new THREE.CylinderGeometry(0.045, 0.055, y - deck(u), 6), goldM, x, (y + deck(u)) / 2, z, boat);
      pts.push(V(x, y, z));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 5), goldM, 0, 0, 0, boat);
  });

  // ---- the houses: gold posts, carved panels below and a carved frieze above (an open gallery between), tiled roofs
  const house = (u0: number, u1: number, hw: number, wallH: number, roofs: [number, number][], opts: { storeys?: number; gable?: boolean } = {}) => {
    const x0 = xAt(u0), x1 = xAt(u1), cx = (x0 + x1) / 2, len = x1 - x0, fl = deck((u0 + u1) / 2);
    const n = Math.max(2, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) [-1, 1].forEach((s) => mesh(new THREE.CylinderGeometry(0.08, 0.09, wallH, 8), goldM, x0 + (len * i) / n, fl + wallH / 2, s * hw, boat));
    const storeys = opts.storeys ?? 1, sh = wallH / storeys;
    for (let k = 0; k < storeys; k++) {
      const y = fl + k * sh;
      if (k > 0) mesh(new THREE.BoxGeometry(len + 0.3, 0.14, hw * 2 + 0.3), woodM, cx, y, 0, boat);
      [-1, 1].forEach((s) => {
        mesh(new THREE.PlaneGeometry(len, 0.85), glowM, cx, y + 0.43, s * hw, boat).castShadow = false;
        const end = mesh(new THREE.PlaneGeometry(hw * 2, 0.85), glowM, s > 0 ? x1 : x0, y + 0.43, 0, boat);
        end.rotation.y = Math.PI / 2;
        end.castShadow = false;
      });
    }
    [-1, 1].forEach((s) => {
      mesh(new THREE.PlaneGeometry(len, 0.45), glowM, cx, fl + wallH - 0.22, s * hw, boat).castShadow = false;
      const end = mesh(new THREE.PlaneGeometry(hw * 2, 0.45), glowM, s > 0 ? x1 : x0, fl + wallH - 0.22, 0, boat);
      end.rotation.y = Math.PI / 2;
      end.castShadow = false;
    });
    // the roofs, tier on tier, gold horns at each eave corner and a spire on each ridge end
    let y = fl + wallH, a = len / 2 + 0.6, b = hw + 0.6;
    roofs.forEach(([h, shrink], ti) => {
      mesh(hipRoof(a, b, h), tileM, cx, y, 0, boat);
      [-1, 1].forEach((sx) =>
        [-1, 1].forEach((sz) => {
          const horn = mesh(new THREE.ConeGeometry(0.08, 0.6, 6), goldM, cx + sx * a, y + 0.18, sz * b, boat);
          horn.rotation.set(sz * -0.9, 0, sx * 0.9);
        }),
      );
      const r = Math.max(0, a - b);
      if (ti === roofs.length - 1)
        [-1, 1].forEach((sx) => {
          mesh(new THREE.ConeGeometry(0.1, 0.9, 8), goldM, cx + sx * r, y + h + 0.45, 0, boat);
          mesh(new THREE.SphereGeometry(0.12, 8, 6), goldM, cx + sx * r, y + h, 0, boat);
        });
      if (opts.gable && ti === 0)
        // the carved gable over the hall's side, as the panel shows it facing out
        [-1, 1].forEach((s) => {
          const gw = Math.min(1.5, a * 0.4), gh = h * 1.5, gz = s * b * 0.45;
          const shape = new THREE.Shape([new THREE.Vector2(-gw, 0), new THREE.Vector2(gw, 0), new THREE.Vector2(0, gh)]);
          const sg = new THREE.ShapeGeometry(shape), uvA = sg.getAttribute("uv") as THREE.BufferAttribute;
          for (let i = 0; i < uvA.count; i++) uvA.setXY(i, (uvA.getX(i) + gw) / (2 * gw), uvA.getY(i) / gh);
          const gm = mesh(sg, glowM, cx, y + h * 0.42, gz, boat);
          gm.castShadow = false;
          bar(V(cx - gw - 0.2, y + h * 0.42 - 0.1, gz), V(cx, y + h * 0.42 + gh + 0.15, gz), 0.07, goldM, boat);
          bar(V(cx + gw + 0.2, y + h * 0.42 - 0.1, gz), V(cx, y + h * 0.42 + gh + 0.15, gz), 0.07, goldM, boat);
          mesh(new THREE.ConeGeometry(0.09, 0.8, 6), goldM, cx, y + h * 0.42 + gh + 0.55, gz, boat);
        });
      y += h * (1 - shrink);
      a *= shrink;
      b *= shrink;
    });
  };
  house(0.64, 0.78, 1.9, 2.5, [[1.1, 0.5]]);
  house(0.27, 0.62, 2.6, 2.8, [[1.0, 0.72], [1.3, 0.5]], { gable: true });
  house(0.07, 0.21, 2.0, 3.8, [[1.1, 0.7], [0.9, 0.5]], { storeys: 2 });

  // ---- three gold masts, the middle one tallest, banded, each crowned with a spire
  const masts: [number, number][] = [[0.71, 13], [0.49, 17.5], [0.22, 12.5]];
  const mastTops: THREE.Vector3[] = [];
  masts.forEach(([u, h]) => {
    const x = xAt(u), d = deck(u);
    mesh(new THREE.CylinderGeometry(0.2, 0.3, h, 12), goldM, x, d + h / 2, 0, boat);
    for (let y = d + 1.2; y < d + h - 0.5; y += 2.3) mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12), goldM, x, y, 0, boat);
    mesh(new THREE.SphereGeometry(0.34, 12, 8), goldM, x, d + h + 0.15, 0, boat);
    mesh(new THREE.ConeGeometry(0.2, 1.5, 10), goldM, x, d + h + 1.1, 0, boat);
    mesh(new THREE.SphereGeometry(0.12, 8, 6), goldM, x, d + h + 1.9, 0, boat);
    mastTops.push(V(x, d + h - 0.3, 0));
  });

  // ---- the sails: his patola silk between a yard above and a boom below, each rising toward the stern
  const sailT = new THREE.TextureLoader().load("/galigo/welenreng-sail.jpg");
  sailT.colorSpace = THREE.SRGBColorSpace;
  sailT.wrapS = sailT.wrapT = THREE.RepeatWrapping;
  sailT.anisotropy = 8;
  const sailM = new THREE.MeshStandardMaterial({ map: sailT, roughness: 0.8, side: THREE.DoubleSide });
  const sails: THREE.Mesh[] = [];
  const at = ([u, h]: [number, number]) => V(xAt(u), deck(u) + h, 0);
  const sail = (headF: [number, number], headA: [number, number], footF: [number, number], footA: [number, number], mastU: number, z: number) => {
    const hf = at(headF), ha = at(headA), ff = at(footF), fa = at(footA);
    const len = hf.distanceTo(ha), ht = (hf.distanceTo(ff) + ha.distanceTo(fa)) / 2;
    const g = new THREE.PlaneGeometry(1, 1, 14, 14), sp = g.getAttribute("position") as THREE.BufferAttribute, suv = g.getAttribute("uv") as THREE.BufferAttribute;
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < sp.count; i++) {
      const s = sp.getX(i) + 0.5, t = sp.getY(i) + 0.5; // s: fore to aft, t: foot to head
      p.lerpVectors(ff, fa, s);
      q.lerpVectors(hf, ha, s);
      p.lerp(q, t);
      sp.setXYZ(i, p.x, p.y, Math.sign(z) * 1.3 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t));
      suv.setXY(i, (s * len) / (ht * 0.66), t); // the cloth at its own proportions, its border along the foot
    }
    g.computeVertexNormals();
    const m = mesh(g, sailM, 0, 0, z, boat);
    sails.push(m);
    // the yard and the boom, knobbed at their ends as on the panel, and the slings that hold them to the mast
    const ext = (a: THREE.Vector3, b: THREE.Vector3, e: number) => a.clone().add(a.clone().sub(b).setLength(e));
    [[hf, ha, 0.13], [ff, fa, 0.09]].forEach(([a, b, r]) => {
      const A = ext(a as THREE.Vector3, b as THREE.Vector3, 0.5).setZ(z), B = ext(b as THREE.Vector3, a as THREE.Vector3, 0.5).setZ(z);
      bar(A, B, r as number, goldM, boat);
      [A, B].forEach((e) => mesh(new THREE.SphereGeometry((r as number) * 1.5, 8, 6), goldM, e.x, e.y, e.z, boat));
      const mx = xAt(mastU), k = (mx - A.x) / (B.x - A.x);
      if (k > 0 && k < 1) bar(V(mx, A.y + (B.y - A.y) * k, 0), V(mx, A.y + (B.y - A.y) * k, z), 0.06, goldM, boat);
    });
  };
  sail([0.84, 10.2], [0.61, 12.0], [0.92, 4.0], [0.73, 4.6], 0.71, 0.45);
  sail([0.62, 12.6], [0.28, 16.0], [0.7, 4.2], [0.35, 6.4], 0.49, -0.45);
  sail([0.32, 9.6], [0.03, 11.4], [0.36, 5.2], [0.1, 6.0], 0.22, 0.45);

  // ---- the rudders at her quarters: a long stock each side, its carved blade hanging down into the sea
  [-1, 1].forEach((s) => {
    const u = 0.1, x = xAt(u), z = s * (w(u) + 0.45), A = V(x + 0.3, deck(u) + 1.6, z), B = V(x - 1.0, -1.9, z);
    bar(A, B, 0.12, goldM, boat);
    bar(V(x + 0.3, deck(u) + 0.9, 0), V(x + 0.3, deck(u) + 0.9, z * 1.08), 0.1, goldM, boat);
    const d = B.clone().sub(A), blade = mesh(new THREE.BoxGeometry(0.1, d.length() * 0.55, 1.05), glowM, 0, 0, 0, boat);
    blade.position.copy(A).addScaledVector(d, 0.72);
    blade.position.x -= 0.5;
    blade.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    blade.rotateY(Math.PI / 2);
  });

  // ---- the rowers' oars, a rank each side out of ports along her side, angled aft into the sea. Each turns on its
  // port: under way they pull together (blade in the water sweeping aft, lifted clear coming forward); still, they rest.
  const portM = new THREE.MeshStandardMaterial({ color: 0x1c0a05, roughness: 0.9 });
  const oars: { p: THREE.Group; s: number }[] = [];
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 14; i++) {
      const u = 0.3 + (0.42 * i) / 13, x = xAt(u), y = deck(u) - 0.55, z = s * (sideZ(u, y) + 0.02);
      const port = mesh(new THREE.CircleGeometry(0.13, 10), portM, x, y, z, boat);
      port.rotation.y = s > 0 ? 0 : Math.PI;
      const A = V(x, y, z), B = V(x - 1.5, -0.05, s * (Math.abs(z) + 2.0)).sub(A), p = new THREE.Group();
      p.position.copy(A);
      boat.add(p);
      bar(V(0, 0, 0), B, 0.055, oarM, p);
      const d = B.clone().normalize(), blade = mesh(new THREE.BoxGeometry(0.05, 0.9, 0.3), oarM, 0, 0, 0, p);
      blade.position.copy(B).addScaledVector(d, -0.3);
      blade.quaternion.setFromUnitVectors(V(0, 1, 0), d);
      oars.push({ p, s });
    }
  });

  // ---- the double outriggers: two carved floats each side, each held by a pair of curved gold booms
  const oz = 6.8;
  [-1, 1].forEach((s) =>
    [0.6, 0.14].forEach((uc) => {
      const xc = xAt(uc), heads: THREE.Vector3[] = [];
      [-0.07, 0.07].forEach((du) => {
        const u = uc + du, x = xAt(u), root = V(x, deck(u) + 0.7, s * (sideZ(u, deck(u) + 0.6) - 0.05));
        const end = V(x, 0.75, s * oz), curve = new THREE.QuadraticBezierCurve3(root, V(x, deck(u) + 1.7, (root.z + end.z) / 2), end);
        mesh(new THREE.TubeGeometry(curve, 24, 0.14, 8), goldM, 0, 0, 0, boat);
        heads.push(curve.getPoint(0.5));
      });
      bar(heads[0], heads[1], 0.09, goldM, boat);
      const fw = (u: number) => 0.55 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * u)), 0.7);
      const ft = (u: number) => 0.45 + 0.6 * Math.pow(Math.abs(2 * u - 1), 5);
      const fb = (u: number) => -0.35 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * u)), 0.5);
      mesh(sweptHull(fw, ft, fb, (u) => xc - 3.2 + 6.4 * u, 0, 24, 10), glowM, 0, 0, s * oz, boat);
    }),
  );

  // ---- gold rigging: shrouds from each masthead to her rails, stays between the mastheads, and the yards' lifts
  const ropes: THREE.Vector3[] = [];
  masts.forEach(([u], i) => {
    const t = mastTops[i];
    [-0.08, 0.06].forEach((du) => [-1, 1].forEach((s) => ropes.push(t, V(xAt(u + du), deck(u + du) + 1.0, s * (sideZ(u + du, deck(u) + 1) - 0.1)))));
  });
  ropes.push(mastTops[0], mastTops[1], mastTops[1], mastTops[2], mastTops[0], V(xAt(1) + RAKE, top(1) + 0.4, 0), mastTops[2], V(xAt(0.03), top(0.03), 0));
  boat.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ropes), new THREE.LineBasicMaterial({ color: 0xc89a46 })));

  // ---- the oil lamp on her foredeck, before the forward house; Pip beside it, and under way by the great hall
  const lampAt = new THREE.Group();
  lampAt.position.set(xAt(0.8), deck(0.8), 0);
  boat.add(lampAt);
  mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), goldM, 0, 0.275, 0, lampAt);
  mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), goldM, 0, 0.575, 0, lampAt);
  const pipBow = new THREE.Group();
  pipBow.position.set(xAt(0.815), deck(0.815), 0.62);
  const pipStern = new THREE.Group();
  pipStern.position.set(xAt(0.245), deck(0.245), 1.0);
  boat.add(pipBow, pipStern);

  const flag = new THREE.Object3D(), foreFlag = new THREE.Object3D();
  boat.add(flag, foreFlag);
  let phase = 0, pull = 0;
  const row = (dt: number, v: number) => {
    // how hard they row follows her speed, easing in and out; the stroke quickens a little as she goes faster
    pull += (Math.min(1, Math.max(0, (Math.abs(v) - 0.5) / 3)) - pull) * Math.min(1, dt * 1.5);
    phase += dt * (1.6 + Math.abs(v) * 0.06) * pull;
    const sweep = Math.sin(phase) * 0.36 * pull, lift = Math.max(0, Math.cos(phase)) * 0.16 * pull + (1 - pull) * 0.14;
    oars.forEach(({ p, s }) => p.rotation.set(-s * lift, s * sweep, 0));
  };
  row(1, 0);
  return { boat, sails, flag, foreFlag, lampAt, pipBow, pipStern, cabinGlass: glowM, row, /** the outer floats' edge */ reach: oz + 0.6, floats: [-1, 1].flatMap((s) => [xAt(0.6), xAt(0.14)].flatMap((c) => [-2.6, 0, 2.6].map((d) => [c + d, s * oz, 0.65]))) as Floats };
}

/** bamboo: tan culms with a darker node every so often (repeat sets how many nodes a pole shows) */
const bambooT = () =>
  tex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#9c7a3c");
    gr.addColorStop(0.5, "#d8b56a");
    gr.addColorStop(1, "#9c7a3c");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6a4a1c";
    g.fillRect(0, h - 10, w, 6);
    g.fillStyle = "#e6c77e";
    g.fillRect(0, h - 4, w, 3);
    g.strokeStyle = "rgba(90,60,20,0.25)";
    for (let x = 6; x < w; x += 9) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 2, h);
      g.stroke();
    }
  });
/** plain planking, the seams running along the hull */
const planksT = () =>
  tex(256, 256, (g, w, h) => {
    g.fillStyle = "#7a5230";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const y = (i * h) / 8, tone = 0.85 + 0.15 * Math.sin(i * 2.7);
      g.fillStyle = `rgb(${Math.round(132 * tone)},${Math.round(92 * tone)},${Math.round(56 * tone)})`;
      g.fillRect(0, y + 2, w, h / 8 - 3);
      g.fillStyle = "#3e2814";
      g.fillRect(((i * 97) % w) - 1, y, 3, h / 8); // a butt joint
      g.fillRect(0, y, w, 2);
    }
  });
/** pale cloth, sewn in panels, worn and stained by the sea */
const paleClothT = () =>
  tex(256, 256, (g, w, h) => {
    g.fillStyle = "#e4d8bf";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * w, y = (Math.sin(i * 78.233) * 0.5 + 0.5) * h, r = 10 + (i % 7) * 6;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(150,120,80,0.16)");
      gr.addColorStop(1, "rgba(150,120,80,0)");
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.strokeStyle = "rgba(120,95,60,0.55)";
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
  });

// A war boat of the seven fleets Sawérigading met on the sea road (film painting 10b, "48-10b-seven-fleets.png"; text:
// "On the sea road he met seven enemy fleets, and he fought them one by one"). As painted, unlike the Wélenréng: a
// plain planked timber hull, no carving or colour; a bamboo rail lashed along her gunwale; one bamboo mast; one tilted
// rectangular sail of pale, patched cloth on a bamboo yard and boom; bamboo outrigger booms lashed to floats of thick
// bamboo poles. No houses, oars, flags or rudders show on them, so none are built. Shorter than the ships above (20 m).
export function buildWarBoat() {
  const boat = new THREE.Group();
  const L = 20;
  const bamboo = bambooT();
  bamboo.repeat.set(1, 6);
  const bambooM = new THREE.MeshStandardMaterial({ map: bamboo, roughness: 0.55 });
  const planks = planksT();
  planks.repeat.set(5, 1);
  const hullM = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.75, side: THREE.DoubleSide });
  const deckM = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.8, side: THREE.DoubleSide });
  const ropeM = new THREE.MeshStandardMaterial({ color: 0x5a4022, roughness: 0.9 });
  const pole = (p: THREE.Vector3, q: THREE.Vector3, r: number) => bar(p, q, r, bambooM, boat);
  /** a lashing: a few turns of rope round a pole at p, its axis along d */
  const lash = (p: THREE.Vector3, d: THREE.Vector3, r: number) => {
    const m = mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.22, 10), ropeM, p.x, p.y, p.z, boat);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  };

  const w = (u: number) => 2.3 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * u)), 0.6);
  const top = (u: number) => 1.6 + 1.6 * Math.pow(u, 5) + 1.1 * Math.pow(1 - u, 5);
  const bot = (u: number) => -1.4 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * u)), 0.5);
  const xAt = (u: number) => -L / 2 + u * L;
  const deck = (u: number) => 1.25 + 0.1 * u;
  mesh(sweptHull(w, top, bot, xAt, 0.6), hullM, 0, 0, 0, boat);
  {
    const p: number[] = [], ix: number[] = [], n = 30;
    for (let i = 0; i <= n; i++) {
      const u = 0.05 + (0.88 * i) / n, half = Math.max(0.15, w(u) * 0.9 - 0.08);
      p.push(xAt(u), deck(u), -half, xAt(u), deck(u), half);
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    dg.setIndex(ix);
    dg.computeVertexNormals();
    mesh(dg, deckM, 0, 0, 0, boat);
  }
  // her raised ends: a plain timber post at stem and stern
  mesh(new THREE.BoxGeometry(0.3, 1.6, 0.3), hullM, xAt(1) + 0.6, top(1) + 0.4, 0, boat).rotation.z = -0.35;
  mesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), hullM, xAt(0) + 0.05, top(0) + 0.25, 0, boat).rotation.z = 0.3;
  // the bamboo rail along her gunwale, lashed to short stanchions
  [-1, 1].forEach((s) => {
    const pts: THREE.Vector3[] = [];
    for (let u = 0.1; u <= 0.9; u += 0.08) {
      const x = xAt(u), z = s * (w(u) * 0.95), y = Math.max(top(u), deck(u) + 0.5) + 0.35;
      pole(V(x, deck(u), z), V(x, y, z), 0.05);
      pts.push(V(x, y, z));
    }
    for (let i = 0; i < pts.length - 1; i++) pole(pts[i], pts[i + 1], 0.08);
  });

  // ---- the outriggers: two straight bamboo booms a side, across to a float of two thick bamboo poles lashed together
  const oz = 5.2;
  [-1, 1].forEach((s) => {
    [0.3, 0.68].forEach((u) => {
      const x = xAt(u), a = V(x, deck(u) + 0.6, s * (w(u) * 0.95)), b = V(x, 0.55, s * oz);
      pole(a, b, 0.13);
      lash(a, b.clone().sub(a), 0.13);
      lash(b, V(1, 0, 0), 0.25);
    });
    [-0.22, 0.22].forEach((dz) => {
      const p0 = V(xAt(0.12), 0.25, s * oz + dz), p1 = V(xAt(0.86), 0.25, s * oz + dz);
      pole(p0, p1, 0.24);
      // the poles' ends, tipped up a little
      pole(p1, p1.clone().add(V(1.0, 0.35, 0)), 0.2);
      pole(p0, p0.clone().add(V(-1.0, 0.35, 0)), 0.2);
    });
  });

  // ---- the mast and its sail
  const mu = 0.55, mx = xAt(mu), md = deck(mu), mh = 13;
  pole(V(mx, md - 0.3, 0), V(mx, md + mh, 0), 0.17);
  const cloth = paleClothT();
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
  const sailM = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.9, side: THREE.DoubleSide });
  const at = ([u, h]: [number, number]) => V(xAt(u), deck(u) + h, 0);
  const hf = at([0.78, 10.4]), ha = at([0.22, 12.6]), ff = at([0.84, 2.2]), fa = at([0.3, 3.3]), z = -0.35;
  const len = hf.distanceTo(ha), ht = (hf.distanceTo(ff) + ha.distanceTo(fa)) / 2;
  const g = new THREE.PlaneGeometry(1, 1, 12, 12), sp = g.getAttribute("position") as THREE.BufferAttribute, suv = g.getAttribute("uv") as THREE.BufferAttribute;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < sp.count; i++) {
    const s = sp.getX(i) + 0.5, t = sp.getY(i) + 0.5;
    p.lerpVectors(ff, fa, s);
    q.lerpVectors(hf, ha, s);
    p.lerp(q, t);
    sp.setXYZ(i, p.x, p.y, -1.1 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t));
    suv.setXY(i, (s * len) / 8, (t * ht) / 8);
  }
  g.computeVertexNormals();
  const sail = mesh(g, sailM, 0, 0, z, boat);
  [[hf, ha, 0.12], [ff, fa, 0.1]].forEach(([a, b, r]) => {
    const A = (a as THREE.Vector3).clone().add((a as THREE.Vector3).clone().sub(b as THREE.Vector3).setLength(0.4)).setZ(z);
    const B = (b as THREE.Vector3).clone().add((b as THREE.Vector3).clone().sub(a as THREE.Vector3).setLength(0.4)).setZ(z);
    pole(A, B, r as number);
    const k = (mx - A.x) / (B.x - A.x);
    if (k > 0 && k < 1) lash(V(mx, A.y + (B.y - A.y) * k, z / 2), V(0, 0, 1), 0.17);
  });
  // rope: shrouds to her rails, a stay to the stem, the sheet from the boom's end
  const mt = V(mx, md + mh - 0.4, 0), ropes: THREE.Vector3[] = [];
  [0.4, 0.68].forEach((u) => [-1, 1].forEach((s) => ropes.push(mt, V(xAt(u), deck(u) + 0.5, s * w(u) * 0.95))));
  ropes.push(mt, V(xAt(1) + 0.8, top(1) + 1.1, 0), fa.clone().setZ(z), V(xAt(0.12), deck(0.12) + 0.5, 0));
  boat.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ropes), new THREE.LineBasicMaterial({ color: 0x4a3418 })));

  const flag = new THREE.Object3D(), foreFlag = new THREE.Object3D();
  boat.add(flag, foreFlag);
  return {
    boat, sails: [sail], flag, foreFlag,
    floats: [-1, 1].flatMap((s) => [-6, -1, 4].map((o) => [o, s * oz, 0.5])) as Floats,
  };
}
