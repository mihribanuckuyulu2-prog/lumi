// npm install three lil-gui
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import GUI from 'lil-gui';

/**
 * 1. Kurulum
 */
const canvas = document.querySelector('canvas.webgl');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#050505');
scene.fog = new THREE.Fog('#050505', 16, 34);

const gui = new GUI({ title: 'Lumi - Işık Toplayıcısı' });
const sizes = { width: window.innerWidth, height: window.innerHeight };

let seed = 11;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

/**
 * 2. Renderer
 */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.9;

/**
 * 3. Kamera ve kontroller
 */
const camera = new THREE.PerspectiveCamera(30, sizes.width / sizes.height, 0.1, 100);
camera.position.set(2.0, 2.4, 7.4);
scene.add(camera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 1.85, 0);
controls.minDistance = 3;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.55;

/**
 * 4. Hafif bloom (sadece parlayan kısımlar için)
 */
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(sizes.width, sizes.height);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(sizes.width, sizes.height), 0.02, 0.5, 1.0);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

/**
 * 5. Materyaller (yumuşak "kil" görünümü)
 */
const clay = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.6,
    clearcoat: 0.08,
    clearcoatRoughness: 0.6,
    ...o
  });
const glowMat = (c = 0xfff1cf, i = 2.4) =>
  new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });

const skinMat = clay(0xf7c9a4);
const pinkMat = clay(0xf47c92);
const creamMat = clay(0xf4e1b2);
const leafMat = clay(0x6f9a2c);
const hairMat = clay(0x9bb04a);
const bootMat = clay(0x5b7a1f);
const brownMat = clay(0x8a5a33, { clearcoat: 0.1 });
const bagMat = clay(0xa07a45, { clearcoat: 0.1 });
const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x24120b, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
const browMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.8 });
const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7a2428, roughness: 0.6, side: THREE.DoubleSide });
const tongueMat = new THREE.MeshStandardMaterial({ color: 0xf08a8a, roughness: 0.6, side: THREE.DoubleSide });
const yellowMat = clay(0xf2c14e);
const flowerPinkMat = clay(0xf58aa5);

/**
 * 6. Yardımcı fonksiyonlar
 */
const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Vector3();

function ellipsoid(material, sx, sy, sz, seg = 24) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(12, (seg * 0.66) | 0)), material);
  m.scale.set(sx, sy, sz);
  return m;
}

// Objenin +Z ekseni dir yönüne baksın (Y yukarı kalır)
function faceOut(mesh, dir) {
  const m = new THREE.Matrix4().lookAt(dir.clone().normalize(), ZERO, UP);
  mesh.quaternion.setFromRotationMatrix(m);
}

function limb(a, b, rA, rB, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, len, 20), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return m;
}

function makeFlower(petalMat, size = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = ellipsoid(petalMat, 0.5, 0.3, 0.12, 16);
    p.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
    p.rotation.z = a;
    g.add(p);
  }
  const c = ellipsoid(yellowMat, 0.3, 0.3, 0.2, 16);
  c.position.z = 0.07;
  g.add(c);
  g.scale.setScalar(size);
  return g;
}

function makeGlowTulip(size = 1) {
  const g = new THREE.Group();
  const petal = glowMat(0xfff6dc, 2.2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = ellipsoid(petal, 0.09, 0.2, 0.05, 16);
    p.position.set(Math.cos(a) * 0.055, 0.17, Math.sin(a) * 0.055);
    p.rotation.y = -a;
    p.rotation.z = 0.35; // dışa doğru aç
    g.add(p);
  }
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), glowMat(0xffe08a, 3));
  bud.position.y = 0.15;
  g.add(bud);
  g.scale.setScalar(size);
  return g;
}

/**
 * 7. Kaide (çimenli tümsek)
 */
