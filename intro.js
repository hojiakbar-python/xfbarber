// ===== XFBARBER 3D intro =====
// Ssenariy: moshinka slow-mo qulaydi, uchi yerga tegadi — yer kvadratchalarga
// sinadi, moshinka sakraydi, har qo'nishda yer tagidan harf chiqadi (chapdan o'ngga).
// ~6.5s, bosish bilan skip.

const root = document.documentElement;
const overlay = document.getElementById('intro');
let dismissed = false;

function dismiss(markSeen) {
  if (dismissed) return;
  dismissed = true;
  if (markSeen) sessionStorage.setItem('xf-intro', '1');
  overlay.classList.add('done');
  setTimeout(() => {
    root.classList.remove('show-intro');
    overlay.remove();
  }, 500);
}

if (root.classList.contains('show-intro')) {
  overlay.addEventListener('pointerdown', () => dismiss(true)); // skip
  run().catch(() => dismiss(false)); // CDN/WebGL yo'q — introsiz davom
}

async function run() {
  const timeout = new Promise((_, rej) => setTimeout(rej, 4000));
  const [THREE, { FontLoader }, { TextGeometry }] = await Promise.race([
    Promise.all([
      import('three'),
      import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/FontLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/TextGeometry.js'),
    ]),
    timeout,
  ]);
  const font = await Promise.race([
    new FontLoader().loadAsync('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json'),
    timeout,
  ]);
  if (dismissed) return;

  // --- sahna ---
  const canvas = document.getElementById('intro-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(0x0b0a08);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b0a08, 14, 34);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
  const key = new THREE.DirectionalLight(0xfff2dd, 2.4);
  key.position.set(-5, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd4a24e, 1.3);
  rim.position.set(6, 2, -4);
  scene.add(rim);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x14110c, roughness: 0.9 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // --- harflar (yer tagida kutadi) ---
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf2ede4, metalness: 0.55, roughness: 0.3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a24e, metalness: 0.85, roughness: 0.28 });
  const word = 'XFBARBER';
  const letters = [];
  let totalW = 0;
  for (let i = 0; i < word.length; i++) {
    const geo = new TextGeometry(word[i], {
      font, size: 1, height: 0.3,
      bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3,
    });
    geo.computeBoundingBox();
    const w = geo.boundingBox.max.x - geo.boundingBox.min.x;
    const mesh = new THREE.Mesh(geo, i < 2 ? ivory : gold);
    letters.push({ mesh, w, x: totalW, born: -1 });
    totalW += w + 0.14;
    scene.add(mesh);
  }
  totalW -= 0.14;
  for (const L of letters) {
    L.cx = L.x - totalW / 2 + L.w / 2;           // qo'nish nuqtasi (harf markazi)
    L.mesh.position.set(L.cx - L.w / 2, -1.7, 0); // yer tagida
  }

  // --- moshinka (primitivlardan, uchi pastda: y=0 = yerga tegish) ---
  const clipper = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2e, metalness: 0.7, roughness: 0.35 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc4, metalness: 0.95, roughness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.3), bodyMat);
  body.position.y = 0.75;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.32), steel);
  head.position.y = 0.14;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.34), gold);
  blade.position.y = 0.03;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.31), gold);
  stripe.position.y = 1.05;
  clipper.add(body, head, blade, stripe);
  scene.add(clipper);

  // --- kvadratcha parchalar (pool) ---
  const debris = [];
  const debMat = new THREE.MeshStandardMaterial({ color: 0x3a332a, metalness: 0.3, roughness: 0.7 });
  for (let i = 0; i < 70; i++) {
    const s = 0.06 + Math.random() * 0.13;
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), Math.random() < 0.25 ? gold : debMat);
    m.visible = false;
    scene.add(m);
    debris.push({ m, v: new THREE.Vector3(), rv: new THREE.Vector3(), on: false });
  }
  function burst(x, n, power) {
    let used = 0;
    for (const d of debris) {
      if (used >= n) break;
      if (d.on && d.m.position.y > -0.5) continue;
      d.on = true; used++;
      d.m.visible = true;
      const r = Math.random() * 0.7, a = Math.random() * Math.PI * 2;
      d.m.position.set(x + Math.cos(a) * r, 0.05, Math.sin(a) * r * 0.6);
      d.v.set((Math.random() - 0.5) * 2.2, (1.6 + Math.random() * 2.6) * power, (Math.random() - 0.5) * 1.6);
      d.rv.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
    }
  }

  // --- kamera ---
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
  const vF = (camera.fov * Math.PI) / 180;
  const hF = 2 * Math.atan(Math.tan(vF / 2) * camera.aspect);
  const camZ = Math.max((totalW / 2 / Math.tan(hF / 2)) * 1.2, 6.5);
  camera.position.set(0, 2.4, camZ);
  camera.lookAt(0, 1, 0);
  let shake = 0;

  // --- taymlayn ---
  // [0, 1.5]  slow-mo qulash → zarba (parchalar, harf yo'q)
  // [1.5, 2.15] tez ko'tarilish + parchalar ergashadi, [2.15, 2.5] qulash → 1-harf
  // keyin har 0.5s sakrash (parabola, har xil burchak) → navbatdagi harf
  const FALL = 1.5, RISE = 0.65, DROP = 0.35, HOP = 0.5, SETTLE = 0.45, HOLD = 0.55;
  const firstLand = FALL + RISE + DROP;                    // 2.5 — 1-harf
  const lastLand = firstLand + (letters.length - 1) * HOP; // 6.0 — 8-harf
  const total = lastLand + SETTLE + HOLD;

  const easeIn = (t) => t * t * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const angles = letters.map(() => (Math.random() - 0.5) * 1.1); // har qo'nish burchagi
  const impacts = new Set();
  function impact(id, x, n, power, letterIdx, tNow) {
    if (impacts.has(id)) return;
    impacts.add(id);
    burst(x, n, power);
    shake = power * 0.14;
    if (letterIdx >= 0) letters[letterIdx].born = tNow;
  }

  let last = performance.now();
  const t0 = last;
  (function frame(now) {
    if (dismissed) { renderer.dispose(); return; }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = (now - t0) / 1000;

    // impactlar jadval bo'yicha (freym o'tkazib yuborilsa ham catch-up)
    const x0 = letters[0].cx;
    if (t >= FALL) impact('hit0', x0, 26, 1.6, -1, FALL);
    for (let j = 0; j < letters.length; j++) {
      const bt = firstLand + j * HOP;
      if (t >= bt) impact('L' + j, letters[j].cx, j === 0 ? 20 : 15, j === 0 ? 1.2 : 1, j, bt);
    }

    // moshinka pozitsiyasi
    if (t < FALL) { // slow-mo qulash, uchi bilan
      const p = easeIn(t / FALL);
      clipper.position.set(x0, 7 * (1 - p), 0);
      clipper.rotation.z = -0.5 + 0.35 * p;
    } else if (t < FALL + RISE) { // otilib ko'tarilish
      const p = easeOut((t - FALL) / RISE);
      clipper.position.set(x0, 2.9 * p, 0);
      clipper.rotation.z = -0.15 + p * 0.5;
    } else if (t < firstLand) { // qaytib qulash → 1-harf
      const p = easeIn((t - FALL - RISE) / DROP);
      clipper.position.set(x0, 2.9 * (1 - p), 0);
      clipper.rotation.z = 0.35 - p * (0.35 - angles[0]);
    } else if (t < lastLand) { // sakrashlar chapdan o'ngga
      const i = Math.min(Math.floor((t - firstLand) / HOP) + 1, letters.length - 1);
      const p = (t - firstLand - (i - 1) * HOP) / HOP;
      const a = letters[i - 1].cx, b = letters[i].cx;
      clipper.position.set(a + (b - a) * p, 2.1 * Math.sin(Math.PI * p), 0);
      clipper.rotation.z = angles[i - 1] + (angles[i] - angles[i - 1]) * p + Math.sin(Math.PI * p) * 0.6;
    } else { // tinchlanish: so'z yoniga kichik sakrab qo'nadi
      const p = Math.min((t - lastLand) / SETTLE, 1);
      const L = letters.at(-1);
      const s = Math.sin(Math.PI * Math.min(p * 2, 1)) * 0.5 * (1 - p);
      clipper.position.set(L.cx + (L.w / 2 + 0.8) * easeOut(p), s, 0);
      clipper.rotation.z = angles.at(-1) * (1 - easeOut(p));
    }

    // harflar yer tagidan chiqadi
    for (const L of letters) {
      if (L.born < 0) continue;
      const p = Math.min((t - L.born) / 0.5, 1);
      L.mesh.position.y = -1.7 + 1.7 * easeOutBack(p);
    }

    // parchalar fizikasi
    for (const d of debris) {
      if (!d.on) continue;
      d.v.y -= 6.5 * dt;
      d.m.position.addScaledVector(d.v, dt);
      d.m.rotation.x += d.rv.x * dt;
      d.m.rotation.y += d.rv.y * dt;
      if (d.m.position.y < -1.2) { d.on = false; d.m.visible = false; }
    }

    // kamera silkinishi
    if (shake > 0.002) {
      camera.position.x = (Math.random() - 0.5) * shake;
      camera.position.y = 2.4 + (Math.random() - 0.5) * shake;
      shake *= Math.pow(0.001, dt); // tez so'nadi
    }

    renderer.render(scene, camera);
    if (t < total) requestAnimationFrame(frame);
    else { dismiss(true); setTimeout(() => renderer.dispose(), 600); }
  })(last);
}
