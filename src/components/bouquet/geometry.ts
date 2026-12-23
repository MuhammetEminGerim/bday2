import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface RosePalette {
  base: string;
  mid: string;
  tip: string;
  sheen: string;
}

export const ROSE_PALETTES = {
  blush: {
    base: "#d46d93",
    mid: "#f09bb8",
    tip: "#ffe1eb",
    sheen: "#ffcada",
  },
  rose: {
    base: "#b94a72",
    mid: "#e17c9e",
    tip: "#facbd9",
    sheen: "#ffbcd3",
  },
  cream: {
    base: "#e5c3a1",
    mid: "#f7e2cb",
    tip: "#fffbf4",
    sheen: "#fff0da",
  },
  peach: {
    base: "#e98c70",
    mid: "#f8b59a",
    tip: "#ffe3d4",
    sheen: "#ffd2bd",
  },
  dusty: {
    base: "#bf5f7c",
    mid: "#e08fa8",
    tip: "#f8cedb",
    sheen: "#ffc9d9",
  },
} as const;

export type RosePaletteKey = keyof typeof ROSE_PALETTES;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(x: number) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(x: number, overshoot = 1.35) {
  const c1 = overshoot;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Layered rose petal: extends along +Y from its foot, sits in XY with a cupped
 * cross-section and a lip that rolls outward. Vertex colours run from a deep
 * throat tone at the foot to a pale satin lip.
 */
export function createRosePetalGeometry(
  palette: RosePalette
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.2, 0.02, -0.47, 0.2, -0.5, 0.54);
  shape.bezierCurveTo(-0.52, 0.84, -0.28, 1.05, -0.07, 1.0);
  shape.lineTo(0, 0.93);
  shape.lineTo(0.07, 1.0);
  shape.bezierCurveTo(0.28, 1.05, 0.52, 0.84, 0.5, 0.54);
  shape.bezierCurveTo(0.47, 0.2, 0.2, 0.02, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color(palette.base);
  const mid = new THREE.Color(palette.mid);
  const tip = new THREE.Color(palette.tip);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = THREE.MathUtils.clamp(x / 0.5, -1, 1);

    const cup = nx * nx * 0.24 * (1.0 - 0.28 * y);
    const arch = 0.07 * Math.sin(Math.PI * THREE.MathUtils.clamp(y, 0, 1));
    const lip = Math.pow(Math.max(0, y - 0.62) / 0.38, 2);
    pos.setZ(i, cup + arch - lip * 0.17);

    tmp
      .copy(base)
      .lerp(mid, THREE.MathUtils.smoothstep(y, 0.04, 0.58));
    tmp.lerp(tip, THREE.MathUtils.smoothstep(y, 0.52, 1.0));
    tmp.lerp(tip, nx * nx * 0.16);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Five-petal sakura petal for the small accent blossoms tucked between roses.
 */
export function createSakuraPetalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.02);
  shape.bezierCurveTo(-0.08, 0.08, -0.3, 0.3, -0.29, 0.52);
  shape.bezierCurveTo(-0.28, 0.66, -0.13, 0.76, -0.035, 0.7);
  shape.lineTo(0, 0.62);
  shape.lineTo(0.035, 0.7);
  shape.bezierCurveTo(0.13, 0.76, 0.28, 0.66, 0.29, 0.52);
  shape.bezierCurveTo(0.3, 0.3, 0.08, 0.08, 0, 0.02);

  const geo = new THREE.ShapeGeometry(shape, 14);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color("#ef9fba");
  const mid = new THREE.Color("#ffd3e1");
  const tip = new THREE.Color("#fff8fb");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = x * x * 1.45 + (y > 0.35 ? (y - 0.35) * (y - 0.35) * 0.4 : 0);
    pos.setZ(i, z);
    const t = THREE.MathUtils.smoothstep(y, 0.02, 0.74);
    tmp.copy(base).lerp(mid, Math.min(1, t * 1.5));
    if (t > 0.5) tmp.lerp(tip, (t - 0.5) / 0.5);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rose leaf: pointed oval with a folded midrib and an arched, drooping tip.
 */
export function createLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.18, 0.1, 0.34, 0.38, 0.27, 0.68);
  shape.bezierCurveTo(0.22, 0.86, 0.09, 0.99, 0, 1.06);
  shape.bezierCurveTo(-0.09, 0.99, -0.22, 0.86, -0.27, 0.68);
  shape.bezierCurveTo(-0.34, 0.38, -0.18, 0.1, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 12);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color("#3f5d49");
  const mid = new THREE.Color("#6f8f74");
  const tip = new THREE.Color("#a9c09f");
  const vein = new THREE.Color("#cfdcc0");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const fold = Math.pow(Math.abs(x) / 0.3, 1.15) * 0.42;
    const arch = -0.22 * y * y;
    const droop = Math.pow(Math.max(0, y - 0.55) / 0.5, 2) * 0.24;
    pos.setZ(i, fold + arch - droop);

    const t = THREE.MathUtils.smoothstep(y, 0.0, 1.05);
    tmp.copy(base).lerp(mid, Math.min(1, t * 1.7));
    if (t > 0.5) tmp.lerp(tip, (t - 0.5) / 0.5 * 0.8);
    const rib = Math.max(0, 1 - Math.abs(x) / 0.035) * 0.42;
    tmp.lerp(vein, rib);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rounded eucalyptus leaf, tinted per-instance when building sprigs.
 */