const base = new THREE.Group();
scene.add(base);
{
  const profile = [
    [0, 0.0], [0.8, 0.04], [1.6, 0.03], [2.1, 0.0], [2.35, -0.12], [2.42, -0.3], [2.3, -0.5], [0, -0.5]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(profile, 64);
  const p = geo.attributes.position;
  const cols = [];
  const green = new THREE.Color(0x4f8a2a);
  const brown = new THREE.Color(0x6a4a30);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const ang = Math.atan2(x, z);
    const k = 1 + 0.035 * Math.sin(ang * 5 + 1) + 0.02 * Math.sin(ang * 11);
    x *= k;
    z *= k;
    y += y > -0.4 ? 0.025 * Math.sin(x * 3) * Math.cos(z * 3) : 0;
    p.setXYZ(i, x, y, z);
    if (y > -0.08) c.copy(green).offsetHSL(0, 0, (rand() - 0.5) * 0.04);
    else c.copy(brown).lerp(new THREE.Color(0x4a3220), Math.min(1, -y * 1.2));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const mound = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  mound.receiveShadow = true;
  mound.castShadow = true;
  base.add(mound);

  // Çim bıçakları
  const COUNT = 1100;
  const blades = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.025, 0.2, 4),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    COUNT
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < COUNT; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 2.2;
    dummy.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r);
    dummy.rotation.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
    dummy.scale.set(1, 0.6 + rand() * 1.1, 1);
    dummy.updateMatrix();
    blades.setMatrixAt(i, dummy.matrix);
    blades.setColorAt(i, new THREE.Color().setHSL(0.24 + rand() * 0.05, 0.4 + rand() * 0.2, 0.3 + rand() * 0.15));
  }
  base.add(blades);

  // Taşlar
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1.7 + rand() * 0.5;
    const s = 0.08 + rand() * 0.1;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x8d8780, roughness: 1 })
    );
    rock.scale.set(s * 1.3, s * 0.8, s);
    rock.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
    rock.rotation.y = rand() * 6;
    rock.castShadow = rock.receiveShadow = true;
    base.add(rock);
  }

  // Parlayan çiçekler
  const flowerSpots = [
    [1.6, -0.6, 0.9], [-1.7, -0.9, 1.0], [1.2, 1.3, 0.7], [-1.4, 1.2, 0.6], [0.4, -1.8, 0.8]
  ];
  flowerSpots.forEach(([x, z, h]) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x + 0.03, h * 0.5, z),
      new THREE.Vector3(x + 0.08, h, z)
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.02, 6), leafMat);
    stem.castShadow = true;
    base.add(stem);
    const tulip = makeGlowTulip(1.1);
    tulip.position.set(x + 0.08, h - 0.08, z);
    base.add(tulip);
    for (const s of [-1, 1]) {
      const leaf = ellipsoid(leafMat, 0.16, 0.025, 0.05, 12);
      leaf.position.set(x + s * 0.12, h * 0.25, z);
      leaf.rotation.z = s * 0.5;
      base.add(leaf);
    }
  });
  // Pembe papatyalar
  [[-0.8, 1.7], [1.9, 0.5], [-1.9, -0.3]].forEach(([x, z]) => {
    const f = makeFlower(flowerPinkMat, 0.11);
    f.position.set(x, 0.28, z);
    f.rotation.x = -0.5;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), leafMat);
    st.position.set(x, 0.14, z);
    base.add(f, st);
  });
}

// Arka fon için gölge yakalayıcı zemin
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.ShadowMaterial({ opacity: 0.18 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = -0.55;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

/**
 * 8. LUMI
 */
const hero = new THREE.Group();
scene.add(hero);

// --- Botlar + bacaklar
for (const s of [-1, 1]) {
  const foot = ellipsoid(bootMat, 0.2, 0.17, 0.3);
  foot.position.set(s * 0.2, 0.15, 0.07);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.22, 20), bootMat);
  shaft.position.set(s * 0.2, 0.3, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 8, 24), creamMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(s * 0.2, 0.41, 0);
  hero.add(foot, shaft, rim);
  hero.add(limb(new THREE.Vector3(s * 0.2, 0.38, 0), new THREE.Vector3(s * 0.2, 0.65, 0), 0.15, 0.17, creamMat));
}

// --- Elbise (çan formu + tırtıklı etek)
{
  const pts = [[0.62, 0.62], [0.5, 0.8], [0.43, 0.95], [0.42, 1.12], [0.36, 1.3], [0.25, 1.4], [0.0, 1.42]].map(
    ([r, y]) => new THREE.Vector2(r, y)
  );
  const geo = new THREE.LatheGeometry(pts, 64);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    let y = p.getY(i);
    if (y < 0.64) y -= 0.06 * Math.abs(Math.cos(5 * Math.atan2(x, z)));
    p.setY(i, y);
  }
  geo.computeVertexNormals();
  const dressMat = pinkMat.clone();
  dressMat.side = THREE.DoubleSide;
  const dress = new THREE.Mesh(geo, dressMat);
  hero.add(dress);

  // Krem alt etek
  const pts2 = [[0.6, 0.52], [0.55, 0.64], [0.45, 0.9]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo2 = new THREE.LatheGeometry(pts2, 64);
  const p2 = geo2.attributes.position;
  for (let i = 0; i < p2.count; i++) {
    const x = p2.getX(i);
    const z = p2.getZ(i);
    let y = p2.getY(i);
    if (y < 0.54) y -= 0.05 * Math.abs(Math.cos(5 * Math.atan2(x, z) + 0.3));
    p2.setY(i, y);
  }
  geo2.computeVertexNormals();
  const under = new THREE.Mesh(geo2, new THREE.MeshPhysicalMaterial({ color: 0xf4e1b2, roughness: 0.6, side: THREE.DoubleSide }));
  hero.add(under);

  // Etek ucundaki krem şerit (dalgalı)
  const trimPts = [];
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    trimPts.push(new THREE.Vector3(Math.sin(a) * 0.625, 0.62 - 0.06 * Math.abs(Math.cos(5 * a)), Math.cos(a) * 0.625));
  }
  const trim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts, true), 320, 0.03, 8, true), creamMat);
  hero.add(trim);
}
// Göğüs gövdesi
const chest = ellipsoid(pinkMat, 0.42, 0.34, 0.38);
chest.position.y = 1.15;
hero.add(chest);

