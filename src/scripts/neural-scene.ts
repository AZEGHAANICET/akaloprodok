import * as THREE from 'three';

const ORANGE = new THREE.Color(0xff6a2b);
const TEAL = new THREE.Color(0x5ee6d0);

/**
 * 3D feed-forward network: layers of neurons arranged as grids in depth,
 * with activation pulses travelling along the weights (forward pass).
 */
export function mountNeuralScene(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const net = new THREE.Group();
  scene.add(net);

  // ---------- topology ----------
  const layers = [
    { n: [4, 4], label: 'obs' },
    { n: [5, 5], label: 'enc' },
    { n: [6, 6], label: 'attn' },
    { n: [5, 5], label: 'mlp' },
    { n: [3, 3], label: 'act' },
  ];
  const spacingZ = 2.1;
  const nodes: { p: THREE.Vector3; layer: number }[] = [];
  const layerIdx: number[][] = [];
  layers.forEach((L, li) => {
    const [rows, cols] = L.n;
    const ids: number[] = [];
    const s = 0.62;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = new THREE.Vector3((c - (cols - 1) / 2) * s, (r - (rows - 1) / 2) * s, ((layers.length - 1) / 2 - li) * spacingZ);
        ids.push(nodes.length);
        nodes.push({ p, layer: li });
      }
    }
    layerIdx.push(ids);
  });

  // ---------- neurons ----------
  const nodeGeo = new THREE.BufferGeometry();
  const nPos = new Float32Array(nodes.length * 3);
  const nCol = new Float32Array(nodes.length * 3);
  nodes.forEach((n, i) => nPos.set([n.p.x, n.p.y, n.p.z], i * 3));
  nodeGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
  nodeGeo.setAttribute('color', new THREE.BufferAttribute(nCol, 3));
  const sprite = makeDot();
  const nodePts = new THREE.Points(
    nodeGeo,
    new THREE.PointsMaterial({ size: 0.32, map: sprite, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  net.add(nodePts);
  const activation = new Float32Array(nodes.length);

  // ---------- weights (sparse connections) ----------
  const edges: [number, number][] = [];
  for (let li = 0; li < layers.length - 1; li++) {
    for (const a of layerIdx[li]) {
      for (const b of layerIdx[li + 1]) {
        if (Math.random() < 0.28) edges.push([a, b]);
      }
    }
  }
  const ePos = new Float32Array(edges.length * 6);
  edges.forEach(([a, b], i) => {
    const pa = nodes[a].p, pb = nodes[b].p;
    ePos.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6);
  });
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  const edgeMat = new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false });
  net.add(new THREE.LineSegments(edgeGeo, edgeMat));

  // layer frames
  layers.forEach((L, li) => {
    const [rows, cols] = L.n;
    const w = cols * 0.62 + 0.2, h = rows * 0.62 + 0.2;
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)),
      new THREE.LineBasicMaterial({ color: li === layers.length - 1 ? ORANGE : TEAL, transparent: true, opacity: 0.25 }),
    );
    frame.position.z = ((layers.length - 1) / 2 - li) * spacingZ;
    net.add(frame);
  });

  // ---------- pulses ----------
  const MAXP = 260;
  const pulses: { e: number; t: number; speed: number }[] = [];
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(MAXP * 3);
  const pCol = new Float32Array(MAXP * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pulsePts = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ size: 0.16, map: sprite, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  net.add(pulsePts);

  const outgoing: number[][] = nodes.map(() => []);
  edges.forEach(([a], i) => outgoing[a].push(i));

  const fire = (node: number) => {
    activation[node] = 1;
    for (const e of outgoing[node]) {
      if (pulses.length < MAXP && Math.random() < 0.55) pulses.push({ e, t: 0, speed: 0.9 + Math.random() * 0.8 });
    }
  };

  // ---------- interaction ----------
  const pointer = new THREE.Vector2();
  root.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  root.addEventListener('pointerleave', () => pointer.set(0, 0));
  root.addEventListener('click', () => layerIdx[0].forEach(fire));

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(root);

  let last = performance.now();
  let elapsed = 0;
  let spawn = 0;
  const step = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible) return;
    elapsed += dt;
    const t = elapsed;

    const zoom = Math.max(1, 1.45 / camera.aspect); // pull back on narrow screens
    camera.position.set((Math.sin(t * 0.12) * 1.5 + pointer.x * 2.5 + 9.5) * zoom, (3.2 + pointer.y * 2) * zoom, 8.5 * zoom);
    camera.lookAt(0, 0, 0);
    net.rotation.y = -0.55 + Math.sin(t * 0.2) * 0.15;

    spawn += dt;
    if (spawn > 0.12) {
      spawn = 0;
      const ids = layerIdx[0];
      fire(ids[Math.floor(Math.random() * ids.length)]);
    }

    // advance pulses
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.t += dt * p.speed;
      if (p.t >= 1) {
        const target = edges[p.e][1];
        pulses.splice(i, 1);
        if (nodes[target].layer < layers.length - 1) {
          if (activation[target] < 0.4) fire(target);
          else activation[target] = 1;
        } else activation[target] = 1;
      }
    }
    for (let i = 0; i < MAXP; i++) {
      const p = pulses[i];
      if (!p) { pPos.set([0, -999, 0], i * 3); continue; }
      const [a, b] = edges[p.e];
      const pa = nodes[a].p, pb = nodes[b].p;
      pPos.set([pa.x + (pb.x - pa.x) * p.t, pa.y + (pb.y - pa.y) * p.t, pa.z + (pb.z - pa.z) * p.t], i * 3);
      const c = nodes[b].layer === layers.length - 1 ? ORANGE : TEAL;
      pCol.set([c.r, c.g, c.b], i * 3);
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;

    // neuron glow decay
    for (let i = 0; i < nodes.length; i++) {
      activation[i] *= Math.exp(-dt * 2.2);
      const a = activation[i];
      const out = nodes[i].layer === layers.length - 1;
      const c = out ? ORANGE : TEAL;
      const base = 0.18;
      nCol.set([c.r * (base + a), c.g * (base + a), c.b * (base + a)], i * 3);
    }
    nodeGeo.attributes.color.needsUpdate = true;

    renderer.render(scene, camera);
  };

  // ---------- theme ----------
  const applyTheme = () => {
    const light = document.documentElement.dataset.theme === 'light';
    const mode = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    for (const m of [edgeMat, nodePts.material as THREE.PointsMaterial, pulsePts.material as THREE.PointsMaterial]) {
      m.blending = mode;
      m.needsUpdate = true;
    }
    edgeMat.color.set(light ? 0x0b8a7c : TEAL);
    edgeMat.opacity = light ? 0.16 : 0.09;
    if (reduced) step();
  };
  document.addEventListener('themechange', applyTheme);
  applyTheme();

  if (reduced) {
    nodes.forEach((_, i) => (activation[i] = Math.random() * 0.8));
    step();
  } else {
    renderer.setAnimationLoop(step);
  }
}

function makeDot(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
