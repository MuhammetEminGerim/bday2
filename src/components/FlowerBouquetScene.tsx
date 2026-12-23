"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  ROSE_PALETTES,
  RosePaletteKey,
  createGlowTexture,
  createLeafGeometry,
  createRibbonStrip,
  createRosePetalGeometry,
  createSakuraPetalGeometry,
  createSprigGeometry,
  createWrapGeometry,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  mulberry32,
} from "./bouquet/geometry";

export interface FlowerBouquetSceneProps {
  started: boolean;
}

interface EngineApi {
  startBloom: () => void;
}

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

/* ---------------------------------- data --------------------------------- */

const ROSE_RINGS = [
  { count: 4, radius: 0.03, size: 0.42, open: 1.04, closed: 1.46, delay: 0.34 },
  { count: 5, radius: 0.055, size: 0.56, open: 0.84, closed: 1.43, delay: 0.24 },
  { count: 6, radius: 0.085, size: 0.7, open: 0.64, closed: 1.4, delay: 0.13 },
  { count: 7, radius: 0.12, size: 0.86, open: 0.48, closed: 1.36, delay: 0.04 },
] as const;

const ROSE_RING_TWIST = [0.45, 0.12, 0.62, 0.0];

interface RoseDef {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  palette: RosePaletteKey;
  delay: number;
}

const ROSE_DEFS: RoseDef[] = [
  { pos: [0.0, 1.56, 0.3], rot: [-0.1, 0.0, 0.1], scale: 0.8, palette: "blush", delay: 0.42 },
  { pos: [-1.0, 1.02, 0.42], rot: [0.06, -0.28, 0.26], scale: 0.68, palette: "cream", delay: 0.58 },
  { pos: [1.02, 1.1, 0.38], rot: [0.04, 0.26, -0.24], scale: 0.7, palette: "dusty", delay: 0.66 },
  { pos: [-1.04, 0.0, 0.78], rot: [-0.12, -0.36, 0.34], scale: 0.64, palette: "peach", delay: 0.84 },
  { pos: [0.98, 0.04, 0.8], rot: [-0.1, 0.34, -0.3], scale: 0.65, palette: "blush", delay: 0.92 },
  { pos: [0.0, 0.44, 0.96], rot: [-0.18, 0.04, -0.08], scale: 0.6, palette: "rose", delay: 0.76 },
  { pos: [0.38, 2.02, -0.2], rot: [0.16, 0.12, -0.12], scale: 0.68, palette: "peach", delay: 0.74 },
  { pos: [-0.56, 1.82, -0.3], rot: [0.14, -0.2, 0.18], scale: 0.62, palette: "dusty", delay: 0.7 },
];

interface SakuraDef {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  delay: number;
  ivory: boolean;
}

const SAKURA_DEFS: SakuraDef[] = [
  { pos: [-0.44, 0.98, 1.02], rot: [-0.18, -0.25, 0.2], scale: 0.72, delay: 1.18, ivory: true },
  { pos: [0.72, 0.62, 1.02], rot: [-0.22, 0.28, -0.25], scale: 0.66, delay: 1.28, ivory: false },
  { pos: [-1.62, 0.58, 0.42], rot: [-0.05, -0.55, 0.5], scale: 0.64, delay: 1.36, ivory: false },
  { pos: [1.66, 0.66, 0.38], rot: [-0.05, 0.55, -0.5], scale: 0.62, delay: 1.44, ivory: true },
];

interface LeafDef {
  pos: [number, number, number];
  dir: [number, number, number];
  roll: number;
  scale: number;
  delay: number;
}

const LEAF_DEFS: LeafDef[] = [
  { pos: [-0.9, 0.14, 0.28], dir: [-0.84, 0.56, 0.1], roll: 0.3, scale: 1.02, delay: 0.2 },
  { pos: [0.9, 0.16, 0.28], dir: [0.84, 0.54, 0.08], roll: -0.3, scale: 1.0, delay: 0.24 },
  { pos: [-1.08, -0.05, 0.52], dir: [-0.72, 0.05, 0.68], roll: 0.5, scale: 0.95, delay: 0.28 },
  { pos: [1.08, -0.05, 0.52], dir: [0.72, 0.02, 0.68], roll: -0.5, scale: 0.95, delay: 0.3 },
  { pos: [-0.5, 0.08, 0.86], dir: [-0.48, -0.22, 0.84], roll: 0.35, scale: 0.66, delay: 0.34 },
  { pos: [0.5, 0.08, 0.86], dir: [0.48, -0.24, 0.84], roll: -0.35, scale: 0.66, delay: 0.36 },
  { pos: [0.04, 0.0, 1.0], dir: [0.06, -0.5, 0.86], roll: 0.2, scale: 0.58, delay: 0.4 },
  { pos: [-0.55, 1.82, -0.02], dir: [-0.62, 0.8, -0.1], roll: 0.25, scale: 0.82, delay: 0.26 },
  { pos: [0.58, 1.86, -0.02], dir: [0.62, 0.78, -0.12], roll: -0.25, scale: 0.82, delay: 0.24 },
  { pos: [-1.0, 0.55, -0.3], dir: [-0.86, 0.42, -0.34], roll: 0.4, scale: 0.95, delay: 0.22 },
  { pos: [1.02, 0.6, -0.32], dir: [0.86, 0.4, -0.36], roll: -0.4, scale: 0.95, delay: 0.22 },
  { pos: [-0.84, 1.32, 0.35], dir: [-0.86, 0.5, 0.12], roll: 0.45, scale: 0.8, delay: 0.3 },
  { pos: [0.86, 1.34, 0.32], dir: [0.86, 0.48, 0.1], roll: -0.45, scale: 0.8, delay: 0.32 },
];