// Düğmeler + eteğe çiçekler
[1.02, 0.88, 0.74].forEach((y, i) => {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), yellowMat);
  b.position.set(0, y, 0.45 + i * 0.045);
  hero.add(b);
});
[[-0.28, 0.74], [0.3, 0.7]].forEach(([x, y]) => {
  const f = makeFlower(creamMat, 0.07);
  const pos = new THREE.Vector3(x, y, 0.55);
  f.position.copy(pos);
  faceOut(f, new THREE.Vector3(x * 0.6, 0.1, 1));
  hero.add(f);
});

// --- Yaka (krem + yaprak)
const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 12, 40), creamMat);
collar.rotation.x = Math.PI / 2;
collar.position.y = 1.3;
hero.add(collar);
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2;
  const leaf = ellipsoid(leafMat, 0.12, 0.03, 0.2, 14);
  leaf.position.set(Math.sin(a) * 0.55, 1.27, Math.cos(a) * 0.55);
  faceOut(leaf, new THREE.Vector3(Math.sin(a), -0.25, Math.cos(a)));
  hero.add(leaf);
}
const collarBtn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), yellowMat);
collarBtn.position.set(0, 1.22, 0.52);
hero.add(collarBtn);

// --- Çanta + askı
{
  const bag = new THREE.Group();
  const body = ellipsoid(bagMat, 0.26, 0.21, 0.13);
  const flap = ellipsoid(brownMat, 0.27, 0.12, 0.15);
  flap.position.set(0, 0.1, 0.01);
  const f = makeFlower(flowerPinkMat, 0.07);
  f.position.set(0, 0.0, 0.14);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), yellowMat);
  btn.position.set(0, 0.0, 0.16);
  bag.add(body, flap, f);
  bag.position.set(0.5, 0.95, -0.22);
  bag.rotation.y = 0.9;
  hero.add(bag);

  const strap = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.32, 1.38, 0.18),
      new THREE.Vector3(0.0, 1.2, 0.42),
      new THREE.Vector3(0.34, 1.0, 0.36),
      new THREE.Vector3(0.52, 1.0, 0.0),
      new THREE.Vector3(0.36, 1.05, -0.34),
      new THREE.Vector3(0.0, 1.22, -0.42),
      new THREE.Vector3(-0.3, 1.38, -0.2),
      new THREE.Vector3(-0.42, 1.42, 0.0)
    ],
    true
  );
  hero.add(new THREE.Mesh(new THREE.TubeGeometry(strap, 80, 0.025, 8, true), brownMat));
}

// --- Kollar
const SH = 1.25;
const armR = {
  shoulder: new THREE.Vector3(0.45, SH, 0),
  elbow: new THREE.Vector3(0.63, 1.02, 0.2),
  hand: new THREE.Vector3(0.72, 0.8, 0.4)
};
const armL = {
  shoulder: new THREE.Vector3(-0.45, SH, 0),
  elbow: new THREE.Vector3(-0.66, 1.05, 0.2),
  hand: new THREE.Vector3(-0.78, 0.95, 0.42)
};
for (const arm of [armR, armL]) {
  const sh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), pinkMat);
  sh.position.copy(arm.shoulder);
  hero.add(sh);
  hero.add(limb(arm.shoulder, arm.elbow, 0.15, 0.13, pinkMat));
  hero.add(limb(arm.elbow, arm.hand, 0.13, 0.14, pinkMat));
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 24), creamMat);
  cuff.position.copy(arm.hand).lerp(arm.elbow, 0.12);
  cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().subVectors(arm.elbow, arm.hand).normalize());
  hero.add(cuff);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 20), skinMat);
  hand.position.copy(arm.hand).add(new THREE.Vector3(0, -0.07, 0.02));
  const thumb = ellipsoid(skinMat, 0.045, 0.07, 0.045, 12);
  thumb.position.copy(hand.position).add(new THREE.Vector3(0.0, 0.07, 0.09));
  hero.add(hand, thumb);
}

