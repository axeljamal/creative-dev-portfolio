// Ships from I La Galigo, the Bugis epic, built from the reference panels of Axel's La Galigo project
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
const carvedT = () =>
  tex(512, 128, (g, w, h) => {
    g.fillStyle = "#b8862f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#6e4a14";
    g.lineWidth = 7;
    g.beginPath();
    for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 4) * h * 0.28);
    g.stroke();
    g.strokeStyle = "#f3d27a";
    g.lineWidth = 3;
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * (w / 8), y = h / 2 + Math.sin(((i + 0.5) / 8) * Math.PI * 4) * h * 0.28, up = i % 2 ? 1 : -1;
      g.fillStyle = "#6e4a14";
      g.beginPath();
      g.arc(x, y - up * 26, 14, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#f6dc8c";
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.ellipse(x + Math.cos((k * Math.PI) / 3) * 8, y - up * 26 + Math.sin((k * Math.PI) / 3) * 8, 5, 3, (k * Math.PI) / 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = "#f3d27a";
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
    const r = mesh(new THREE.ConeGeometry(1, h, 4, 1), roofM, (px0 + px1) / 2, y + h / 2, 0, boat);
    r.rotation.y = Math.PI / 4;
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
  return { boat, sails: [sail], flag, foreFlag, lampAt, pipBow, pipStern, cabinGlass: glowM, /** the float's outer edge */ reach: oz + 0.5 };
}