export function createEucalyptusLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.17, 0.02, 0.27, 0.2, 0.21, 0.42);
  shape.bezierCurveTo(0.16, 0.6, 0.06, 0.73, 0, 0.82);
  shape.bezierCurveTo(-0.06, 0.73, -0.16, 0.6, -0.21, 0.42);
  shape.bezierCurveTo(-0.27, 0.2, -0.17, 0.02, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 12);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color("#5c7b67");
  const tip = new THREE.Color("#b9cdbb");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, x * x * 1.1 - y * y * 0.16);
    tmp.copy(base).lerp(tip, THREE.MathUtils.smoothstep(y, 0, 0.8));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function paintGeometry(
  geo: THREE.BufferGeometry,
  hex: string,
  blend = 1
): void {
  const target = new THREE.Color(hex);
  const existing = geo.getAttribute("color");
  const count = geo.getAttribute("position").count;
  const arr = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    if (existing) {
      c.setRGB(existing.getX(i), existing.getY(i), existing.getZ(i));
      c.lerp(target, blend);
    } else {
      c.copy(target);
    }
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
}

export interface WrapOptions {
  bottomY: number;
  topY: number;
  baseRadius: number;
  flareRadius: number;
  pleats: number;
  pleatDepth: number;
  frontDip: number;
  rimWave: number;
  phase?: number;
  colorBottom: string;
  colorMid: string;
  colorTop: string;
  cols?: number;
  rows?: number;
}

/**
 * Hand-cut crepe paper wrap: a pleated cone around the bouquet, dipping at the
 * front so the blooms spill out, with a taller back that frames them.
 */
export function createWrapGeometry(o: WrapOptions): THREE.BufferGeometry {
  const cols = o.cols ?? 96;
  const rows = o.rows ?? 28;
  const phase = o.phase ?? 0;
  const count = (cols + 1) * (rows + 1);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];

  const cBottom = new THREE.Color(o.colorBottom);
  const cMid = new THREE.Color(o.colorMid);
  const cTop = new THREE.Color(o.colorTop);
  const c = new THREE.Color();
  // Radius is driven by absolute height, not by rim-relative progress, so every
  // horizontal cross-section of the cone stays circular even though the rim
  // dips at the front and rises at the back.
  const fullHeight = o.topY - o.bottomY + 0.22;

  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (let i = 0; i <= cols; i++) {
      const theta = (i / cols) * Math.PI * 2;
      const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
      const front = Math.exp(-Math.pow(wrapped / 0.92, 2));
      const back = Math.exp(-Math.pow((Math.PI - Math.abs(wrapped)) / 0.85, 2));

      const rimY =
        o.topY -
        o.frontDip * front +
        0.2 * back +
        o.rimWave * Math.sin(theta * 4 + phase * 1.7) * (0.35 + 0.65 * front);
      const y = THREE.MathUtils.lerp(o.bottomY, rimY, t);
      const u = THREE.MathUtils.clamp((y - o.bottomY) / fullHeight, 0, 1);

      const profile =
        o.baseRadius +
        o.flareRadius * Math.pow(u, 1.32) +
        0.2 * Math.pow(u, 7);
      const bell = THREE.MathUtils.smoothstep(u, 0.06, 0.84);
      const wave = Math.sin(
        o.pleats * theta + phase + 0.55 * Math.sin(2 * theta + phase)
      );
      const pleat = 1 + o.pleatDepth * (0.55 + 0.45 * wave) * bell;
      const r = profile * pleat;

      const idx = j * (cols + 1) + i;
      positions[idx * 3] = Math.sin(theta) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.cos(theta) * r;
      uvs[idx * 2] = i / cols;
      uvs[idx * 2 + 1] = u;

      if (u < 0.55) {
        c.copy(cBottom).lerp(cMid, THREE.MathUtils.smoothstep(u, 0, 0.55));
      } else {
        c.copy(cMid).lerp(cTop, THREE.MathUtils.smoothstep(u, 0.55, 1));
      }
      // Soft pleat shading, and a touch of shadow in the dipped front opening
      const shade = 0.9 + 0.1 * (0.5 + 0.5 * wave);
      c.multiplyScalar(shade * (1 - 0.03 * front * t));
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;
    }
  }

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const d = a + cols + 1;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface RibbonStripOptions {
  width: number;
  segments?: number;
  twist?: number;
  widthAt?: (t: number) => number;
  faceNormal?: THREE.Vector3;
}

