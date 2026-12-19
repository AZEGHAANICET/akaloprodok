import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const ORANGE = 0xff6a2b;
const TEAL = 0x5ee6d0;

// Arm geometry (scene units)
const H0 = 1.1; // shoulder height
const L1 = 2.2; // upper arm
const L2 = 1.9; // forearm
const L3 = 0.55; // wrist -> tool center point

type Telemetry = Record<string, HTMLElement | null>;

export function mountRobotScene(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tel: Telemetry = {};
  root.querySelectorAll<HTMLElement>('[data-tel]').forEach((el) => (tel[el.dataset.tel!] = el));

  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07090c, 0.028);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const camTarget = new THREE.Vector3(0, 1.7, 0);

  scene.add(new THREE.HemisphereLight(0x9fd8ff, 0x0a0a0a, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 8, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(TEAL, 1.2);
  rim.position.set(-6, 3, -4);
  scene.add(rim);
  const toolLight = new THREE.PointLight(ORANGE, 6, 4, 2);
  scene.add(toolLight);

  // ---------- floor ----------
  const grid = new THREE.GridHelper(24, 48, 0x1f5f57, 0x12262a);
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.55;
  scene.add(grid);

  const reach = new THREE.Mesh(
    new THREE.RingGeometry(L1 + L2 - 0.02, L1 + L2 + 0.02, 128),
    new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  );
  reach.rotation.x = -Math.PI / 2;
  reach.position.y = 0.005;
  scene.add(reach);

  const tickGeo = new THREE.BufferGeometry();
  const ticks: number[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = L1 + L2 + 0.08;
    const r1 = r0 + (i % 6 === 0 ? 0.35 : 0.14);
    ticks.push(Math.cos(a) * r0, 0.01, Math.sin(a) * r0, Math.cos(a) * r1, 0.01, Math.sin(a) * r1);
  }
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
  const tickMat = new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0.4 });
  scene.add(new THREE.LineSegments(tickGeo, tickMat));

  // ---------- robot arm ----------
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a222c, metalness: 0.85, roughness: 0.35 });
  const shell = new THREE.MeshStandardMaterial({ color: 0xd9dee5, metalness: 0.3, roughness: 0.45 });
  const accent = new THREE.MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.4 });
  const edgeMat = new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0.55 });

  const withEdges = (mesh: THREE.Mesh, angle = 30) => {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), edgeMat));
    return mesh;
  };

  const armRoot = new THREE.Group();
  scene.add(armRoot);

  // base
  const base = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.35, 48), metal));
  base.position.y = 0.175;
  armRoot.add(base);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.025, 8, 64), accent);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.36;
  armRoot.add(baseRing);

  // yaw (J1)
  const yaw = new THREE.Group();
  yaw.position.y = 0.36;
  armRoot.add(yaw);
  const turret = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, H0 - 0.36, 32), shell));
  turret.position.y = (H0 - 0.36) / 2;
  yaw.add(turret);

  const jointMesh = (r: number, w: number) => {
    const g = new THREE.Group();
    const body = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), metal));
    body.rotation.z = Math.PI / 2;
    g.add(body);
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 0.03, 8, 40), accent);
      cap.rotation.y = Math.PI / 2;
      cap.position.x = (s * w) / 2 + s * 0.005;
      g.add(cap);
    }
    return g;
  };

  const link = (len: number, r0: number, r1: number) => {
    const m = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 6, 1), shell), 20);
    m.position.y = len / 2;
    return m;
  };

  // shoulder (J2)
  const shoulder = new THREE.Group();
  shoulder.position.y = H0 - 0.36;
  yaw.add(shoulder);
  shoulder.add(jointMesh(0.36, 0.72));
  shoulder.add(link(L1, 0.27, 0.2));

  // elbow (J3)
  const elbow = new THREE.Group();
  elbow.position.y = L1;
  shoulder.add(elbow);
  elbow.add(jointMesh(0.28, 0.58));
  elbow.add(link(L2, 0.2, 0.14));

  // wrist (J4)
  const wrist = new THREE.Group();
  wrist.position.y = L2;
  elbow.add(wrist);
  wrist.add(jointMesh(0.18, 0.4));
  const flange = withEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 24), metal));
  flange.position.y = 0.17;
  wrist.add(flange);

  // gripper
  const fingers: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const f = withEdges(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.12), accent));
    f.position.set(s * 0.1, 0.4, 0);
    wrist.add(f);
    fingers.push(f);
  }
  const tcp = new THREE.Object3D();
  tcp.position.y = L3;
  wrist.add(tcp);

  // ---------- target ----------
  const target = new THREE.Group();
  const targetCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: ORANGE, wireframe: true }));
  const targetHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.31, 48),
    new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  target.add(targetCore, targetHalo);
  scene.add(target);

  const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const beam = new THREE.Line(beamGeo, new THREE.LineDashedMaterial({ color: ORANGE, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.8 }));
  scene.add(beam);

  // vertical drop line target -> floor
  const dropGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const drop = new THREE.Line(dropGeo, new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.25 }));
  scene.add(drop);

  // ---------- LiDAR point cloud ----------
  const N = 9000;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const ang = new Float32Array(N);
  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  // a "room": walls of a cylinder + a few box obstacles + floor scatter
  for (let i = 0; i < N; i++) {
    let x: number, y: number, z: number;
    const k = Math.random();
    if (k < 0.55) {
      const a = rand(0, Math.PI * 2);
      const r = 15 + Math.sin(a * 5) * 0.8 + rand(-0.05, 0.05);
      x = Math.cos(a) * r; z = Math.sin(a) * r; y = rand(0, 6);
    } else if (k < 0.85) {
      const boxes = [[-6, 4, 1.2, 1.6], [6.5, -3, 1, 2.4], [2, 7, 1.6, 1], [-5, -6, 1.1, 1.3]];
      const [bx, bz, bs, bh] = boxes[Math.floor(Math.random() * boxes.length)];
      const face = Math.floor(rand(0, 5));
      const u = rand(-bs, bs), v = rand(0, bh);
      if (face === 0) { x = bx + bs; z = bz + u; y = v; }
      else if (face === 1) { x = bx - bs; z = bz + u; y = v; }
      else if (face === 2) { x = bx + u; z = bz + bs; y = v; }
      else if (face === 3) { x = bx + u; z = bz - bs; y = v; }
      else { x = bx + u; z = bz + rand(-bs, bs); y = bh; }
    } else {
      const a = rand(0, Math.PI * 2);
      const r = rand(L1 + L2 + 0.8, 14);
      x = Math.cos(a) * r; z = Math.sin(a) * r; y = 0.02;
    }
    pos.set([x, y, z], i * 3);
    ang[i] = Math.atan2(z, x);
  }
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  cloudGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cloud = new THREE.Points(
    cloudGeo,
    new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  scene.add(cloud);

  // sweep beam on floor
  const sweep = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64, 0, 0.35),
    new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }),
  );
  sweep.rotation.x = -Math.PI / 2;
  sweep.position.y = 0.02;
  scene.add(sweep);

  // ---------- post-processing ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.75, 0.5, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- input ----------
  const pointer = new THREE.Vector2();
  let pointerActive = false;
  let lastMove = 0;
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const desired = new THREE.Vector3(2.4, 2.2, 1.2);
  const smoothTarget = desired.clone();

  root.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointerActive = true;
    lastMove = performance.now();
  });
  root.addEventListener('pointerleave', () => (pointerActive = false));

  // ---------- resize ----------
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 50 : w / h < 1.3 ? 44 : 38;
    // on wide screens push the robot to the right so the headline stays readable
    if (w / h > 1.2) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---------- IK ----------
  const q = { j1: 0, j2: 0.6, j3: -1.2, j4: 0 }; // current (smoothed)
  const solveIK = (t: THREE.Vector3) => {
    const j1 = Math.atan2(t.x, t.z);
    // aim the wrist joint so that the tool (pointing down-ish) lands on the target
    const toolPitch = -1.1; // rad below horizontal
    const r = Math.hypot(t.x, t.z) - Math.cos(toolPitch) * L3;
    const y = t.y - H0 - Math.sin(toolPitch) * L3;
    const d = THREE.MathUtils.clamp(Math.hypot(r, y), Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.001);
    const alpha = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const beta = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const phi1 = Math.atan2(y, r) + alpha; // elbow-up
    const q2 = -(Math.PI - beta);
    const q3 = toolPitch - phi1 - q2;
    return { j1, phi1, q2, q3 };
  };

  const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const deg = (r: number) => ((r * 180) / Math.PI).toFixed(1).padStart(6, ' ');

  // ---------- loop ----------
  let last = performance.now();
  let elapsed = 0;
  let frames = 0, fpsT = 0, fps = 60, telT = 0;
  const tmp = new THREE.Vector3();
  const tcpWorld = new THREE.Vector3();
  const prevTcp = new THREE.Vector3();
  let visible = true;

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(root);

  const step = (_time?: number, forcedDt?: number) => {
    const now = performance.now();
    const dt = forcedDt ?? Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    const t = forcedDt ? 4 : elapsed;
    if (!visible && !reduced) return;

    // camera: slow orbit + pointer parallax
    const orbit = reduced ? 0.6 : 0.6 + t * 0.04;
    const px = pointerActive ? pointer.x : 0, py = pointerActive ? pointer.y : 0;
    camera.position.set(Math.sin(orbit + px * 0.15) * 9.5, 4.2 + py * 0.6, Math.cos(orbit + px * 0.15) * 9.5);
    camera.lookAt(camTarget);

    // desired target
    const tracking = pointerActive && performance.now() - lastMove < 2500;
    if (tracking) {
      camera.getWorldDirection(tmp);
      tmp.y = 0;
      tmp.normalize();
      plane.setFromNormalAndCoplanarPoint(tmp, new THREE.Vector3(0, 0, 0));
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(plane, hit)) desired.copy(hit);
    } else {
      desired.set(
        Math.sin(t * 0.45) * 2.6 + Math.sin(t * 0.13) * 0.6,
        1.6 + Math.sin(t * 0.9) * 0.9,
        Math.cos(t * 0.45) * 2.6,
      );
    }
    // clamp to workspace
    const hr = Math.hypot(desired.x, desired.z);
    if (hr < 1.0) { const s = 1.0 / (hr || 1); desired.x *= s; desired.z *= s; }
    desired.y = THREE.MathUtils.clamp(desired.y, 0.25, 4.2);
    const reachMax = L1 + L2 + L3 * 0.6;
    tmp.set(desired.x, desired.y - H0, desired.z);
    if (tmp.length() > reachMax) { tmp.setLength(reachMax); desired.set(tmp.x, tmp.y + H0, tmp.z); }

    smoothTarget.lerp(desired, 1 - Math.exp(-dt * 6));
    target.position.copy(smoothTarget);
    targetCore.rotation.y += dt * 1.5;
    targetCore.rotation.x += dt * 0.7;
    targetHalo.lookAt(camera.position);
    targetHalo.scale.setScalar(1 + Math.sin(t * 4) * 0.08);

    // IK + servo dynamics (first-order lag)
    const sol = solveIK(smoothTarget);
    const k = 1 - Math.exp(-dt * 7);
    q.j1 += angDiff(q.j1, sol.j1) * k;
    q.j2 += (sol.phi1 - q.j2) * k;
    q.j3 += (sol.q2 - q.j3) * k;
    q.j4 += (sol.q3 - q.j4) * k;

    yaw.rotation.y = q.j1;
    shoulder.rotation.x = Math.PI / 2 - q.j2;
    elbow.rotation.x = -q.j3;
    wrist.rotation.x = -q.j4;

    // gripper: close when TCP is near target
    tcp.getWorldPosition(tcpWorld);
    const err = tcpWorld.distanceTo(smoothTarget);
    const open = THREE.MathUtils.clamp(err * 0.6, 0.03, 0.12);
    fingers[0].position.x += (-open - fingers[0].position.x) * k;
    fingers[1].position.x += (open - fingers[1].position.x) * k;

    toolLight.position.copy(tcpWorld);
    const bp = beamGeo.attributes.position as THREE.BufferAttribute;
    bp.setXYZ(0, tcpWorld.x, tcpWorld.y, tcpWorld.z);
    bp.setXYZ(1, smoothTarget.x, smoothTarget.y, smoothTarget.z);
    bp.needsUpdate = true;
    beam.computeLineDistances();
    const dp = dropGeo.attributes.position as THREE.BufferAttribute;
    dp.setXYZ(0, smoothTarget.x, smoothTarget.y, smoothTarget.z);
    dp.setXYZ(1, smoothTarget.x, 0, smoothTarget.z);
    dp.needsUpdate = true;

    // lidar sweep
    const sweepA = reduced ? 1 : t * 1.4;
    sweep.rotation.z = sweepA;
    for (let i = 0; i < N; i++) {
      // beam sits at world angle -sweepA and moves toward decreasing angle; glow trails behind it
      let d = (ang[i] + sweepA) % (Math.PI * 2);
      if (d < 0) d += Math.PI * 2;
      const glow = Math.exp(-d * 1.4);
      if (light) {
        // dark points on a light background, teal where the beam just passed
        const b = 0.55 - glow * 0.25;
        col[i * 3] = b * (1 - glow) + 0.04 * glow;
        col[i * 3 + 1] = b * (1 - glow) + 0.54 * glow;
        col[i * 3 + 2] = b * (1 - glow) + 0.49 * glow;
      } else {
        const base = 0.12;
        col[i * 3] = base * 0.4 + glow * 0.37;
        col[i * 3 + 1] = base + glow * 0.9;
        col[i * 3 + 2] = base * 0.95 + glow * 0.82;
      }
    }
    cloudGeo.attributes.color.needsUpdate = true;

    composer.render();

    // telemetry
    frames++;
    fpsT += dt;
    if (fpsT > 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
    telT += dt;
    if (telT > 0.08) {
      const vel = prevTcp.distanceTo(tcpWorld) / telT;
      prevTcp.copy(tcpWorld);
      telT = 0;
      const set = (k: string, v: string) => { if (tel[k]) tel[k]!.textContent = v; };
      set('j1', deg(q.j1));
      set('j2', deg(q.j2));
      set('j3', deg(q.j3));
      set('j4', deg(q.j4));
      set('x', tcpWorld.x.toFixed(3));
      set('y', tcpWorld.z.toFixed(3));
      set('z', tcpWorld.y.toFixed(3));
      set('err', (err * 1000).toFixed(1));
      set('vel', vel.toFixed(2));
      set('fps', String(fps));
      set('mode', tracking ? 'TRACKING · CURSOR' : 'AUTONOMOUS · TRAJ');
      root.dataset.mode = tracking ? 'track' : 'auto';
    }
  };

  // ---------- theme ----------
  let light = false;
  const applyTheme = () => {
    light = document.documentElement.dataset.theme === 'light';
    const teal = light ? 0x0b8a7c : TEAL;
    (scene.fog as THREE.FogExp2).color.set(light ? 0xf3f5f7 : 0x07090c);
    const gm = grid.material as THREE.LineBasicMaterial;
    gm.opacity = light ? 0.35 : 0.55;
    grid.geometry.dispose();
    const g2 = new THREE.GridHelper(24, 48, light ? 0x7fb8b0 : 0x1f5f57, light ? 0xc9d6dc : 0x12262a);
    grid.geometry = g2.geometry;
    (reach.material as THREE.MeshBasicMaterial).color.set(teal);
    tickMat.color.set(teal);
    edgeMat.color.set(teal);
    edgeMat.opacity = light ? 0.4 : 0.55;
    (sweep.material as THREE.MeshBasicMaterial).color.set(teal);
    const cm = cloud.material as THREE.PointsMaterial;
    cm.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    cm.opacity = light ? 0.7 : 0.9;
    cm.needsUpdate = true;
    bloom.strength = light ? 0.18 : 0.75;
    renderer.toneMappingExposure = light ? 0.95 : 1.05;
    if (reduced) for (let i = 0; i < 2; i++) step(0, 1 / 30);
  };
  document.addEventListener('themechange', applyTheme);
  applyTheme();

  if (reduced) {
    // one settled static frame
    for (let i = 0; i < 180; i++) step(0, 1 / 30);
  } else {
    renderer.setAnimationLoop(step);
  }
}