const SPRIG_DEFS: {
  points: [number, number, number][];
  seed: number;
  leaves: number;
  delay: number;
}[] = [
  { points: [[-0.5, -0.05, -0.2], [-1.45, 0.35, -0.25], [-2.0, 1.25, -0.2]], seed: 11, leaves: 9, delay: 0.26 },
  { points: [[0.5, -0.02, -0.2], [1.45, 0.4, -0.25], [2.02, 1.35, -0.22]], seed: 12, leaves: 9, delay: 0.3 },
  { points: [[-0.35, 0.75, -0.35], [-0.95, 1.6, -0.4], [-1.35, 2.22, -0.32]], seed: 13, leaves: 8, delay: 0.34 },
  { points: [[0.35, 0.82, -0.35], [0.98, 1.66, -0.4], [1.42, 2.26, -0.34]], seed: 14, leaves: 8, delay: 0.38 },
  { points: [[-0.78, -0.05, 0.42], [-1.55, -0.22, 0.5], [-1.94, -0.82, 0.38]], seed: 15, leaves: 7, delay: 0.42 },
  { points: [[0.78, -0.02, 0.42], [1.56, -0.2, 0.5], [1.96, -0.8, 0.38]], seed: 16, leaves: 7, delay: 0.46 },
];

const BABY_CLUSTERS: [number, number, number][] = [
  [-1.42, 1.66, 0.1],
  [1.46, 1.74, 0.05],
  [-1.7, 0.3, 0.45],
  [1.7, 0.24, 0.45],
  [0.2, 2.32, -0.14],
  [-0.62, 2.08, 0.0],
  [0.78, 2.12, 0.0],
  [1.46, 0.86, 0.6],
  [-1.48, 0.88, 0.58],
];
const BABY_PALETTE = ["#fffdfb", "#fff2f5", "#ffe9ef", "#fff7ee"];

const FALLING_PALETTE = ["#ffffff", "#ffe6ef", "#ffd3e2", "#fff3e6", "#f9c1d4"];

const RIBBON_Y = -1.66;
const RIBBON_RADIUS = 0.42;
const RIBBON_KNOT_Z = 0.46;

/* -------------------------------- interfaces ------------------------------ */

interface RosePetal {
  holder: THREE.Object3D;
  open: number;
  closed: number;
  delay: number;
}

interface RoseRecord {
  group: THREE.Group;
  petals: RosePetal[];
  basePos: [number, number, number];
  baseRot: [number, number, number];
  baseScale: number;
  delay: number;
  phase: number;
}

interface SakuraRecord {
  group: THREE.Group;
  petals: { holder: THREE.Object3D; delay: number }[];
  center: THREE.Group;
  basePos: [number, number, number];
  baseRot: [number, number, number];
  baseScale: number;
  delay: number;
  phase: number;
}

interface FallingPetal {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  targetFall: number;
  rot: THREE.Euler;
  rotSpeed: THREE.Vector3;
  phase: number;
  swayFreq: number;
  swayAmp: number;
  scale: number;
  burst: boolean;
}

/* -------------------------------- component ------------------------------- */