/**
 * Flat satin ribbon strip that sweeps along a curve. The strip lies roughly in
 * the plane facing `faceNormal`, with an optional twist around the curve.
 */
export function createRibbonStrip(
  curve: THREE.CatmullRomCurve3,
  o: RibbonStripOptions
): THREE.BufferGeometry {
  const seg = o.segments ?? 44;
  const face = (o.faceNormal ?? new THREE.Vector3(0, 0, 1)).clone().normalize();
  const positions = new Float32Array((seg + 1) * 2 * 3);
  const uvs = new Float32Array((seg + 1) * 2 * 2);
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPoint(t, p);
    curve.getTangent(t, tan).normalize();
    n.copy(face);
    if (Math.abs(n.dot(tan)) > 0.9) n.set(1, 0, 0);
    side.crossVectors(tan, n).normalize();
    const twist = (o.twist ?? 0) * Math.sin(Math.PI * t);
    if (twist !== 0) side.applyAxisAngle(tan, twist);
    const half = (o.width * (o.widthAt ? o.widthAt(t) : 1)) / 2;

    positions[i * 6] = p.x + side.x * half;
    positions[i * 6 + 1] = p.y + side.y * half;
    positions[i * 6 + 2] = p.z + side.z * half;
    positions[i * 6 + 3] = p.x - side.x * half;
    positions[i * 6 + 4] = p.y - side.y * half;
    positions[i * 6 + 5] = p.z - side.z * half;

    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = t;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = t;

    if (i < seg) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * A curved eucalyptus sprig: thin stem with alternating rounded leaves, baked
 * into a single vertex-coloured geometry so each sprig is one draw call.
 */
export function createSprigGeometry(
  points: [number, number, number][],
  seed: number,
  leafCount = 9
): THREE.BufferGeometry {
  const rng = mulberry32(seed);
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    "centripetal"
  );

  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.TubeGeometry(curve, 26, 0.025, 6, false);
  paintGeometry(stem, "#6e8a74");
  parts.push(stem);

  const leafGeo = createEucalyptusLeafGeometry();
  const tints = ["#95ae9d", "#abc3b3", "#86a28f", "#b7ccba"];
  const up = new THREE.Vector3(0, 1, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const q = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const scl = new THREE.Vector3();

  for (let i = 0; i < leafCount; i++) {
    const t = 0.16 + (i / Math.max(1, leafCount - 1)) * 0.84;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, zAxis);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    const sign = i % 2 === 0 ? 1 : -1;
    const dir = tan
      .clone()
      .multiplyScalar(0.26)
      .addScaledVector(side, sign * (0.76 + rng() * 0.2))
      .add(
        new THREE.Vector3(
          (rng() - 0.5) * 0.22,
          0.16 + rng() * 0.22,
          0.3 + rng() * 0.26
        )
      )
      .normalize();

    q.setFromUnitVectors(up, dir);
    qRoll.setFromAxisAngle(dir, (rng() - 0.5) * 1.1 + sign * 0.35);
    q.premultiply(qRoll);

    const size = 0.3 + rng() * 0.1 - t * 0.07;
    scl.set(size, size * (0.95 + rng() * 0.25), size * 0.8);
    m.compose(p, q, scl);

    const leaf = leafGeo.clone();
    paintGeometry(leaf, tints[i % tints.length], 0.4);
    leaf.applyMatrix4(m);
    parts.push(leaf);
  }
  leafGeo.dispose();

  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  if (!merged) throw new Error("Sprig geometry could not be merged.");
  return merged;
}

/**
 * Radial white glow used for the soft shadow under the bouquet.
 */
export function createGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.4, "rgba(255,255,255,0.55)");
    grad.addColorStop(0.75, "rgba(255,255,255,0.14)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
