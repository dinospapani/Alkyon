/* Alkyon 4 · «Χάρτης συστήματος», η τρισδιάστατη θέα (m-sysmap). Module: το φορτώνει το sysmap.js με import() μόνο όταν πατηθεί «3D».
   Όροφοι, ένα σχήμα ανά κομμάτι, ροές ανάμεσά τους και ο φύλακας ως φάρος. Κομμάτια και σημάδια: sysmap-data.js. */
import * as THREE from '../vendor/three/three.module.min.js';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
const { NODES, EDGES, LAYERS } = window.AlkyonSysmap;

const GAP = 3.7, W = 9.6, D = 4.8;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .05, ...o });
const PALE = '#D5E4E8', DEEP = '#2C5F74', SEA = '#3FA6BF', DARK = '#0D2A36';

// ---- small drawing kit
const kit = () => {
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, M(color)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  return { g, add, box: (w, h, d, c, ...p) => add(new THREE.BoxGeometry(w, h, d), c, ...p), cyl: (a, b, h, c, ...p) => add(new THREE.CylinderGeometry(a, b, h, 32), c, ...p), ball: (r, c, ...p) => add(new THREE.SphereGeometry(r, 24, 16), c, ...p), ring: (r, t, c, ...p) => add(new THREE.TorusGeometry(r, t, 12, 40), c, ...p) };
};
const phone = (k, x, s = 1) => { k.box(.62 * s, 1.2 * s, .1, PALE, x, .68 * s, 0, -.12); k.box(.52 * s, .98 * s, .03, SEA, x, .69 * s, .06, -.12); };
const satellite = (k) => { k.box(.4, .4, .5, PALE, 0, .75, 0, 0, .4); k.box(.75, .03, .4, SEA, -.62, .75, -.02, .5, .1); k.box(.75, .03, .4, SEA, .62, .75, .02, .5, .1); k.cyl(.2, .05, .14, PALE, 0, .42, .1); };
const globe = (k) => { k.ball(.5, DEEP, 0, .6); k.ring(.51, .025, PALE, 0, .6, 0, Math.PI / 2); k.ring(.51, .025, PALE, 0, .6, 0, 0, .5); k.ring(.51, .025, PALE, 0, .6, 0, 0, 2.07); };
const SHAPES = {
  app: (k) => phone(k, 0, 1.15),
  rol: (k) => { k.box(.36, 1.25, .08, DEEP, 0, .68, -.04); k.cyl(.36, .36, .16, PALE, 0, .68, .02, Math.PI / 2); k.cyl(.29, .29, .03, SEA, 0, .68, .11, Math.PI / 2); },
  safe: (k) => { k.ring(.42, .15, PALE, 0, .62, 0, -.15); for (let i = 0; i < 4; i++) { const m = k.add(new THREE.TorusGeometry(.42, .16, 12, 12, .5), '#E0523A', 0, .62, 0, -.15); m.rotation.z = i * Math.PI / 2 + .3; } },
  push: (k) => { k.add(new THREE.LatheGeometry([[.5, 0], [.4, .12], [.33, .45], [.2, .72], [0, .8]].map(p => new THREE.Vector2(...p)), 32), PALE, 0, .3); k.ball(.12, SEA, 0, .24); k.ball(.08, SEA, 0, 1.13); },
  base: (k) => [0, 1, 2].forEach(i => { k.cyl(.5, .5, .26, PALE, 0, .2 + i * .33); k.cyl(.505, .505, .05, SEA, 0, .2 + i * .33); }),
  wx: (k) => { k.ball(.36, PALE, 0, .72); k.ball(.27, PALE, -.36, .6); k.ball(.25, PALE, .37, .58); k.box(.72, .3, .4, PALE, 0, .48); [-.25, 0, .25].forEach(x => k.cyl(.03, .03, .22, SEA, x, .18, 0, 0, 0, -.25)); },
  water: (k) => k.add(new THREE.LatheGeometry([[0, 0], [.3, .08], [.42, .35], [.3, .65], [.1, .98], [0, 1.2]].map(p => new THREE.Vector2(...p)), 32), SEA, 0, .06),
  radar: (k) => { k.cyl(.07, .16, .6, PALE, 0, .3); const m = k.add(new THREE.SphereGeometry(.5, 28, 12, 0, 6.3, 0, 1.05), PALE, 0, 1.02, .3, -2.05); m.material.side = 2; k.cyl(.02, .02, .4, SEA, 0, .92, .28, 1.1); },
  wind: (k) => { k.cyl(.04, .08, 1.05, PALE, 0, .52); const r = new THREE.Group(); r.position.set(0, 1.05, .1); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.1, .56, .03).translate(0, .3, 0), M(SEA)); b.rotation.z = i * 2.094; r.add(b); } k.g.add(r); k.ball(.09, PALE, 0, 1.05, .1); k.g.userData.rotor = r; },
  depth: (k) => [[1.15, .16, '#7FC4D4'], [.9, .16, SEA], [.62, .18, '#2C7F98'], [.32, .22, PALE]].forEach(([w, h, c], i) => k.box(w, h, w * .7, c, 0, .1 + i * .19)),
  obs: (k) => { k.cyl(.03, .05, .95, PALE, 0, .48); k.box(.5, .05, .05, SEA, .1, .98, 0, 0, .5); k.cyl(0, .13, .22, SEA, .38, .98, -.14, 0, 0, -1.57); k.box(.34, .34, .3, PALE, 0, .34); },
  chart: (k) => { k.box(1.05, .06, .8, PALE, 0, .5, 0, .75); k.box(.5, .07, .42, SEA, -.14, .52, .02, .75); k.box(.22, .07, .2, DEEP, .28, .56, -.02, .75); },
  dams: (k) => { k.box(1.1, .3, .5, SEA, 0, .17, -.28); k.box(1.2, .75, .13, PALE, 0, .38, .05, -.12); k.box(.14, .5, .05, SEA, 0, .26, .15, -.12); },
  om: globe, web: globe, cop: satellite, sat: satellite,
  dom: (k) => { k.cyl(.03, .05, 1.1, PALE, 0, .55); [0, 2.09, 4.19].forEach(a => k.ball(.11, SEA, Math.cos(a) * .34, 1.1, Math.sin(a) * .34)); k.cyl(.34, .34, .02, PALE, 0, 1.1); k.box(.3, .3, .3, PALE, 0, .4); },
  wdd: (k) => { k.cyl(.36, .36, .7, SEA, 0, .37); k.cyl(.4, .4, .08, PALE, 0, .74); k.cyl(.4, .4, .06, PALE, 0, .04); },
  msg: (k) => { k.box(1.05, .68, .1, PALE, 0, .5, 0, -.15); k.box(.62, .03, .03, DEEP, -.25, .6, .07, 0, 0, -.6); k.box(.62, .03, .03, DEEP, .25, .6, .07, 0, 0, .6); },
  vf: (k) => [[-.36, .45], [0, .75], [.36, 1.05]].forEach(([x, h], i) => k.box(.24, h, .24, i === 1 ? SEA : PALE, x, h / 2 + .03)),
  cur: (k) => [0, 1, 2].forEach(i => { k.box(.95, .22, .6, i % 2 ? SEA : PALE, 0, .15 + i * .29); k.box(.24, .06, .02, DEEP, 0, .15 + i * .29, .31); }),
  fallback: (k) => k.ball(.4, PALE, 0, .5),
  test: (k) => { k.box(.95, .95, .2, PALE, 0, .55); k.box(.3, .1, .06, DEEP, -.17, .46, .12, 0, 0, -.8); k.box(.56, .1, .06, DEEP, .12, .56, .12, 0, 0, .9); },
  build: (k) => { phone(k, -.36, .85); phone(k, .36, .85); }
};