// --- Fener (sağ el, ekranda sağ taraf)
const lantern = new THREE.Group();
lantern.position.copy(armR.hand).add(new THREE.Vector3(0, -0.04, 0.03));
hero.add(lantern);
{
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xb08a4a, metalness: 1, roughness: 0.3 }));
  chain.position.y = -0.1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 16), new THREE.MeshStandardMaterial({ color: 0xc99a3a, metalness: 1, roughness: 0.3 }));
  ring.position.y = -0.2;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), leafMat);
  cap.scale.set(1, 0.7, 1);
  cap.position.y = -0.32;
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 28), glowMat(0xfff1cf, 2.2));
  glass.position.y = -0.5;
  glass.userData.noShadow = true;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xc99a3a, metalness: 1, roughness: 0.3 }));
  tip.rotation.x = Math.PI;
  tip.position.y = -0.74;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lf = ellipsoid(leafMat, 0.045, 0.012, 0.09, 10);
    lf.position.set(Math.sin(a) * 0.11, -0.34, Math.cos(a) * 0.11);
    faceOut(lf, new THREE.Vector3(Math.sin(a), -0.5, Math.cos(a)));
    lantern.add(lf);
  }
  lantern.add(chain, ring, cap, glass, tip);
  var lanternLight = new THREE.PointLight(0xffd9a0, 3, 5, 2);
  lanternLight.position.y = -0.5;
  lantern.add(lanternLight);
}

// --- Işıklı asa (sol el, ekranda sol taraf)
const staff = new THREE.Group();
staff.position.set(armL.hand.x - 0.02, 0.0, armL.hand.z + 0.02);
staff.rotation.z = 0.08;
hero.add(staff);
{
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 2.5, 10), brownMat);
  rod.position.y = 1.25;
  staff.add(rod);
  const vp = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = t * 14;
    vp.push(new THREE.Vector3(Math.cos(a) * 0.06, 0.3 + t * 1.95, Math.sin(a) * 0.06));
  }
  staff.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vp), 240, 0.014, 6), leafMat));
  for (let i = 0; i < 7; i++) {
    const lf = ellipsoid(leafMat, 0.09, 0.015, 0.04, 10);
    const t = 0.15 + i * 0.12;
    const a = t * 14;
    lf.position.set(Math.cos(a) * 0.12, 0.3 + t * 1.95, Math.sin(a) * 0.12);
    lf.rotation.y = -a;
    lf.rotation.z = 0.4;
    staff.add(lf);
  }
  const tulip = makeGlowTulip(1.6);
  tulip.position.y = 2.38;
  staff.add(tulip);
  var staffLight = new THREE.PointLight(0xfff0c0, 2, 4, 2);
  staffLight.position.y = 2.55;
  staff.add(staffLight);
}

// --- Baş
const head = new THREE.Group();
head.position.y = 2.0;
hero.add(head);

const headMesh = ellipsoid(skinMat, 0.85, 0.8075, 0.8075, 48);
head.add(headMesh);

// Kulaklar (sivri)
for (const s of [-1, 1]) {
  const dir = new THREE.Vector3(s * 0.9, 0.42, -0.1).normalize();
  const baseP = new THREE.Vector3(s * 0.8, 0.05, -0.02);
  const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.55, 20), skinMat);
  ear.quaternion.setFromUnitVectors(UP, dir);
  ear.position.copy(baseP).addScaledVector(dir, 0.28);
  ear.scale.set(1, 1, 0.5);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 16), new THREE.MeshStandardMaterial({ color: 0xf2b3a0, roughness: 0.6 }));
  inner.quaternion.copy(ear.quaternion);
  inner.position.copy(baseP).addScaledVector(dir, 0.22).add(new THREE.Vector3(0, 0, 0.035));
  inner.scale.set(1, 1, 0.4);
  head.add(ear, inner);
}

