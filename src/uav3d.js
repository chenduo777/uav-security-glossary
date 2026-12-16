// IF800 示意 3D 模型（程式產生，非原廠 CAD）。由 tools/bundle 用 esbuild 打包成 assets/uav3d.js。
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const host = document.getElementById('uav3d');
const DEFS = JSON.parse(document.getElementById('uav3d-defs').textContent);

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
if (!host || !webglOK()) {
  document.documentElement.classList.add('no3d');
} else {
  init();
}

function init() {
  const stage = host.querySelector('.stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x07090d);
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07090d, 6, 14);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
  const TARGET = new THREE.Vector3(-0.42, -0.05, 0.45);
  const HOME = new THREE.Vector3(1.85, 1.45, 2.7);
  camera.position.copy(HOME);

  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x1a1f2b, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(3, 5, 2); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x3fd6ee, 0.6); rim.position.set(-3, 2, -3); scene.add(rim);

  const grid = new THREE.GridHelper(8, 32, 0x1c2a3a, 0x121a26); grid.position.y = -0.42; scene.add(grid);

  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.25, ...o });
  const carbon = M(0x2a2f38, { roughness: 0.4, metalness: 0.5 });
  const shellMat = M(0xd9dde3, { transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.3 });

  const parts = {}; // term id -> { group, home, explode }
  const part = (id, explode = [0, 0, 0]) => {
    const g = new THREE.Group(); g.userData.term = id;
    parts[id] = { group: g, explode: new THREE.Vector3(...explode), mats: [] };
    return g;
  };
  const add = (g, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat.clone()); m.position.set(...pos); m.rotation.set(...rot); g.add(m);
    const id = g.userData.term; if (id && parts[id]) parts[id].mats.push(m.material);
    return m;
  };

  const drone = new THREE.Group(); scene.add(drone);

  // ---- 機身外殼（半透明，看得到內部零件）----
  const body = new THREE.Group(); drone.add(body);
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.32, 8, 24), shellMat);
  shell.rotation.z = Math.PI / 2; shell.scale.set(0.7, 1, 1.25); body.add(shell);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.42), carbon); deck.position.y = -0.1; body.add(deck);

  // ---- 機臂、馬達、螺旋槳 ----
  const props = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.72, 12), carbon);
    arm.position.copy(dir.clone().multiplyScalar(0.46)); arm.position.y = -0.04;
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); drone.add(arm);
    const tip = dir.clone().multiplyScalar(0.82);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 20), M(0x3a4452, { metalness: 0.7 }));
    motor.position.set(tip.x, 0.0, tip.z); drone.add(motor);
    const hub = new THREE.Group(); hub.position.set(tip.x, 0.05, tip.z); drone.add(hub);
    for (let b = 0; b < 2; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.008, 0.055), M(0x11151c, { roughness: 0.3 }));
      blade.position.x = (b ? -1 : 1) * 0.18; blade.rotation.x = (b ? -1 : 1) * 0.15; hub.add(blade);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.37, 48), M(0x3fd6ee, { transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(tip.x, 0.055, tip.z); drone.add(disc);
    hub.userData.dir = i % 2 ? 1 : -1; props.push(hub);
  }

  // ---- 腳架 ----
  for (const s of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 10), carbon);
    skid.rotation.x = Math.PI / 2; skid.position.set(s * 0.22, -0.4, 0); drone.add(skid);
    for (const z of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 10), carbon);
      leg.position.set(s * 0.17, -0.25, z); leg.rotation.z = s * 0.35; drone.add(leg);
    }
  }

  // ---- 零件（各自可高亮、可爆炸展開）----
  const fc = part('fc', [0.1, 0.45, 0.05]); drone.add(fc);
  add(fc, new THREE.BoxGeometry(0.11, 0.06, 0.11), M(0x1b6f8a, { emissive: 0x0b2f3a }), [0, 0.0, 0]);
  add(fc, new THREE.BoxGeometry(0.07, 0.015, 0.07), M(0x0e1622), [0, 0.04, 0]);

  const fw = part('ardupilot', [-0.15, 0.7, 0.05]); drone.add(fw);
  add(fw, new THREE.BoxGeometry(0.05, 0.008, 0.05), M(0x9b8cff, { emissive: 0x2a2060 }), [0, 0.05, 0]);

  const gnss = part('gnss', [0, 0.3, -0.35]); drone.add(gnss);
  for (const x of [-0.16, 0.16]) {
    add(gnss, new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), carbon, [x, 0.2, -0.12]);
    add(gnss, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), M(0x2f4a2a, { emissive: 0x13240f }), [x, 0.29, -0.12]);
    add(gnss, new THREE.SphereGeometry(0.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9ad06b, { emissive: 0x1f3312 }), [x, 0.3, -0.12]);
  }

  const comm = part('comm-module', [0.35, 0.3, 0.3]); drone.add(comm);
  add(comm, new THREE.BoxGeometry(0.1, 0.035, 0.07), M(0xf0a04b, { emissive: 0x3a2210 }), [0.12, -0.05, 0.12]);
  for (const s of [-1, 1]) add(comm, new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), M(0xf0a04b), [s * 0.2, -0.28, 0.2], [0, 0, s * 0.3]);

  const rid = part('remote-id', [-0.35, 0.3, 0.3]); drone.add(rid);
  add(rid, new THREE.BoxGeometry(0.05, 0.015, 0.04), M(0x7aa7ff, { emissive: 0x1a2a55 }), [-0.13, -0.06, 0.12]);

  const bat = part('flight-time', [0, -0.25, 0]); drone.add(bat);
  add(bat, new THREE.BoxGeometry(0.3, 0.07, 0.18), M(0x30363f), [0, -0.15, 0]);
  add(bat, new THREE.BoxGeometry(0.06, 0.071, 0.181), M(0xb3362c), [0.12, -0.15, 0]);

  const pay = part('payload', [0, -0.3, 0.35]); drone.add(pay);
  add(pay, new THREE.BoxGeometry(0.1, 0.02, 0.06), carbon, [0, -0.2, 0.3]);
  add(pay, new THREE.BoxGeometry(0.02, 0.08, 0.02), carbon, [0, -0.25, 0.3]);
  add(pay, new THREE.SphereGeometry(0.06, 24, 16), M(0x1a1f2b, { metalness: 0.6 }), [0, -0.31, 0.3]);
  add(pay, new THREE.CylinderGeometry(0.025, 0.025, 0.03, 16), M(0x3fd6ee, { emissive: 0x0d4a57 }), [0, -0.31, 0.36], [Math.PI / 2, 0, 0]);

  // ---- 地面站 GS-ONE（擺在機體前下方）----
  const gcsRoot = new THREE.Group(); gcsRoot.position.set(-1.05, -0.2, 1.05); gcsRoot.rotation.set(-0.55, 0.75, 0); scene.add(gcsRoot);
  const gcs = part('gcs'); gcsRoot.add(gcs);
  add(gcs, new THREE.BoxGeometry(0.62, 0.38, 0.05), M(0x1a2433), [0, 0, 0]);
  for (const s of [-1, 1]) add(gcs, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 16), M(0x3a4452), [s * 0.25, -0.1, 0.05], [Math.PI / 2, 0, 0]);
  const scr = part('gcs-sw'); gcsRoot.add(scr);
  add(scr, new THREE.PlaneGeometry(0.38, 0.26), M(0x0c2a33, { emissive: 0x0d4a57, emissiveIntensity: 0.8 }), [0, 0.03, 0.027]);
  const auth = part('authn'); gcsRoot.add(auth);
  add(auth, new THREE.BoxGeometry(0.06, 0.045, 0.01), M(0xff8fa3, { emissive: 0x4a1a24 }), [0.15, 0.12, 0.033]);
  const port = part('port'); gcsRoot.add(port);
  add(port, new THREE.BoxGeometry(0.07, 0.03, 0.03), M(0x9ad06b, { emissive: 0x1f3312 }), [0, 0.2, 0]);

  // ---- 無線鏈路（虛線＋流動光點）----
  const gcsTop = new THREE.Vector3(); gcsRoot.localToWorld(gcsTop.set(0, 0.2, 0));
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, -0.05, 0.2), new THREE.Vector3(-0.3, 0.9, 1.1), gcsTop);
  const link = part('mavlink'); scene.add(link);
  const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(60));
  const line = new THREE.Line(lineGeo, new THREE.LineDashedMaterial({ color: 0x3fd6ee, dashSize: 0.05, gapSize: 0.04 }));
  line.computeLineDistances(); link.add(line); parts.mavlink.mats.push(line.material);
  const pulses = [];
  for (let i = 0; i < 6; i++) { const p = add(link, new THREE.SphereGeometry(0.018, 10, 8), M(i % 2 ? 0x9ad06b : 0x3fd6ee, { emissive: i % 2 ? 0x9ad06b : 0x3fd6ee }), [0, 0, 0]); p.userData.t = i / 6; p.userData.back = i % 2 === 1; pulses.push(p); }
  const lock = part('encryption'); scene.add(lock);
  const mid = curve.getPoint(0.5);
  add(lock, new THREE.BoxGeometry(0.07, 0.06, 0.03), M(0xffd166, { emissive: 0x4a3a10 }), [mid.x, mid.y, mid.z]);
  add(lock, new THREE.TorusGeometry(0.022, 0.007, 8, 16, Math.PI), M(0xffd166), [mid.x, mid.y + 0.03, mid.z]);

  // ---- 熱點：3D 錨點（世界座標）----
  const anchors = {
    gnss: [0.16, 0.34, -0.12], ardupilot: [0, 0.07, 0], fc: [0.06, 0.03, 0.06], 'comm-module': [0.12, -0.03, 0.12],
    'remote-id': [-0.13, -0.05, 0.12], payload: [0, -0.31, 0.36], 'flight-time': [-0.12, -0.15, 0.09]
  };
  const gcsAnchors = { gcs: [-0.26, -0.16, 0.05], 'gcs-sw': [-0.06, 0.0, 0.03], authn: [0.15, 0.12, 0.04], port: [0, 0.22, 0] };
  const worldAnchor = id => {
    if (anchors[id]) return new THREE.Vector3(...anchors[id]).add(parts[id].group.position);
    if (gcsAnchors[id]) return gcsRoot.localToWorld(new THREE.Vector3(...gcsAnchors[id]));
    const g = parts[id].group; const box = new THREE.Box3().setFromObject(g); return box.getCenter(new THREE.Vector3());
  };

  // ---- 控制 ----
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 1.2; controls.maxDistance = 7; controls.target.copy(TARGET);
  controls.autoRotate = true; controls.autoRotateSpeed = 0.8; controls.enablePan = false;
  controls.addEventListener('start', () => { controls.autoRotate = false; syncBtns(); });

  // ---- UI ----
  const hots = [...host.querySelectorAll('.hot')];
  const legend = [...host.querySelectorAll('.legend3d [data-term]')];
  const cap = host.querySelector('.cap3d');
  let active = null, explode = 1, explodeTarget = 1, xray = true;

  function setActive(id) {
    active = id;
    for (const [k, p] of Object.entries(parts)) for (const m of p.mats) {
      if (m.emissive) m.emissive.setHex(k === id ? 0x3fd6ee : (m.userData.e0 ??= m.emissive.getHex()));
      if (m.emissive) m.emissiveIntensity = k === id ? 1.2 : 1;
      m.transparent = true; m.opacity = !id || k === id ? (m.userData.o0 ??= m.opacity) : 0.25;
    }
    [...hots, ...legend].forEach(e => e.classList.toggle('on', e.dataset.term === id));
    if (id && DEFS[id]) { cap.textContent = ''; const b = document.createElement('b'); b.textContent = DEFS[id].zh; cap.append(b, '　' + DEFS[id].def); }
    else cap.innerHTML = '<span class="hint">拖曳旋轉、滾輪或雙指縮放；移到編號上看說明，點一下跳到名詞解釋。</span>';
  }
  [...hots, ...legend].forEach(e => {
    e.addEventListener('mouseenter', () => setActive(e.dataset.term));
    e.addEventListener('mouseleave', () => setActive(null));
    e.addEventListener('focus', () => setActive(e.dataset.term));
    e.addEventListener('blur', () => setActive(null));
  });
  const btn = k => host.querySelector(`[data-act="${k}"]`);
  function syncBtns() {
    btn('spin').setAttribute('aria-pressed', controls.autoRotate);
    btn('explode').setAttribute('aria-pressed', explodeTarget === 1);
    btn('xray').setAttribute('aria-pressed', xray);
  }
  btn('spin').onclick = () => { controls.autoRotate = !controls.autoRotate; syncBtns(); };
  btn('explode').onclick = () => { explodeTarget = explodeTarget ? 0 : 1; syncBtns(); };
  btn('xray').onclick = () => { xray = !xray; shell.material.opacity = xray ? 0.32 : 0.95; shell.material.depthWrite = !xray; syncBtns(); };
  btn('home').onclick = () => { camera.position.copy(HOME); controls.target.copy(TARGET); explodeTarget = 1; syncBtns(); };
  syncBtns(); setActive(null);

  // ---- 尺寸 ----
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 50 : camera.aspect < 1.4 ? 44 : 38; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  // ---- 動畫 ----
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) controls.autoRotate = false;
  const clock = new THREE.Clock();
  const v = new THREE.Vector3(), camDir = new THREE.Vector3();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduce) props.forEach(p => { p.rotation.y += p.userData.dir * dt * 30; });
    explode += (explodeTarget - explode) * Math.min(1, dt * 6);
    for (const p of Object.values(parts)) p.group.position.copy(p.explode).multiplyScalar(explode);
    pulses.forEach(p => { p.userData.t = (p.userData.t + dt * 0.25) % 1; const t = p.userData.back ? 1 - p.userData.t : p.userData.t; p.position.copy(curve.getPoint(t)); });
    line.material.dashOffset -= dt * 0.1;
    controls.update();
    renderer.render(scene, camera);
    // 熱點跟著 3D 位置走
    const w = stage.clientWidth, h = stage.clientHeight;
    camera.getWorldDirection(camDir);
    hots.forEach(e => {
      const id = e.dataset.term; v.copy(worldAnchor(id));
      const behind = v.clone().sub(camera.position).dot(camDir) < 0;
      v.project(camera);
      e.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
      e.style.visibility = behind ? 'hidden' : 'visible';
    });
  }
  tick();
  host.classList.add('ready');
}