const COLORS = { ok: '#3DBE85', ans: '#C6D7DC', warn: '#F5C542', bad: '#FF8A78', off: '#7E9AA5', ext: '#7E9AA5', unk: '#E6F1F2', note: '#7E9AA5' };

export function makeScene(canvas, { onPick, onFrame, wide }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#DDF4FA', '#0B2D3B', 1.9));
  const sun = new THREE.DirectionalLight('#FFFFFF', 2.4); sun.position.set(-6, 12, 9); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
  const ctl = new OrbitControls(cam, canvas);
  ctl.enableDamping = !calm; ctl.dampingFactor = .09; ctl.maxPolarAngle = 1.75; ctl.minPolarAngle = .35; ctl.minDistance = 7; ctl.maxDistance = 90; ctl.screenSpacePanning = true;

  // Tall screens: one stack. Wide screens: two stacks with the lighthouse between them.
  const org = (i) => wide ? (i < 4 ? [-7.4, -i * GAP] : [7.4, -(i - 3.5) * GAP]) : [0, -i * GAP];

  // ---- floors
  const floors = LAYERS.map((_, i) => {
    const g = new THREE.Group(); g.position.set(...org(i), 0);
    const s = new THREE.Shape(), a = W / 2, b = D / 2, r = .7;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    const c = new THREE.Color('#2E8CA6').lerp(new THREE.Color('#123545'), i / 6);
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: .42, roughness: .4, depthWrite: false }));
    const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.getPoints(10)).rotateX(Math.PI / 2), new THREE.LineBasicMaterial({ color: '#7BE3F0', transparent: true, opacity: .55 }));
    g.add(slab, rim); scene.add(g);
    return { g, slab, rim };
  });

  // ---- parts
  const parts = {}, hits = [];
  for (const n of NODES) {
    if (n.id === 'guard') continue;
    const k = kit(); (SHAPES[n.id] || SHAPES.fallback)(k);
    k.g.position.set(org(n.layer)[0] + n.pos[0], org(n.layer)[1] + .02, n.pos[1] - (n.layer === 4 ? .1 : .45));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.78, .78, .05, 40), new THREE.MeshBasicMaterial({ transparent: true }));
    base.position.y = .02; k.g.add(base);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.3, 1.3).translate(0, .35, .25), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.id = n.id; k.g.add(hit); hits.push(hit); scene.add(k.g);
    parts[n.id] = { g: k.g, base, mats: k.g.children.filter(c => c !== base && c !== hit).flatMap(c => c.isGroup ? c.children : [c]).map(c => c.material), layer: n.layer, back: n.pos[1] < 0, at: k.g.position.clone() };   /* back: πίσω σειρά ορόφου, το όνομα πάνω από το σχήμα */
  }

  // ---- guard: a lighthouse behind the floors, with one beam per part it really watches
  {
    const k = kit(), z = wide ? -.6 : -D / 2 - 1.5, bottom = (wide ? -3 : -4) * GAP - .3, top = wide ? 2.1 : 1.3, h = top - bottom;
    for (let i = 0; i < 6; i++) { const f = i / 6, r = .95 - f * .4, r2 = .95 - (f + 1 / 6) * .4; k.cyl(r2, r, h / 6, i % 2 ? '#C9503B' : PALE, 0, bottom + h * (f + 1 / 12), 0); }
    k.cyl(.78, .78, .12, DARK, 0, top + .05); const lamp = k.cyl(.38, .38, .6, '#FFE9A8', 0, top + .4); lamp.material.emissive.set('#FFD56B'); lamp.material.emissiveIntensity = .9;
    k.add(new THREE.ConeGeometry(.62, .5, 32), '#C9503B', 0, top + .95); k.g.position.set(0, 0, z);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 2).translate(0, top, 0), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.id = 'guard'; k.g.add(hit); hits.push(hit); scene.add(k.g);
    parts.guard = { g: k.g, lamp, mats: k.g.children.filter(c => c !== hit).map(c => c.material), layer: -1, at: new THREE.Vector3(0, top + .4, z), tower: true };
  }
  const beams = EDGES.filter(e => e[1] === 'guard').map(([a]) => {
    const from = parts.guard.at, to = parts[a].at.clone().add(new THREE.Vector3(0, .6, 0)), v = to.clone().sub(from), L = v.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.85, .1, L, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#FFE39A', transparent: true, opacity: .2, side: 2, depthWrite: false }));
    m.position.copy(from).addScaledVector(v, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.visible = false; scene.add(m);
    return { m, id: a };
  });

  // ---- flows: a tube, an arrow head and small moving drops that show direction (not measured traffic)
  const drop = new THREE.SphereGeometry(.075, 10, 8), cone = new THREE.ConeGeometry(.17, .42, 14);
  const flows = EDGES.filter(e => e[1] !== 'guard').map(([a, b], i) => {
    const A = parts[a].at.clone(), B = parts[b].at.clone(); A.y += .55; B.y += .55;
    const side = ((i % 3) - 1) * .5, bow = Math.abs(A.y - B.y) < .1 ? 1.5 : 0;
    const c = new THREE.CubicBezierCurve3(A, new THREE.Vector3(A.x + side, A.y + (B.y - A.y) * .4 + bow, A.z + 1.1), new THREE.Vector3(B.x + side, A.y + (B.y - A.y) * .65 + bow, B.z + 1.1), B);
    const mat = new THREE.MeshBasicMaterial({ color: '#5ED3E6', transparent: true, depthWrite: false });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 36, .028, 6), mat), head = new THREE.Mesh(cone, mat);
    head.position.copy(c.getPoint(.86)); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.getTangent(.86));
    const dots = calm ? [] : [0, .5].map(o => { const m = new THREE.Mesh(drop, mat); m.userData.o = o + i * .13; scene.add(m); return m; });
    scene.add(tube, head);
    return { a, b, c, mat, tube, head, dots };
  });

  // ---- what is shown and how brightly
  let state = { status: {}, sel: null, near: null, broken: null, watch: false, all: false, floor: null };
  const shownLayer = (l) => l < 5 || state.all;
  const lit = (id) => { const p = parts[id]; if (!p || !shownLayer(p.layer)) return 0; if (state.near) return state.near.has(id) ? 1 : .16; if (state.watch) return id === 'guard' || beams.some(b => b.id === id) ? 1 : .16; if (state.floor != null) return p.layer === state.floor ? 1 : .2; return 1; };
  function paint() {
    for (const [id, p] of Object.entries(parts)) {
      const o = lit(id); p.g.visible = o > 0;
      p.mats.forEach(m => { if (m.transparent !== o < 1) m.needsUpdate = true; m.transparent = o < 1; m.opacity = o; m.depthWrite = o === 1; });
      if (p.base) { const hurt = state.broken && state.near && state.near.has(id); p.base.material.color.set(hurt ? '#B9A5FF' : COLORS[state.status[id]] || COLORS.off); p.base.material.opacity = o * (id === state.sel ? 1 : .85); p.base.scale.setScalar(id === state.sel ? 1.25 : 1); }
    }
    floors.forEach((f, i) => { f.g.visible = shownLayer(i); const off = state.floor != null && state.floor !== i; f.slab.material.opacity = off ? .12 : .42; f.rim.material.opacity = off ? .15 : .55; });
    beams.forEach(b => { const sure = state.status.guard === 'ok'; b.m.material.color.set(sure ? '#FFE39A' : '#8FA9B4'); b.m.scale.set(sure ? 1 : .06, 1, sure ? 1 : .06); b.m.material.opacity = sure ? .2 : .6; parts.guard.lamp.material.emissiveIntensity = sure ? .9 : .08; parts.guard.lamp.material.color.set(sure ? '#FFE9A8' : '#7E9AA5'); b.m.visible = (state.watch || state.sel === 'guard' || state.sel === b.id) && !state.broken && lit(b.id) === 1; });
    flows.forEach(f => {
      const vis = shownLayer(parts[f.a].layer) && shownLayer(parts[f.b].layer);
      const on = state.sel ? (state.broken ? state.broken.some(e => e[0] === f.a && e[1] === f.b) : f.a === state.sel || f.b === state.sel) : false;
      const idle = !state.sel && !state.watch && (state.floor == null || parts[f.a].layer === state.floor || parts[f.b].layer === state.floor);
      f.tube.visible = vis && (on || idle); f.head.visible = vis && on; f.on = on; f.dots.forEach(d => { d.visible = vis && (on || idle); d.scale.setScalar(on ? 1.5 : 1); });
      f.mat.color.set(state.broken ? '#B9A5FF' : '#5ED3E6'); f.mat.opacity = on ? 1 : .3;
    });
  }

  // ---- camera
  let w = 1, h = 1, fly = null;
  // Points the view must hold: the selected part with everything lit beside it, one floor, or the whole map.
  const frame = () => {
    const out = [], box = (x, y, rx, up, dn, rz) => { for (const i of [-1, 1]) for (const j of [up, -dn]) for (const k of [-1, 1]) out.push(new THREE.Vector3(x + i * rx, y + j, k * rz)); };
    if (state.near) for (const id of state.near) { const p = parts[id]; if (p && shownLayer(p.layer)) p.tower ? box(p.at.x, p.at.y, 1, 1.8, 2, 1) : box(p.at.x, p.at.y, 1.5, 1.7, 1.1, 1); }
    else if (state.floor != null) box(...org(state.floor), W / 2, 1.7, .9, D / 2);
    else { LAYERS.forEach((_, i) => { if (shownLayer(i)) box(...org(i), W / 2, 1.4, i === (state.all ? 6 : 4) ? 2.1 : .8, D / 2); }); box(0, wide ? 2.1 : 1.3, .8, 1.9, 0, 1); }
    return out;
  };
  function goHome(instant) {
    const pts = frame(), bb = new THREE.Box3().setFromPoints(pts), mid = bb.getCenter(new THREE.Vector3());
    const dir = new THREE.Vector3().setFromSphericalCoords(1, state.floor != null && !state.near ? .95 : 1.13, wide ? .12 : .3), c = cam.clone();
    let lo = 4, hi = 120;
    for (let i = 0; i < 22; i++) { const d = (lo + hi) / 2; c.position.copy(mid).addScaledVector(dir, d); c.lookAt(mid); c.updateMatrixWorld(); const m = Math.max(...pts.map(p => { const q = p.clone().project(c); return Math.max(Math.abs(q.x) / .96, Math.abs(q.y) / .93); })); if (m > 1) lo = d; else hi = d; }
    hi = Math.max(hi, 15); flyTo(mid, mid.clone().addScaledVector(dir, hi), instant);
  }
  function flyTo(t, p, instant) { if (instant || calm) { ctl.target.copy(t); cam.position.copy(p); ctl.update(); fly = null; } else fly = { t0: ctl.target.clone(), p0: cam.position.clone(), t, p, k: 0 }; }

  // ---- picking: a tap, not the end of a drag
  let down = null; const ray = new THREE.Raycaster();
  const pd = (e) => { down = [e.clientX, e.clientY]; fly = null; }, pu = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return;
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const hit = ray.intersectObjects(hits).find(x => lit(x.object.userData.id) > 0); onPick(hit ? hit.object.userData.id : null);
  };
  canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointerup', pu); canvas.addEventListener('wheel', () => { fly = null; }, { passive: true });

  // ---- loop
  let raf = 0, last = 0, t = 0; const v = new THREE.Vector3();
  const spot = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; };
  function draw(now = 0) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += calm ? 0 : dt;
    if (fly) { fly.k = Math.min(1, fly.k + dt * 1.7); const e = 1 - (1 - fly.k) ** 3; ctl.target.lerpVectors(fly.t0, fly.t, e); cam.position.lerpVectors(fly.p0, fly.p, e); if (fly.k === 1) fly = null; }
    ctl.update();
    for (const id in parts) { const u = parts[id].g.userData; if (u.rotor && state.status[id] !== 'warn') u.rotor.rotation.z = -t * 1.6; }
    flows.forEach(f => f.dots.forEach(d => { if (d.visible) d.position.copy(f.c.getPoint((t * .16 + d.userData.o) % 1)); }));
    renderer.render(scene, cam);
    const pos = {}; for (const id in parts) { const p = parts[id]; pos[id] = p.tower ? [...spot(p.at.x, p.at.y + 1.5, p.at.z), lit(id)] : p.back ? [...spot(p.at.x, p.at.y + 1.75, p.at.z), lit(id)] : [...spot(p.at.x, p.at.y - .1, p.at.z + .8), lit(id)]; }
    onFrame(pos, floors.map((f, i) => [...spot(org(i)[0] - W / 2 + .3, org(i)[1] - (i === 4 ? 1.1 : .1), D / 2), f.g.visible && (wide || state.floor === i) && !state.near && (state.floor == null || state.floor === i) && !state.watch]));
  }
  const loop = (now) => { raf = requestAnimationFrame(loop); if (!document.hidden) draw(now); };
  const size = () => { const r = canvas.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return; w = r.width; h = r.height; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); goHome(true); draw(last); };
  const ro = new ResizeObserver(size); ro.observe(canvas.parentElement); size();
  raf = requestAnimationFrame(loop);

  return {
    set(next) { const old = state; state = { ...state, ...next }; paint(); if (state.sel !== old.sel || !!state.broken !== !!old.broken || state.floor !== old.floor || state.all !== old.all) goHome(); },
    home: () => goHome(), draw,
    zoom(f) { fly = null; cam.position.sub(ctl.target).multiplyScalar(f).add(ctl.target); },
    settle() { if (fly) { ctl.target.copy(fly.t); cam.position.copy(fly.p); fly = null; } draw(0); draw(0); },
    stop() { cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); renderer.dispose(); renderer.forceContextLoss(); canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointerup', pu); }
  };
}