// Gözler
const eyes = [];
const closedArcs = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group();
  g.position.set(s * 0.3, -0.02, 0.73);
  const ball = ellipsoid(eyeMat, 0.17, 0.2, 0.1, 28);
  const glow = ellipsoid(new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.3 }), 0.11, 0.07, 0.04, 14);
  glow.position.set(0, -0.08, 0.085);
  const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  hl1.position.set(-0.055, 0.07, 0.085);
  const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  hl2.position.set(0.06, -0.07, 0.085);
  g.add(ball, glow, hl1, hl2);
  g.userData.noShadow = true;
  head.add(g);
  eyes.push(g);

  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 16, Math.PI), browMat);
  arc.rotation.z = Math.PI; // ◡ şekli
  arc.position.set(s * 0.3, 0.0, 0.76);
  arc.visible = false;
  head.add(arc);
  closedArcs.push(arc);
}

// Kaşlar
const brows = [];
for (const s of [-1, 1]) {
  const b = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.013, 6, 14, Math.PI * 0.8), browMat);
  b.position.set(s * 0.3, 0.2, 0.73);
  b.rotation.z = Math.PI * 0.1;
  head.add(b);
  brows.push(b);
}

// Burun
const nose = ellipsoid(new THREE.MeshStandardMaterial({ color: 0xf0b9a2, roughness: 0.6 }), 0.05, 0.04, 0.04, 12);
nose.position.set(0, -0.2, 0.79);
head.add(nose);

// Ağız varyasyonları
const mouths = {};
{
  const smile = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24, Math.PI, Math.PI), mouthMat);
  const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16, Math.PI, Math.PI), tongueMat);
  tongue.position.set(0, -0.045, 0.002);
  smile.add(disc, tongue);
  smile.position.set(0, -0.33, 0.745);
  smile.rotation.x = -0.08;
  mouths.smile = smile;

  const o = ellipsoid(mouthMat, 0.055, 0.07, 0.03, 14);
  o.position.set(0, -0.37, 0.735);
  mouths.o = o;

  const frown = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 6, 14, Math.PI), browMat);
  frown.position.set(0, -0.4, 0.735);
  mouths.frown = frown;

  const sleep = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), browMat);
  sleep.rotation.z = Math.PI;
  sleep.position.set(0, -0.35, 0.74);
  mouths.sleep = sleep;

  Object.values(mouths).forEach((m) => {
    head.add(m);
    m.visible = false;
  });
}

// Yanaklar
for (const s of [-1, 1]) {
  const cheek = new THREE.Mesh(
    new THREE.CircleGeometry(0.12, 20),
    new THREE.MeshBasicMaterial({ color: 0xf49a9a, transparent: true, opacity: 0.45, depthWrite: false })
  );
  cheek.position.set(s * 0.46, -0.2, 0.66);
  faceOut(cheek, new THREE.Vector3(s * 0.55, 0, 0.8));
  cheek.userData.noShadow = true;
  head.add(cheek);
}

// Saç (yeşil, bob kesim)
{
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.9, 40, 28, Math.PI, Math.PI, 0, Math.PI * 0.82), hairMat);
  hairBack.material = hairMat.clone();
  hairBack.material.side = THREE.DoubleSide;
  hairBack.scale.set(1, 0.98, 1.02);
  hairBack.position.set(0, -0.03, -0.02);
  head.add(hairBack);

  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.9, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.36), hairMat);
  crown.scale.set(1, 0.98, 1.02);
  crown.position.set(0, -0.03, -0.02);
  head.add(crown);

  // Arka alt uçlar (dışa kıvrık)
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + 0.1 + (i / 12) * (Math.PI - 0.2);
    const lock = ellipsoid(hairMat, 0.2, 0.36, 0.16, 16);
    lock.position.set(Math.cos(a) * 0.83, -0.58, Math.sin(a) * 0.83);
    faceOut(lock, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    lock.rotateX(-0.45);
    head.add(lock);
  }
  // Yan tutamlar
  for (const s of [-1, 1]) {
    [[0.8, -0.22, 0.3, 0.42], [0.86, -0.42, 0.06, 0.34]].forEach(([x, y, z, len]) => {
      const lock = ellipsoid(hairMat, 0.17, len, 0.13, 16);
      lock.position.set(s * x, y, z);
      faceOut(lock, new THREE.Vector3(s * 0.9, 0, 0.35));
      lock.rotateX(-0.25);
      head.add(lock);
    });
  }
  // Kâkül
  for (let i = 0; i < 8; i++) {
    const a = THREE.MathUtils.degToRad(-60 + (i / 7) * 120);
    const rr = 0.76;
    const lock = ellipsoid(hairMat, 0.19, 0.24, 0.12, 16);
    lock.position.set(Math.sin(a) * rr, 0.42 + Math.abs(Math.sin(i * 1.7)) * 0.03, Math.cos(a) * rr);
    faceOut(lock, new THREE.Vector3(Math.sin(a), 0.15, Math.cos(a)));
    head.add(lock);
  }
  // Saç tokası çiçeği
  const hf = makeFlower(flowerPinkMat, 0.09);
  hf.position.set(0.68, 0.38, 0.42);
  faceOut(hf, new THREE.Vector3(0.7, 0.2, 0.7));
  head.add(hf);
  for (const s of [-1, 1]) {
    const lf = ellipsoid(leafMat, 0.1, 0.03, 0.05, 10);
    lf.position.set(0.68 + s * 0.12, 0.3, 0.42);
    lf.rotation.z = s * 0.6;
    faceOut(lf, new THREE.Vector3(0.7, 0.2, 0.7));
    head.add(lf);
  }
}