export function FlowerBouquetScene(props: FlowerBouquetSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<EngineApi | null>(null);
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    if (props.started) apiRef.current?.startBloom();
  }, [props.started]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // --- Canvas & renderer (created imperatively so StrictMode remounts stay clean) ---
    const canvas = document.createElement("canvas");
    canvas.className =
      "block h-full w-full select-none rounded-[2rem] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#b85d76]/60";
    canvas.style.touchAction = "pan-y";
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Üç boyutlu çiçek buketi: tomurcuktan açılan güller, sakuralar ve okaliptüs yaprakları. Sürükleyerek döndürebilir, dokunarak yaprak dökebilirsin."
    );
    container.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      canvas.remove();
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

    // --- Soft studio lighting: warm key, blush fill, cool rim ---
    scene.add(new THREE.HemisphereLight("#fffaf6", "#e8bfcb", 1.5));

    const keyLight = new THREE.DirectionalLight("#fff3ea", 2.3);
    keyLight.position.set(3.2, 5.5, 6.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#ffd7e4", 1.15);
    fillLight.position.set(-4.5, 1.2, 4.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#ffe6cf", 0.95);
    rimLight.position.set(0.5, 4.0, -4.5);
    scene.add(rimLight);

    const glowTex = track(createGlowTexture());

    // --- Soft shadow that grounds the bouquet ---
    const shadowMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: "#8b5a66",
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    const shadow = new THREE.Sprite(shadowMat);
    shadow.position.set(0, -2.72, -0.2);
    shadow.scale.set(3.5, 0.95, 1);
    scene.add(shadow);

    // --- Group hierarchy ---
    const bouquetGroup = new THREE.Group();
    scene.add(bouquetGroup);
    const paperGroup = new THREE.Group();
    bouquetGroup.add(paperGroup);
    const floraGroup = new THREE.Group();
    bouquetGroup.add(floraGroup);

    // --- Crepe paper wrap (two pleated layers) ---
    const wrapMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        vertexColors: true,
        roughness: 0.82,
        metalness: 0,
        sheen: 0.5,
        sheenColor: new THREE.Color("#fff0ea"),
        sheenRoughness: 0.8,
        side: THREE.DoubleSide,
        emissive: new THREE.Color("#6e4652"),
        emissiveIntensity: 0.035,
      })
    );

    const outerWrapGeo = track(
      createWrapGeometry({
        bottomY: -2.62,
        topY: -0.32,
        baseRadius: 0.05,
        flareRadius: 1.28,
        pleats: 9,
        pleatDepth: 0.055,
        frontDip: 0.46,
        rimWave: 0.05,
        colorBottom: "#c98a9e",
        colorMid: "#efc4d0",
        colorTop: "#fff2ec",
      })
    );
    const innerWrapGeo = track(
      createWrapGeometry({
        bottomY: -2.2,
        topY: -0.22,
        baseRadius: 0.04,
        flareRadius: 1.12,
        pleats: 14,
        pleatDepth: 0.045,
        frontDip: 0.4,
        rimWave: 0.035,
        phase: 1.4,
        colorBottom: "#dba3b3",
        colorMid: "#f6d0da",
        colorTop: "#ffe7e0",
      })
    );
    paperGroup.add(new THREE.Mesh(outerWrapGeo, wrapMat));
    paperGroup.add(new THREE.Mesh(innerWrapGeo, wrapMat));

    // --- Satin ribbon: folded band, bow loops, tails and knot ---
    const ribbonMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#c25c77",
        roughness: 0.36,
        metalness: 0.05,
        clearcoat: 0.35,
        clearcoatRoughness: 0.4,
        sheen: 0.9,
        sheenColor: new THREE.Color("#ffd0dc"),
        sheenRoughness: 0.35,
        side: THREE.DoubleSide,
        emissive: new THREE.Color("#4a1626"),
        emissiveIntensity: 0.05,
      })
    );
    const ribbonLightMat = ribbonMat.clone();
    ribbonLightMat.color.set("#dc89a0");
    disposables.push(ribbonLightMat);

    const bandGroup = new THREE.Group();
    bandGroup.position.set(0, RIBBON_Y, 0);
    bouquetGroup.add(bandGroup);
    const bandGeoA = track(
      new THREE.TorusGeometry(RIBBON_RADIUS, 0.052, 10, 56)
    );
    const bandGeoB = track(
      new THREE.TorusGeometry(RIBBON_RADIUS + 0.006, 0.026, 8, 56)
    );
    const bandA = new THREE.Mesh(bandGeoA, ribbonMat);
    bandA.rotation.x = Math.PI / 2;
    bandA.position.y = -0.03;
    const bandB = new THREE.Mesh(bandGeoB, ribbonLightMat);
    bandB.rotation.x = Math.PI / 2;
    bandB.position.y = 0.034;
    bandGroup.add(bandA, bandB);

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, RIBBON_Y, RIBBON_KNOT_Z);
    bouquetGroup.add(bowGroup);

    const buildStrip = (
      pts: [number, number, number][],
      width: number,
      twist: number,
      widthAt?: (t: number) => number
    ) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        "centripetal"
      );
      return track(
        createRibbonStrip(curve, { width, twist, widthAt, segments: 48 })
      );
    };

    const loopWidthAt = (t: number) => 0.7 + 0.3 * Math.sin(Math.PI * t);
    const rightLoop = new THREE.Mesh(
      buildStrip(
        [
          [0.02, 0.02, 0.03],
          [0.28, 0.3, 0.06],
          [0.62, 0.34, 0.0],
          [0.76, 0.04, -0.05],
          [0.52, -0.2, 0.0],
          [0.2, -0.12, 0.06],
          [0.02, 0.0, 0.03],
        ],
        0.17,
        0.55,
        loopWidthAt
      ),
      ribbonMat
    );
    const leftLoop = new THREE.Mesh(
      buildStrip(
        [
          [-0.02, 0.02, 0.03],
          [-0.27, 0.3, 0.06],
          [-0.6, 0.33, 0.0],
          [-0.74, 0.05, -0.05],
          [-0.5, -0.2, 0.0],
          [-0.19, -0.12, 0.06],
          [-0.02, 0.0, 0.03],
        ],
        0.17,
        0.55,
        loopWidthAt
      ),
      ribbonMat
    );
    const tailTaper = (t: number) => 1.04 - 0.18 * t;
    const rightTail = new THREE.Mesh(
      buildStrip(
        [
          [0.03, -0.08, 0.06],
          [0.22, -0.34, 0.02],
          [0.42, -0.56, -0.12],
          [0.36, -0.78, -0.26],
          [0.5, -0.98, -0.36],
        ],
        0.18,
        0.3,
        tailTaper
      ),
      ribbonMat
    );
    const leftTail = new THREE.Mesh(
      buildStrip(
        [
          [-0.03, -0.08, 0.06],
          [-0.2, -0.32, 0.02],
          [-0.38, -0.5, -0.1],
          [-0.3, -0.74, -0.24],
          [-0.42, -0.92, -0.34],
        ],
        0.18,
        0.3,
        tailTaper
      ),
      ribbonLightMat
    );
    const knotGeo = track(new THREE.SphereGeometry(0.115, 16, 12));
    const knot = new THREE.Mesh(knotGeo, ribbonMat);
    knot.scale.set(1.15, 0.95, 0.85);
    bowGroup.add(rightLoop, leftLoop, rightTail, leftTail, knot);

    // --- Shared flower geometries & materials ---
    const rng = mulberry32(25122026);

    const roseGeoCache = new Map<RosePaletteKey, THREE.BufferGeometry>();
    const roseMatCache = new Map<RosePaletteKey, THREE.MeshPhysicalMaterial>();
    const getRoseGeo = (palette: RosePaletteKey) => {
      let geo = roseGeoCache.get(palette);
      if (!geo) {
        geo = track(createRosePetalGeometry(ROSE_PALETTES[palette]));
        roseGeoCache.set(palette, geo);
      }
      return geo;
    };
    const getRoseMat = (palette: RosePaletteKey) => {
      let mat = roseMatCache.get(palette);
      if (!mat) {
        const p = ROSE_PALETTES[palette];
        mat = track(
          new THREE.MeshPhysicalMaterial({
            color: "#ffffff",
            vertexColors: true,
            roughness: 0.56,
            metalness: 0,
            clearcoat: 0.16,
            clearcoatRoughness: 0.5,
            sheen: 0.85,
            sheenColor: new THREE.Color(p.sheen),
            sheenRoughness: 0.55,
            side: THREE.DoubleSide,
            emissive: new THREE.Color(p.base),
            emissiveIntensity: 0.04,
          })
        );
        roseMatCache.set(palette, mat);
      }
      return mat;
    };

    const throatGeo = track(new THREE.SphereGeometry(0.085, 10, 8));
    const throatMat = track(
      new THREE.MeshBasicMaterial({ color: "#8a3a55" })
    );

    // --- Roses ---
    const roses: RoseRecord[] = [];
    ROSE_DEFS.forEach((def) => {
      const group = new THREE.Group();
      group.position.set(def.pos[0], def.pos[1], def.pos[2]);
      const petals: RosePetal[] = [];

      ROSE_RINGS.forEach((ring, ringIdx) => {
        for (let p = 0; p < ring.count; p++) {
          const pivot = new THREE.Group();
          pivot.rotation.z =
            (p / ring.count) * TAU +
            ROSE_RING_TWIST[ringIdx] +
            (rng() - 0.5) * 0.1;
          const holder = new THREE.Group();
          holder.position.y = ring.radius;
          holder.scale.setScalar(ring.size * (0.94 + rng() * 0.12));
          holder.rotation.x = ring.closed;
          holder.add(new THREE.Mesh(getRoseGeo(def.palette), getRoseMat(def.palette)));
          pivot.add(holder);
          group.add(pivot);
          petals.push({
            holder,
            open: ring.open + (rng() - 0.5) * 0.09,
            closed: ring.closed,
            delay: ring.delay + p * 0.012 + (rng() - 0.5) * 0.02,
          });
        }
      });

      const throat = new THREE.Mesh(throatGeo, throatMat);
      throat.position.z = -0.04;
      group.add(throat);

      floraGroup.add(group);
      roses.push({
        group,
        petals,
        basePos: def.pos,
        baseRot: def.rot,
        baseScale: def.scale,
        delay: def.delay,
        phase: rng() * TAU,
      });
    });

    // --- Sakura accent blossoms ---
    const sakuraGeo = track(createSakuraPetalGeometry());
    const sakuraBlushMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        vertexColors: true,
        roughness: 0.6,
        metalness: 0,
        side: THREE.DoubleSide,
        emissive: new THREE.Color("#ffd9e4"),
        emissiveIntensity: 0.09,
      })
    );
    const sakuraIvoryMat = track(sakuraBlushMat.clone());
    sakuraIvoryMat.color.set("#fff3e4");

    const coreGeo = track(new THREE.SphereGeometry(0.075, 14, 10));
    const coreMat = track(
      new THREE.MeshStandardMaterial({
        color: "#e6a94a",
        emissive: new THREE.Color("#b9761f"),
        emissiveIntensity: 0.35,
        roughness: 0.45,
      })
    );
    const stamenGeo = track(new THREE.SphereGeometry(0.026, 8, 6));
    const stamenMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffe29b",
        emissive: new THREE.Color("#f0b03c"),
        emissiveIntensity: 0.5,
        roughness: 0.4,
      })
    );

    const sakuras: SakuraRecord[] = [];
    SAKURA_DEFS.forEach((def) => {
      const group = new THREE.Group();
      group.position.set(def.pos[0], def.pos[1], def.pos[2]);
      const mat = def.ivory ? sakuraIvoryMat : sakuraBlushMat;

      const petals: { holder: THREE.Object3D; delay: number }[] = [];
      for (let p = 0; p < 5; p++) {
        const pivot = new THREE.Group();
        pivot.rotation.z = (p / 5) * TAU + (rng() - 0.5) * 0.08;
        const holder = new THREE.Group();
        holder.rotation.x = 1.28;
        holder.add(new THREE.Mesh(sakuraGeo, mat));
        pivot.add(holder);
        group.add(pivot);
        petals.push({ holder, delay: p * 0.035 });
      }

      const center = new THREE.Group();
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.scale.z = 0.62;
      center.add(core);
      for (let s = 0; s < 11; s++) {
        const a = (s / 11) * TAU + (s % 2) * 0.14;
        const rr = 0.105 + (s % 3) * 0.03;
        const stamen = new THREE.Mesh(stamenGeo, stamenMat);
        stamen.position.set(
          Math.cos(a) * rr,
          Math.sin(a) * rr,
          0.07 + (s % 2) * 0.028
        );
        center.add(stamen);
      }
      center.position.z = 0.055;
      group.add(center);

      floraGroup.add(group);
      sakuras.push({
        group,
        petals,
        center,
        basePos: def.pos,
        baseRot: def.rot,
        baseScale: def.scale,
        delay: def.delay,
        phase: rng() * TAU,
      });
    });

    // --- Rose leaves ---
    const leafGeo = track(createLeafGeometry());
    const leafMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        vertexColors: true,
        roughness: 0.72,
        metalness: 0,
        side: THREE.DoubleSide,
        emissive: new THREE.Color("#223326"),
        emissiveIntensity: 0.06,
      })
    );
    interface LeafRecord {
      holder: THREE.Group;
      mesh: THREE.Mesh;
      basePos: [number, number, number];
      delay: number;
      phase: number;
      amp: number;
    }
    const leaves: LeafRecord[] = [];
    LEAF_DEFS.forEach((def) => {
      const holder = new THREE.Group();
      holder.position.set(def.pos[0], def.pos[1], def.pos[2]);
      const dir = new THREE.Vector3(def.dir[0], def.dir[1], def.dir[2]).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
      q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, def.roll));
      holder.quaternion.copy(q);
      const mesh = new THREE.Mesh(leafGeo, leafMat);
      mesh.scale.setScalar(def.scale);
      holder.add(mesh);
      floraGroup.add(holder);
      leaves.push({
        holder,
        mesh,
        basePos: def.pos,
        delay: def.delay,
        phase: rng() * TAU,
        amp: 0.55 + THREE.MathUtils.clamp(def.pos[1] / 2.0, 0, 1.1) * 0.65,
      });
    });

    // --- Eucalyptus sprigs ---
    const sprigMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        vertexColors: true,
        roughness: 0.78,
        metalness: 0,
        side: THREE.DoubleSide,
        emissive: new THREE.Color("#26362b"),
        emissiveIntensity: 0.05,
      })
    );
    const sprigs: {
      group: THREE.Group;
      delay: number;
      phase: number;
      amp: number;
    }[] = [];
    SPRIG_DEFS.forEach((def) => {
      const geo = track(createSprigGeometry(def.points, def.seed, def.leaves));
      const group = new THREE.Group();
      group.add(new THREE.Mesh(geo, sprigMat));
      floraGroup.add(group);
      sprigs.push({
        group,
        delay: def.delay,
        phase: rng() * TAU,
        amp: 0.8 + rng() * 0.45,
      });
    });

    // --- Baby's breath filler puffs ---
    interface BabySeed {
      pos: THREE.Vector3;
      scale: number;
      delay: number;
      spin: number;
      phase: number;
      height: number;
    }
    const babySeeds: BabySeed[] = [];
    BABY_CLUSTERS.forEach((center, ci) => {
      for (let k = 0; k < 8; k++) {
        const a = rng() * TAU;
        const rr = Math.sqrt(rng()) * 0.2;
        babySeeds.push({
          pos: new THREE.Vector3(
            center[0] + Math.cos(a) * rr * 1.15 + (rng() - 0.5) * 0.1,
            center[1] + Math.sin(a) * rr * 0.9 + (rng() - 0.5) * 0.1,
            center[2] + (rng() - 0.5) * 0.28
          ),
          scale: 0.6 + rng() * 0.75,
          delay: 0.95 + ci * 0.035 + k * 0.015,
          spin: rng() * TAU,
          phase: rng() * TAU,
          height:
            0.7 +
            THREE.MathUtils.clamp(center[1] / 2.2, 0.15, 1.15) * 0.45,
        });
      }
    });
    const babyGeo = track(new THREE.IcosahedronGeometry(0.062, 1));
    const babyMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.85,
        metalness: 0,
        flatShading: true,
        emissive: new THREE.Color("#ffe9e4"),
        emissiveIntensity: 0.14,
      })
    );
    const babyMesh = new THREE.InstancedMesh(babyGeo, babyMat, babySeeds.length);
    babyMesh.frustumCulled = false;
    babyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    {
      const c = new THREE.Color();
      babySeeds.forEach((seed, i) => {
        c.set(BABY_PALETTE[i % BABY_PALETTE.length]);
        babyMesh.setColorAt(i, c);
      });
      if (babyMesh.instanceColor) babyMesh.instanceColor.needsUpdate = true;
    }
    floraGroup.add(babyMesh);

    // --- Drifting petals ---
    const petalCount = container.clientWidth < 520 ? 22 : 34;
    const fallingGeo = track(
      createRosePetalGeometry({
        base: "#e891b0",
        mid: "#f6bdd2",
        tip: "#fff5f8",
        sheen: "#ffe0ea",
      })
    );
    const fallingMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        vertexColors: true,
        roughness: 0.6,
        metalness: 0,
        side: THREE.DoubleSide,
        emissive: new THREE.Color("#7a3348"),
        emissiveIntensity: 0.07,
      })
    );
    const fallingMesh = new THREE.InstancedMesh(
      fallingGeo,
      fallingMat,
      petalCount
    );
    fallingMesh.frustumCulled = false;
    fallingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fallingMesh.visible = false;
    {
      const c = new THREE.Color();
      for (let i = 0; i < petalCount; i++) {
        c.set(FALLING_PALETTE[i % FALLING_PALETTE.length]);
        fallingMesh.setColorAt(i, c);
      }
      if (fallingMesh.instanceColor) fallingMesh.instanceColor.needsUpdate = true;
    }
    scene.add(fallingMesh);
    const fallingPetals: FallingPetal[] = [];

    const resetPetal = (fp: FallingPetal, scatter: boolean) => {
      fp.pos.set(
        (rng() * 2 - 1) * 1.9,
        scatter ? -1.2 + rng() * 4.0 : 2.25 + rng() * 0.9,
        0.45 + rng() * 1.25
      );
      fp.vel.set((rng() - 0.5) * 0.18, -(0.22 + rng() * 0.26), 0);
      fp.targetFall = fp.vel.y;
      fp.rot.set(rng() * TAU, rng() * TAU, rng() * TAU);
      fp.rotSpeed.set((rng() - 0.5) * 1.9, (rng() - 0.5) * 1.5, (rng() - 0.5) * 1.9);
      fp.phase = rng() * TAU;
      fp.swayFreq = 0.7 + rng() * 1.3;
      fp.swayAmp = 0.2 + rng() * 0.32;
      fp.scale = 0.18 + rng() * 0.1;
      fp.burst = false;
    };

    for (let i = 0; i < fallingMesh.count; i++) {
      const fp: FallingPetal = {
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        targetFall: 0,
        rot: new THREE.Euler(),
        rotSpeed: new THREE.Vector3(),
        phase: 0,
        swayFreq: 1,
        swayAmp: 0.3,
        scale: 0.24,
        burst: false,
      };
      resetPetal(fp, true);
      fallingPetals.push(fp);
    }

    // --- Interaction & animation state ---
    const pointerTarget = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    const dummy = new THREE.Object3D();
    let yawTarget = 0;
    let yaw = 0;
    let yawVel = 0;
    let pitchTarget = -0.02;
    let pitch = -0.02;
    let dragging = false;
    let activePointer: number | null = null;
    let activePointerType = "mouse";
    let lastX = 0;
    let lastY = 0;
    let startX = 0;
    let startY = 0;
    let moved = false;
    let lastMoveTime = 0;
    let dragVelocity = 0;
    let shakeAmp = 0;
    let shakeClock = 0;
    let burstCursor = 0;
    const burstOrigins = roses.map(() => new THREE.Vector3());

    let width = 1;
    let height = 1;
    let baseCamZ = 11.2;
    const baseCamY = 0.04;
    let lastNow = 0;
    let simTime = 0;
    let bloomStart: number | null = propsRef.current.started
      ? performance.now() + 120
      : null;

    const DESIRED_WIDTH = 5.25;
    const DESIRED_HEIGHT = 6.35;

    const fitCamera = () => {
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const aspect = width / height || 1;
      camera.aspect = aspect;
      baseCamZ = Math.max(
        DESIRED_HEIGHT / (2 * tanHalf),
        DESIRED_WIDTH / (2 * tanHalf * aspect)
      );
      camera.updateProjectionMatrix();
    };

    // --- Wind model: a slow breathing breeze with rolling gusts ---
    const gustAt = (time: number) =>
      Math.pow(
        Math.max(
          0,
          0.5 +
            0.5 *
              (0.65 * Math.sin(time * 0.52 + 0.4) +
                0.35 * Math.sin(time * 0.27 + 1.9))
        ),
        1.6
      ) * 1.15;
    const windAt = (time: number) => {
      const gust = gustAt(time);
      const sway =
        Math.sin(time * 1.55) * 0.68 + Math.sin(time * 2.62 + 1.1) * 0.32;
      const swayZ =
        Math.sin(time * 1.25 + 0.7) * 0.64 + Math.sin(time * 2.1 + 2.4) * 0.36;
      return {
        x: sway * (0.42 + 0.52 * gust) + gust * 0.42,
        z: swayZ * (0.4 + 0.45 * gust),
        gust,
      };
    };
    const WIND_LAG = 0.09;

    const spawnBurst = () => {
      if (fallingPetals.length === 0) return;
      let spawned = 0;
      for (let i = 0; i < fallingPetals.length && spawned < 14; i++) {
        const fp = fallingPetals[(burstCursor + i * 3) % fallingPetals.length];
        if (fp.burst) continue;
        const origin = burstOrigins[Math.floor(rng() * burstOrigins.length)];
        fp.burst = true;
        fp.pos.set(
          origin.x + (rng() - 0.5) * 0.7,
          origin.y + (rng() - 0.5) * 0.65,
          Math.max(0.85, origin.z + 0.3 + rng() * 0.3)
        );
        const angle = rng() * TAU;
        const speed = 0.65 + rng() * 1.0;
        fp.vel.set(
          Math.cos(angle) * speed,
          0.42 + rng() * 0.85,
          0.08 + rng() * 0.32
        );
        fp.targetFall = -(0.24 + rng() * 0.26);
        fp.scale = 0.2 + rng() * 0.1;
        fp.rot.set(rng() * TAU, rng() * TAU, rng() * TAU);
        fp.rotSpeed.set(
          (rng() - 0.5) * 2.6,
          (rng() - 0.5) * 2.2,
          (rng() - 0.5) * 2.6
        );
        spawned++;
      }
      burstCursor = (burstCursor + 7) % fallingPetals.length;
    };

    function renderFrame(now: number) {
      const rawDt = lastNow === 0 ? 0.016 : (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));
      simTime += dt;
      const t = simTime;
      const wind = windAt(t);

      // --- Camera easing (cursor parallax) & bouquet rotation ---
      const pk = 1 - Math.exp(-dt * 3.0);
      pointer.x += (pointerTarget.x - pointer.x) * pk;
      pointer.y += (pointerTarget.y - pointer.y) * pk;

      if (!dragging) {
        yawTarget += yawVel * dt;
        if (yawTarget > 1.05) {
          yawTarget = 1.05;
          yawVel = 0;
        } else if (yawTarget < -1.05) {
          yawTarget = -1.05;
          yawVel = 0;
        }
        yawVel *= Math.exp(-dt * 2.8);
      }
      yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 14));
      pitch += (pitchTarget - pitch) * (1 - Math.exp(-dt * 10));

      if (shakeAmp > 0.001) {
        shakeClock += dt;
        shakeAmp *= Math.exp(-dt * 2.1);
      } else {
        shakeAmp = 0;
      }

      camera.position.set(pointer.x * 0.36, baseCamY + pointer.y * 0.22, baseCamZ);
      camera.lookAt(0, -0.02, 0);
      camera.updateMatrixWorld();

      // --- Bloom timeline ---
      const elapsed = bloomStart === null ? -1 : (now - bloomStart) / 1000;
      const idle = (freq: number, phase: number) => Math.sin(t * freq + phase);

      const riseT =
        elapsed < 0 ? 0 : easeOutCubic(THREE.MathUtils.clamp(elapsed / 1.0, 0, 1));
      const idleBob = idle(0.7, 0) * 0.03;
      const shakeYaw = shakeAmp * Math.sin(shakeClock * 8.3) * 0.035;
      const shakeRoll = shakeAmp * Math.sin(shakeClock * 10.5) * 0.045;
      const shakeLift = Math.abs(Math.sin(shakeClock * 9)) * 0.045 * shakeAmp;

      bouquetGroup.rotation.set(
        pitch +
          idle(0.5, 0.4) * 0.012 +
          pointer.y * -0.02 +
          wind.z * 0.017,
        yaw + idle(0.42, 0) * 0.055 + shakeYaw + wind.x * 0.02,
        idle(0.58, 1.1) * 0.012 + shakeRoll - wind.x * 0.017
      );
      bouquetGroup.position.y =
        THREE.MathUtils.lerp(-0.16, 0, riseT) +
        idleBob +
        shakeLift +
        wind.gust * 0.014;

      // Paper unfurls first
      const paperT =
        elapsed < 0 ? 0 : THREE.MathUtils.clamp(elapsed / 0.95, 0, 1);
      const paperEase = easeOutCubic(paperT);
      const paperOvershoot =
        paperT <= 0 ? 0 : Math.min(1.05, easeOutBack(paperT, 0.85));
      const paperScale = THREE.MathUtils.lerp(0.62, 1, paperOvershoot);
      paperGroup.scale.set(paperScale, 1, paperScale);
      paperGroup.rotation.y = (1 - paperEase) * -0.32;

      // Blooms cluster and nestle inside the furled paper before opening
      const floraScale = THREE.MathUtils.lerp(0.74, 1, riseT);
      floraGroup.scale.setScalar(floraScale);
      floraGroup.position.y = THREE.MathUtils.lerp(-0.38, 0, riseT);

      // Ribbon ties on once the paper is open
      const ribbonT =
        elapsed < 0 ? 0 : THREE.MathUtils.clamp((elapsed - 0.4) / 0.75, 0, 1);
      const ribbonK =
        ribbonT <= 0 ? 0.0001 : easeOutBack(ribbonT, 1.5);
      bandGroup.scale.setScalar(ribbonK);
      bowGroup.scale.setScalar(ribbonK);
      bandGroup.visible = ribbonT > 0;
      bowGroup.visible = ribbonT > 0;

      // Ribbon tails catch the breeze
      rightTail.rotation.z = wind.x * 0.06 + Math.sin(t * 1.7) * 0.02;
      leftTail.rotation.z = wind.x * 0.055 + Math.sin(t * 1.7 + 0.8) * 0.02;
      rightTail.rotation.x = -wind.z * 0.035;
      leftTail.rotation.x = -wind.z * 0.03;

      // Leaves & sprigs grow out from the bouquet heart, then ride the wind
      for (const leaf of leaves) {
        const lt =
          elapsed < 0
            ? 0
            : THREE.MathUtils.clamp((elapsed - leaf.delay) / 0.75, 0, 1);
        const k = lt <= 0 ? 0.0001 : easeOutBack(lt, 1.5);
        leaf.holder.scale.setScalar(k);
        leaf.holder.visible = lt > 0;
        const lw = windAt(t + leaf.phase * WIND_LAG);
        const flutter = Math.sin(t * 2.6 + leaf.phase) * 0.026;
        leaf.holder.position.set(
          leaf.basePos[0] + lw.x * 0.035 * leaf.amp,
          leaf.basePos[1] + lw.gust * 0.01 * leaf.amp,
          leaf.basePos[2] + lw.z * 0.025 * leaf.amp
        );
        leaf.mesh.rotation.set(
          lw.z * 0.14 * leaf.amp + flutter * 0.5,
          0,
          -lw.x * 0.2 * leaf.amp - flutter
        );
      }
      for (const sprig of sprigs) {
        const st =
          elapsed < 0
            ? 0
            : THREE.MathUtils.clamp((elapsed - sprig.delay) / 0.8, 0, 1);
        const k = st <= 0 ? 0.0001 : easeOutBack(st, 1.3);
        sprig.group.scale.setScalar(k);
        sprig.group.visible = st > 0;
        // Branches pivot around the bouquet heart so their tips sway like in a gust
        const sw = windAt(t + sprig.phase * WIND_LAG);
        const flutter = Math.sin(t * 2.9 + sprig.phase) * 0.014;
        sprig.group.rotation.set(
          sw.z * 0.055 * sprig.amp + flutter * 0.5,
          0,
          -sw.x * 0.09 * sprig.amp - flutter
        );
      }

      // Roses: bud -> layered bloom, outer petals first
      for (let i = 0; i < roses.length; i++) {
        const rose = roses[i];
        const rt =
          elapsed < 0
            ? 0
            : THREE.MathUtils.clamp((elapsed - rose.delay) / 1.55, 0, 1);
        const openT = easeInOutCubic(rt);
        const grow =
          rt <= 0
            ? 0.52
            : THREE.MathUtils.lerp(0.52, 1, easeOutBack(rt, 1.15));
        const wob = idle(0.95, rose.phase);
        const rw = windAt(t + rose.phase * WIND_LAG);
        const rhf =
          0.45 + THREE.MathUtils.clamp(rose.basePos[1] / 2.1, 0, 1.05) * 0.65;
        const rwx = rw.x * rhf;
        const rwz = rw.z * rhf;
        rose.group.position.set(
          rose.basePos[0] + rwx * 0.115,
          rose.basePos[1] + rw.gust * 0.014 * rhf + wob * 0.01,
          rose.basePos[2] + rwz * 0.06
        );
        rose.group.rotation.set(
          rose.baseRot[0] + idle(0.62, rose.phase) * 0.03 - rwz * 0.075,
          rose.baseRot[1] + idle(0.54, rose.phase * 1.3) * 0.04 + rwx * 0.09,
          rose.baseRot[2] + idle(0.7, rose.phase * 1.7) * 0.032 - rwx * 0.11
        );
        rose.group.scale.setScalar(
          Math.max(0.0001, rose.baseScale * grow * (1 + wob * 0.005))
        );

        for (const p of rose.petals) {
          const pt =
            elapsed < 0
              ? 0
              : THREE.MathUtils.clamp(
                  (elapsed - rose.delay - p.delay) / 1.0,
                  0,
                  1
                );
          const tiltK = pt <= 0 ? 0 : easeOutBack(pt, 1.15);
          const openTilt =
            p.open +
            idle(0.9, rose.phase + p.delay * 9) * 0.022 * openT;
          p.holder.rotation.x = THREE.MathUtils.lerp(
            p.closed,
            openTilt,
            Math.min(1.08, tiltK)
          );
        }

        rose.group.getWorldPosition(burstOrigins[i]);
      }

      // Sakura accents pop open in a soft wave
      for (const blossom of sakuras) {
        const st =
          elapsed < 0
            ? 0
            : THREE.MathUtils.clamp((elapsed - blossom.delay) / 1.1, 0, 1);
        const grow = st <= 0 ? 0.0001 : easeOutBack(st, 1.3);
        const openT = easeInOutCubic(st);
        blossom.group.visible = st > 0;
        blossom.group.scale.setScalar(blossom.baseScale * grow);
        const bw = windAt(t + blossom.phase * WIND_LAG);
        const bhf =
          0.55 +
          THREE.MathUtils.clamp(blossom.basePos[1] / 2.1, 0, 1.05) * 0.65;
        const bwx = bw.x * bhf;
        const bwz = bw.z * bhf;
        blossom.group.position.set(
          blossom.basePos[0] + bwx * 0.125,
          blossom.basePos[1] + bw.gust * 0.016 * bhf,
          blossom.basePos[2] + bwz * 0.065
        );
        blossom.group.rotation.set(
          blossom.baseRot[0] + idle(0.72, blossom.phase) * 0.03 - bwz * 0.085,
          blossom.baseRot[1] + idle(0.6, blossom.phase * 1.4) * 0.04 + bwx * 0.09,
          blossom.baseRot[2] + idle(0.8, blossom.phase * 1.8) * 0.035 - bwx * 0.11
        );
        for (const p of blossom.petals) {
          const pt =
            elapsed < 0
              ? 0
              : THREE.MathUtils.clamp(
                  (elapsed - blossom.delay - p.delay) / 0.9,
                  0,
                  1
                );
          const tiltK = pt <= 0 ? 0 : easeOutBack(pt, 1.2);
          const openTilt = 0.5 + idle(0.85, blossom.phase + p.delay * 12) * 0.025 * openT;
          p.holder.rotation.x = THREE.MathUtils.lerp(
            1.28,
            openTilt,
            Math.min(1.08, tiltK)
          );
        }
        blossom.center.scale.setScalar(
          THREE.MathUtils.lerp(0.2, 1, easeOutCubic(st))
        );
        blossom.center.rotation.z = t * 0.14 + blossom.phase;
      }

      // Baby's breath puffs ride the same breeze
      for (let i = 0; i < babySeeds.length; i++) {
        const seed = babySeeds[i];
        const bt =
          elapsed < 0
            ? 0
            : THREE.MathUtils.clamp((elapsed - seed.delay) / 0.6, 0, 1);
        const k = bt <= 0 ? 0.0001 : easeOutBack(bt, 1.6);
        const sw = windAt(t + seed.phase * WIND_LAG);
        const sx = sw.x * seed.height;
        dummy.position.set(
          seed.pos.x + sx * 0.055,
          seed.pos.y + sw.gust * 0.012 * seed.height,
          seed.pos.z + sw.z * seed.height * 0.03
        );
        dummy.rotation.set(seed.spin * 0.6 + sx * 0.12, seed.spin + sx * 0.1, 0);
        dummy.scale.setScalar(seed.scale * k);
        dummy.updateMatrix();
        babyMesh.setMatrixAt(i, dummy.matrix);
      }
      babyMesh.instanceMatrix.needsUpdate = true;

      // Shadow settles with the bouquet
      shadowMat.opacity = 0.34 * (elapsed < 0 ? 0.5 : Math.min(1, 0.5 + paperEase * 0.5));

      // Drifting petals (ambient rain + bursts shaken loose by a click/tap)
      let anyBurst = false;
      for (let i = 0; i < fallingPetals.length; i++) {
        if (fallingPetals[i].burst) {
          anyBurst = true;
          break;
        }
      }
      const rain = elapsed > 0.9 || anyBurst;
      fallingMesh.visible = rain;
      if (rain) {
        for (let i = 0; i < fallingPetals.length; i++) {
          const fp = fallingPetals[i];
          if (dt > 0) {
            if (fp.burst) {
              fp.vel.y = Math.max(fp.targetFall, fp.vel.y - 1.9 * dt);
              const damp = Math.exp(-dt * 1.2);
              fp.vel.x *= damp;
              fp.vel.z *= damp;
              fp.pos.addScaledVector(fp.vel, dt);
              fp.pos.x += wind.x * 0.2 * dt;
              fp.rot.x += fp.rotSpeed.x * dt * 2.2;
              fp.rot.y += fp.rotSpeed.y * dt * 2.2;
              fp.rot.z += fp.rotSpeed.z * dt * 2.2;
              if (
                fp.vel.y <= fp.targetFall + 0.01 &&
                Math.abs(fp.vel.x) < 0.08
              ) {
                fp.burst = false;
              }
            } else {
              fp.pos.y += fp.vel.y * dt;
              fp.pos.x +=
                (Math.sin(t * fp.swayFreq + fp.phase) * fp.swayAmp +
                  0.06 +
                  wind.x * 0.26) *
                dt;
              fp.pos.z += Math.cos(t * fp.swayFreq * 0.7 + fp.phase) * 0.1 * dt;
              fp.rot.x += fp.rotSpeed.x * dt;
              fp.rot.y += fp.rotSpeed.y * dt;
              fp.rot.z += fp.rotSpeed.z * dt;
            }
            if (fp.pos.y < -3.05 || Math.abs(fp.pos.x) > 2.7) {
              resetPetal(fp, false);
            }
          }
          dummy.position.copy(fp.pos);
          dummy.rotation.set(fp.rot.x, fp.rot.y, fp.rot.z);
          dummy.scale.setScalar(fp.scale);
          dummy.updateMatrix();
          fallingMesh.setMatrixAt(i, dummy.matrix);
        }
        fallingMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
    }

    // --- Pointer & keyboard interaction ---
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      activePointer = e.pointerId;
      activePointerType = e.pointerType || "mouse";
      lastX = startX = e.clientX;
      lastY = startY = e.clientY;
      moved = false;
      dragVelocity = 0;
      lastMoveTime = performance.now();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic or already-released pointers cannot be captured.
      }
      canvas.style.cursor = "grabbing";
      try {
        canvas.focus({ preventScroll: true });
      } catch {
        // Ignore focus failures in restricted environments.
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerTarget.x = THREE.MathUtils.clamp(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -1,
          1
        );
        pointerTarget.y = THREE.MathUtils.clamp(
          -(((e.clientY - rect.top) / rect.height) * 2 - 1),
          -1,
          1
        );
      }
      if (!dragging || e.pointerId !== activePointer) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      // Fingers wobble more than a mouse: allow a wider tap slop on touch
      const tapSlop = activePointerType === "touch" ? 12 : 5;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > tapSlop) moved = true;
      const now = performance.now();
      const step = Math.min(100, Math.max(8, now - lastMoveTime));
      lastMoveTime = now;
      const dYaw = dx * 0.0085;
      yawTarget = THREE.MathUtils.clamp(yawTarget + dYaw, -1.05, 1.05);
      pitchTarget = THREE.MathUtils.clamp(
        pitchTarget + dy * 0.0038,
        -0.26,
        0.3
      );
      dragVelocity = THREE.MathUtils.lerp(dragVelocity, (dYaw / step) * 1000, 0.5);
    };

    const endDrag = (e: PointerEvent, cancelled: boolean) => {
      if (!dragging || e.pointerId !== activePointer) return;
      dragging = false;
      activePointer = null;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release failures.
      }
      canvas.style.cursor = "grab";
      if (cancelled) return;
      if (!moved) {
        // A tap (no drag): shake the bouquet and knock petals loose
        shakeAmp = 1;
        shakeClock = 0;
        spawnBurst();
      } else {
        yawVel = THREE.MathUtils.clamp(dragVelocity, -4.5, 4.5);
      }
    };

    const onPointerUp = (e: PointerEvent) => endDrag(e, false);
    const onPointerCancel = (e: PointerEvent) => endDrag(e, true);
    const onPointerLeave = () => {
      if (dragging) return;
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      let handled = true;
      if (e.key === "ArrowLeft") {
        yawTarget = THREE.MathUtils.clamp(yawTarget - 0.24, -1.05, 1.05);
        yawVel = 0;
      } else if (e.key === "ArrowRight") {
        yawTarget = THREE.MathUtils.clamp(yawTarget + 0.24, -1.05, 1.05);
        yawVel = 0;
      } else if (e.key === "ArrowUp") {
        pitchTarget = THREE.MathUtils.clamp(pitchTarget - 0.08, -0.26, 0.3);
      } else if (e.key === "ArrowDown") {
        pitchTarget = THREE.MathUtils.clamp(pitchTarget + 0.08, -0.26, 0.3);
      } else if (e.key === " " || e.key === "Enter") {
        shakeAmp = 1;
        shakeClock = 0;
        spawnBurst();
      } else {
        handled = false;
      }
      if (!handled) return;
      e.preventDefault();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.style.cursor = "grab";

    // --- Sizing, visibility & animation loop ---
    const applySize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      width = w;
      height = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      fitCamera();
    };

    let rafId = 0;
    let running = false;

    const tick = (now: number) => {
      if (!running) return;
      renderFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    const resizeObserver = new ResizeObserver(applySize);
    resizeObserver.observe(container);
    applySize();

    const viewObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries[entries.length - 1]?.isIntersecting ?? true;
        if (visible) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    viewObserver.observe(container);

    const api: EngineApi = {
      startBloom: () => {
        if (bloomStart === null) bloomStart = performance.now() + 120;
      },
    };
    apiRef.current = api;

    if (propsRef.current.started) api.startBloom();
    startLoop();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("keydown", onKeyDown);
      if (apiRef.current === api) apiRef.current = null;

      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // Ignore double-dispose during StrictMode remounts.
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  return <div ref={containerRef} className="absolute inset-0" />;
}
