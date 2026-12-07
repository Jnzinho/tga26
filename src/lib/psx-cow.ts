import * as THREE from "three";

THREE.ColorManagement.enabled = false;

const YOLK = "#f4c430";
const SPOT = "#1d1a16";

const vertexShader = /* glsl */ `
  uniform vec2 uSnap;
  uniform vec3 uLightDir;
  varying vec3 vUvW;
  varying float vLight;

  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    clip.xy = floor(clip.xy / clip.w * uSnap + 0.5) / uSnap * clip.w;
    gl_Position = clip;

    vec3 n = normalize(normalMatrix * normal);
    vLight = 0.55 + 0.6 * max(dot(n, normalize(uLightDir)), 0.0);
    vUvW = vec3(uv * clip.w, clip.w);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uTint;
  uniform float uLevels;
  varying vec3 vUvW;
  varying float vLight;

  float bayer2(vec2 a) {
    a = floor(a);
    return fract(dot(a, vec2(0.5, a.y * 0.75)));
  }

  float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
  }

  void main() {
    vec2 uv = vUvW.xy / vUvW.z;
    vec3 color = texture2D(uMap, uv).rgb * uTint * vLight;
    float threshold = bayer4(gl_FragCoord.xy) - 0.5;
    color = floor(color * uLevels + threshold + 0.5) / uLevels;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function spotTexture() {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = YOLK;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = SPOT;
  const spots: [number, number, number][] = [
    [6, 6, 5],
    [18, 15, 6],
    [4, 20, 3],
  ];
  for (const [cx, cy, r] of spots) {
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const radius = r * (0.7 + ((i * 37 + cx) % 5) / 10);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
    ctx.fill();
  }
  return pixelTexture(canvas);
}

function plainTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1, 1);
  return pixelTexture(canvas);
}

function pixelTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

interface Part {
  size: [number, number, number];
  at: [number, number, number];
  material: "spotted" | "muzzle" | "horn" | "dark" | "pink";
  rotate?: [number, number, number];
  taper?: number;
}

const parts: Part[] = [
  { size: [1.8, 0.95, 0.9], at: [0, 1.08, 0], material: "spotted", taper: 0.86 },
  { size: [0.5, 0.5, 0.48], at: [1.05, 1.4, 0], material: "spotted", taper: 0.9 },
  { size: [0.3, 0.32, 0.44], at: [1.38, 1.27, 0], material: "muzzle" },
  { size: [0.05, 0.06, 0.06], at: [1.53, 1.3, 0.1], material: "dark" },
  { size: [0.05, 0.06, 0.06], at: [1.53, 1.3, -0.1], material: "dark" },
  { size: [0.07, 0.24, 0.07], at: [1.0, 1.74, 0.17], material: "horn", rotate: [0.5, 0, 0] },
  { size: [0.07, 0.24, 0.07], at: [1.0, 1.74, -0.17], material: "horn", rotate: [-0.5, 0, 0] },
  { size: [0.08, 0.12, 0.26], at: [0.96, 1.56, 0.34], material: "spotted", rotate: [0.4, 0, 0] },
  { size: [0.08, 0.12, 0.26], at: [0.96, 1.56, -0.34], material: "spotted", rotate: [-0.4, 0, 0] },
  { size: [0.22, 0.72, 0.22], at: [0.62, 0.42, 0.28], material: "spotted" },
  { size: [0.22, 0.72, 0.22], at: [0.62, 0.42, -0.28], material: "spotted" },
  { size: [0.22, 0.72, 0.22], at: [-0.62, 0.42, 0.28], material: "spotted" },
  { size: [0.22, 0.72, 0.22], at: [-0.62, 0.42, -0.28], material: "spotted" },
  { size: [0.24, 0.12, 0.24], at: [0.62, 0.06, 0.28], material: "dark" },
  { size: [0.24, 0.12, 0.24], at: [0.62, 0.06, -0.28], material: "dark" },
  { size: [0.24, 0.12, 0.24], at: [-0.62, 0.06, 0.28], material: "dark" },
  { size: [0.24, 0.12, 0.24], at: [-0.62, 0.06, -0.28], material: "dark" },
  { size: [0.34, 0.16, 0.3], at: [-0.42, 0.56, 0], material: "pink" },
  { size: [0.06, 0.62, 0.06], at: [-0.95, 0.98, 0], material: "spotted", rotate: [0, 0, -0.18] },
  { size: [0.1, 0.14, 0.1], at: [-1.0, 0.66, 0], material: "dark" },
];

function taperedBox([w, h, d]: [number, number, number], taper = 1) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  if (taper === 1) return geometry;
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) < 0) {
      position.setY(i, position.getY(i) * taper);
      position.setZ(i, position.getZ(i) * taper);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export interface CowOptions {
  resolution: number;
  speed: number;
}

export function mountCow(canvas: HTMLCanvasElement, { resolution, speed }: CowOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.9, 6);
  camera.lookAt(0, 1.25, 0);

  const snap = new THREE.Vector2(resolution / 2, resolution / 2);
  const spotted = spotTexture();
  const plain = plainTexture();
  const makeMaterial = (map: THREE.Texture, tint: string, side: THREE.Side = THREE.FrontSide) =>
    new THREE.ShaderMaterial({
      side,
      vertexShader,
      fragmentShader,
      uniforms: {
        uMap: { value: map },
        uTint: { value: new THREE.Color(tint) },
        uSnap: { value: snap },
        uLightDir: { value: new THREE.Vector3(0.5, 0.8, 0.7) },
        uLevels: { value: 15 },
      },
    });

  const materials = {
    spotted: makeMaterial(spotted, "#ffffff"),
    muzzle: makeMaterial(plain, "#e2a98f"),
    horn: makeMaterial(plain, "#efe3c2"),
    dark: makeMaterial(plain, SPOT),
    pink: makeMaterial(plain, "#e59aa0"),
    speaker: makeMaterial(plain, "#d8ccb2", THREE.DoubleSide),
    metal: makeMaterial(plain, "#9a968c"),
    throat: makeMaterial(plain, "#2a2722"),
    bell: makeMaterial(plain, "#e0a91f"),
    eye: makeMaterial(plain, "#f6f1e6"),
  };

  const cow = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const geometry = taperedBox(part.size, part.taper);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, materials[part.material]);
    mesh.position.set(...part.at);
    if (part.rotate) mesh.rotation.set(...part.rotate);
    cow.add(mesh);
  }
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    at: [number, number, number],
    rotate: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = cow,
  ) => {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.rotation.set(...rotate);
    parent.add(mesh);
    return mesh;
  };

  const forward: [number, number, number] = [0, 0, -Math.PI / 2];
  add(new THREE.CylinderGeometry(0.56, 0.1, 1.15, 8, 1, true), materials.speaker, [1.2, 2.2, 0], forward);
  add(new THREE.CircleGeometry(0.52, 8), materials.throat, [1.66, 2.2, 0], [0, Math.PI / 2, 0]);
  add(new THREE.ConeGeometry(0.11, 0.26, 6), materials.speaker, [1.68, 2.2, 0], forward);
  add(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 8), materials.metal, [0.42, 2.2, 0], forward);
  add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 8), materials.throat, [0.18, 2.2, 0], forward);
  add(new THREE.BoxGeometry(0.06, 0.6, 0.06), materials.throat, [0.62, 1.88, 0.12]);
  add(new THREE.BoxGeometry(0.06, 0.6, 0.06), materials.throat, [0.62, 1.88, -0.12]);
  add(new THREE.BoxGeometry(0.1, 0.07, 0.96), materials.throat, [0.62, 1.58, 0]);
  add(new THREE.BoxGeometry(0.08, 0.66, 0.06), materials.throat, [0.62, 1.22, 0.47]);
  add(new THREE.BoxGeometry(0.08, 0.66, 0.06), materials.throat, [0.62, 1.22, -0.47]);

  for (const side of [1, -1]) {
    add(new THREE.BoxGeometry(0.16, 0.16, 0.16), materials.eye, [1.25, 1.53, 0.2 * side]);
    add(new THREE.BoxGeometry(0.09, 0.1, 0.09), materials.dark, [1.3, 1.52, 0.25 * side]);
  }

  const bells = [1, -1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.96, 1.5, 0.45 * side);
    cow.add(pivot);
    add(new THREE.BoxGeometry(0.02, 0.07, 0.02), materials.throat, [0, -0.035, 0], [0, 0, 0], pivot);
    add(new THREE.CylinderGeometry(0.045, 0.1, 0.16, 6), materials.bell, [0, -0.15, 0], [0, 0, 0], pivot);
    add(new THREE.BoxGeometry(0.04, 0.05, 0.04), materials.throat, [0, -0.25, 0], [0, 0, 0], pivot);
    return pivot;
  });

  cow.position.x = -0.4;
  const turntable = new THREE.Group();
  turntable.add(cow);
  turntable.rotation.y = -0.6;
  scene.add(turntable);

  const shadowGeometry = new THREE.CircleGeometry(1.15, 8);
  const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 });
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.3, 0.75, 1);
  shadow.position.y = 0.005;
  scene.add(shadow);

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const width = resolution;
    const height = Math.round((resolution * clientHeight) / clientWidth);
    renderer.setSize(width, height, false);
    snap.set(width / 2, height / 2);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  const visibility = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  visibility.observe(canvas);

  let frame = 0;
  let last = 0;
  const frameMs = 1000 / 30;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden || now - last < frameMs) return;
    const delta = last ? Math.min(now - last, 100) / 1000 : 0;
    last = now;
    turntable.rotation.y += speed * delta;
    const swing = Math.sin(now / 160) * 0.35;
    bells[0].rotation.x = swing;
    bells[1].rotation.x = -swing;
    renderer.render(scene, camera);
  };

  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    frame = requestAnimationFrame(loop);
  }

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    visibility.disconnect();
    geometries.forEach((geometry) => geometry.dispose());
    shadowGeometry.dispose();
    shadowMaterial.dispose();
    Object.values(materials).forEach((material) => material.dispose());
    spotted.dispose();
    plain.dispose();
    renderer.dispose();
  };
}