// Çiçek şapka (çan biçimli pembe taç yapraklar)
const petalGeo = (() => {
  const g = new THREE.SphereGeometry(1, 24, 16);
  const pos = g.attributes.position;
  const c1 = new THREE.Color(0xe34f78);
  const c2 = new THREE.Color(0xf27d9a);
  const c3 = new THREE.Color(0xfbb9a8);
  const c = new THREE.Color();
  const cols = [];
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 1) / 2;
    if (t < 0.5) c.copy(c1).lerp(c2, t * 2);
    else c.copy(c2).lerp(c3, (t - 0.5) * 2);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return g;
})();
const petalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4 });

const hat = new THREE.Group();
head.add(hat);
function addPetal(a, rimR, rimY, apexY, w, thick, push) {
  const apex = new THREE.Vector3(0, apexY, 0);
  const rim = new THREE.Vector3(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR);
  const d = new THREE.Vector3().subVectors(rim, apex);
  const len = d.length();
  d.normalize();
  const t = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
  const z = new THREE.Vector3().crossVectors(t, d).normalize();
  const radial = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
  const n = z.clone();
  if (n.dot(radial) < 0) n.negate();
  const mesh = new THREE.Mesh(petalGeo, petalMat);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, d, z));
  mesh.position.copy(apex).addScaledVector(d, len * 0.5).addScaledVector(n, push);
  mesh.scale.set(w, len * 0.53, thick);
  hat.add(mesh);
}
const PETALS = 7;
for (let i = 0; i < PETALS; i++) {
  addPetal((i / PETALS) * Math.PI * 2, 1.08, 0.3, 1.0, 0.36, 0.17, 0.08);
}
for (let i = 0; i < PETALS; i++) {
  addPetal(((i + 0.5) / PETALS) * Math.PI * 2, 1.0, 0.36, 1.02, 0.31, 0.15, 0.2);
}
// Yeşil çanak yapraklar
for (let i = 0; i < PETALS; i++) {
  const a = ((i + 0.25) / PETALS) * Math.PI * 2;
  const leaf = ellipsoid(leafMat, 0.17, 0.05, 0.32, 16);
  leaf.position.set(Math.cos(a) * 1.12, 0.22, Math.sin(a) * 1.12);
  faceOut(leaf, new THREE.Vector3(Math.cos(a), -0.1, Math.sin(a)));
  leaf.rotateX(0.35);
  hat.add(leaf);
}
// Şapkanın tepesindeki ufak çiçek
{
  const tf = makeFlower(flowerPinkMat, 0.085);
  tf.position.set(0.0, 0.72, 0.62);
  faceOut(tf, new THREE.Vector3(0, 0.6, 1));
  hat.add(tf);
}

// Kavisli sap + parlayan ampul
const stemG = new THREE.Group();
stemG.position.set(0, 0.97, 0);
head.add(stemG);
let bulbLight;
{
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.4, 0),
    new THREE.Vector3(0.12, 0.75, 0),
    new THREE.Vector3(0.45, 0.83, 0),
    new THREE.Vector3(0.74, 0.62, 0)
  ]);
  stemG.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.032, 8), leafMat));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.07, 14), new THREE.MeshStandardMaterial({ color: 0xc08a52, roughness: 0.5 }));
  cap.position.set(0.74, 0.62, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 24), glowMat(0xfff1cf, 2.6));
  bulb.position.set(0.74, 0.46, 0);
  bulb.userData.noShadow = true;
  bulbLight = new THREE.PointLight(0xffe4b0, 1.2, 3, 2);
  bulbLight.position.copy(bulb.position);
  stemG.add(cap, bulb, bulbLight);
}

// Gölge ayarları
hero.traverse((o) => {
  if (o.isMesh && !o.userData.noShadow && !(o.parent && o.parent.userData.noShadow) && !o.material.isMeshBasicMaterial) {
    o.castShadow = true;
    o.receiveShadow = true;
  }
});

/**
 * 9. İfade sistemi (ifade çalışmaları)
 */
const exprDefs = {
  Mutlu: { L: 1, R: 1, mouth: 'smile', browY: 0, browRot: 0, tilt: 0 },
  'Göz kırpma': { L: 1, R: 0, mouth: 'smile', browY: 0, browRot: 0, tilt: 0.05 },
  Şaşkın: { L: 1.12, R: 1.12, mouth: 'o', browY: 0.035, browRot: 0, tilt: 0 },
  Üzgün: { L: 0.95, R: 0.95, mouth: 'frown', browY: 0, browRot: 0.35, tilt: -0.04 },
  Uykulu: { L: 0, R: 0, mouth: 'sleep', browY: -0.01, browRot: -0.1, tilt: 0.12 }
};
const expr = { current: 'Mutlu', L: 1, R: 1, tilt: 0 };
let target = exprDefs['Mutlu'];
function applyExpression(name) {
  target = exprDefs[name];
  Object.entries(mouths).forEach(([k, m]) => (m.visible = k === target.mouth));
  brows.forEach((b, i) => {
    const s = i === 0 ? -1 : 1;
    b.position.y = 0.2 + target.browY;
    b.rotation.z = Math.PI * 0.1 + (s === -1 ? 1 : -1) * target.browRot;
  });
}
applyExpression('Mutlu');

/**
 * 10. Kelebekler + ateş böcekleri
 */
const butterflies = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  const wingGeo = new THREE.CircleGeometry(0.1, 16);
  const wm = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1, 0.95, 0.8).multiplyScalar(1.6),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9
  });
  const pL = new THREE.Group();
  const pR = new THREE.Group();
  const wl = new THREE.Mesh(wingGeo, wm);
  wl.scale.set(1, 1.25, 1);
  wl.position.x = -0.1;
  const wr = wl.clone();
  wr.position.x = 0.1;
  pL.add(wl);
  pR.add(wr);
  g.add(pL, pR);
  g.userData = { pL, pR, phase: rand() * 6, rad: 1.4 + rand() * 1.4, h: 1.2 + rand() * 2, sp: 0.3 + rand() * 0.3 };
  scene.add(g);
  butterflies.push(g);
}

const FLIES = 100;
const flyPos = new Float32Array(FLIES * 3);
const flyPhase = new Float32Array(FLIES);
for (let i = 0; i < FLIES; i++) {
  const a = rand() * Math.PI * 2;
  const r = 0.6 + rand() * 2.8;
  flyPos[i * 3] = Math.cos(a) * r;
  flyPos[i * 3 + 1] = 0.2 + rand() * 3.6;
  flyPos[i * 3 + 2] = Math.sin(a) * r;
  flyPhase[i] = rand() * 10;
}
const flyBase = flyPos.slice();
const flyGeo = new THREE.BufferGeometry();
flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
scene.add(
  new THREE.Points(
    flyGeo,
    new THREE.PointsMaterial({
      color: 0xfff0b8,
      size: 0.05,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  )
);

/**
 * 11. Işıklar (3 noktalı + pastel)
 */
const keyLight = new THREE.DirectionalLight(0xfff0e0, 1.1);
keyLight.position.set(3, 5, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -3;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.02;
scene.add(keyLight);

const fillLight = new THREE.HemisphereLight(0xfff3f0, 0x3a2a2a, 0.35);
scene.add(fillLight);

const rimLight = new THREE.SpotLight(0xffd9e6, 40, 16, Math.PI * 0.25, 0.5, 2);
rimLight.position.set(-3, 4.5, -3.5);
rimLight.target.position.set(0, 1.8, 0);
rimLight.castShadow = true;
rimLight.shadow.mapSize.set(1024, 1024);
scene.add(rimLight, rimLight.target);

const keyLightHelper = new THREE.DirectionalLightHelper(keyLight, 0.5);
const rimLightHelper = new THREE.SpotLightHelper(rimLight);
const lanternLightHelper = new THREE.PointLightHelper(lanternLight, 0.1);
scene.add(keyLightHelper, rimLightHelper, lanternLightHelper);
keyLightHelper.visible = rimLightHelper.visible = lanternLightHelper.visible = false;

/**
 * 12. GUI
 */
gui.add(expr, 'current', Object.keys(exprDefs)).name('İfade').onChange(applyExpression);
gui.add(staff, 'visible').name('Işıklı asa');
gui.add(controls, 'autoRotate').name('Otomatik dönüş');

const lightsFolder = gui.addFolder('Işıklar');
lightsFolder.add(keyLight, 'intensity').min(0).max(6).step(0.1).name('Ana Işık (Key)');
lightsFolder.add(fillLight, 'intensity').min(0).max(3).step(0.05).name('Dolgu (Fill)');
lightsFolder.add(rimLight, 'intensity').min(0).max(300).step(1).name('Kenar (Rim)');
const lanternBase = { v: 3 };
lightsFolder.add(lanternBase, 'v').min(0).max(20).step(0.1).name('Fener ışığı');

const helpersFolder = gui.addFolder('Işık yardımcıları');
helpersFolder.add(keyLightHelper, 'visible').name('Ana Işık Helper');
helpersFolder.add(rimLightHelper, 'visible').name('Kenar Işık Helper');
helpersFolder.add(lanternLightHelper, 'visible').name('Fener Helper');

const fx = gui.addFolder('Parlama');
fx.add(bloomPass, 'strength').min(0).max(2).step(0.05).name('Bloom gücü');
fx.add(bloomPass, 'threshold').min(0).max(1.5).step(0.01).name('Bloom eşik');
fx.add(renderer, 'toneMappingExposure').min(0.5).max(2).step(0.05).name('Pozlama');

/**
 * 13. Resize
 */
window.addEventListener('resize', () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(sizes.width, sizes.height);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

/**
 * 14. Animasyon döngüsü
 */
const clock = new THREE.Clock();
let last = 0;
let blinkT = 3;

const tick = () => {
  const t = clock.getElapsedTime();
  const dt = Math.min(t - last, 0.05);
  last = t;

  // Nefes alma + baş hareketi
  hero.position.y = Math.sin(t * 1.6) * 0.015;
  head.rotation.y = Math.sin(t * 0.6) * 0.1;
  expr.tilt += (target.tilt - expr.tilt) * dt * 6;
  head.rotation.z = expr.tilt + Math.sin(t * 0.9) * 0.015;

  // Sap ve fener sallanması
  stemG.rotation.z = Math.sin(t * 1.5) * 0.06;
  lantern.rotation.z = Math.sin(t * 2.0) * 0.08;
  lantern.rotation.x = Math.cos(t * 1.7) * 0.05;
  lanternLight.intensity = lanternBase.v * (0.92 + Math.sin(t * 3) * 0.08);
  bulbLight.intensity = 1.2 * (0.9 + Math.sin(t * 2.2) * 0.1);

  // Göz kırpma + ifade geçişi
  blinkT -= dt;
  let blink = 1;
  if (blinkT < 0) {
    const k = -blinkT / 0.14;
    blink = k < 1 ? 1 - Math.sin(k * Math.PI) : 1;
    if (k >= 1) blinkT = 2.5 + rand() * 3;
  }
  expr.L += (target.L - expr.L) * dt * 14;
  expr.R += (target.R - expr.R) * dt * 14;
  [expr.L, expr.R].forEach((v, i) => {
    const eff = Math.max(v * (target.L === 0 && target.R === 0 ? 1 : blink), 0.001);
    eyes[i].scale.y = eff;
    const closed = eff < 0.15;
    eyes[i].visible = !closed;
    closedArcs[i].visible = closed;
  });

  // Kelebekler
  butterflies.forEach((b) => {
    const u = b.userData;
    const a = t * u.sp + u.phase;
    b.position.set(Math.cos(a) * u.rad, u.h + Math.sin(a * 2) * 0.25, Math.sin(a) * u.rad);
    b.rotation.set(Math.PI * 0.35, -a, 0);
    const flap = Math.sin(t * 16 + u.phase) * 0.9;
    u.pL.rotation.y = -flap;
    u.pR.rotation.y = flap;
  });

  // Ateş böcekleri
  const fp = flyGeo.attributes.position;
  for (let i = 0; i < FLIES; i++) {
    const ph = flyPhase[i];
    fp.setXYZ(
      i,
      flyBase[i * 3] + Math.sin(t * 0.5 + ph) * 0.25,
      flyBase[i * 3 + 1] + Math.sin(t * 0.7 + ph * 2) * 0.2,
      flyBase[i * 3 + 2] + Math.cos(t * 0.45 + ph) * 0.25
    );
  }
  fp.needsUpdate = true;

  if (rimLightHelper.visible) rimLightHelper.update();

  controls.update();
  composer.render();
  window.requestAnimationFrame(tick);
};
tick();