'use strict';

/* ============================================================
   晶胞 3D 建模 —— 高中化学教学工具
   Three.js r128 · 纯前端 · 无构建步骤
   ============================================================ */

/* ---------- 元素库（r 为离子/原子半径 pm，ball 为棍棒模型半径） ---------- */
const ELEMENTS = {
  M:  { name: '金属原子',    zh: 'M',     color: '#b7c0cc', r: 130, ball: 0.26, metal: true },
  M2: { name: '金属原子(B层)', zh: 'M',    color: '#d8923a', r: 130, ball: 0.26, metal: true },
  Na: { name: '钠离子 Na⁺',  zh: 'Na⁺',  color: '#8b5cf6', r: 102, ball: 0.26 },
  Cl: { name: '氯离子 Cl⁻',  zh: 'Cl⁻',  color: '#22c55e', r: 181, ball: 0.26 },
  Cs: { name: '铯离子 Cs⁺',  zh: 'Cs⁺',  color: '#e0b20c', r: 174, ball: 0.26 },
  Ca: { name: '钙离子 Ca²⁺', zh: 'Ca²⁺', color: '#16a34a', r: 112, ball: 0.26 },
  F:  { name: '氟离子 F⁻',   zh: 'F⁻',   color: '#a3e635', r: 131, ball: 0.26 },
  Zn: { name: '锌离子 Zn²⁺', zh: 'Zn²⁺', color: '#64748b', r: 60,  ball: 0.26 },
  S:  { name: '硫离子 S²⁻',  zh: 'S²⁻',  color: '#facc15', r: 184, ball: 0.26 },
  C:  { name: '碳原子 C',    zh: 'C',     color: '#3f3f46', r: 77,  ball: 0.26 },
  O:  { name: '氧原子 O',    zh: 'O',     color: '#ef4444', r: 66,  ball: 0.26 },
  Si: { name: '硅原子 Si',   zh: 'Si',    color: '#b45309', r: 117, ball: 0.26 },
  Ti: { name: '钛离子 Ti⁴⁺', zh: 'Ti⁴⁺', color: '#9ca3af', r: 61,  ball: 0.26 },
};

const L = 4; // 立方晶胞世界边长

function cubic(frac) {
  return [(frac[0] - 0.5) * L, (frac[1] - 0.5) * L, (frac[2] - 0.5) * L];
}

const CORNERS = [[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]];
const FACES   = [[0.5,0.5,0],[0.5,0,0.5],[0,0.5,0.5],[0.5,0.5,1],[0.5,1,0.5],[1,0.5,0.5]];
const EDGES   = [[0.5,0,0],[0,0.5,0],[0,0,0.5],[0.5,1,0],[0.5,0,1],[0,0.5,1],[1,0.5,0],[1,0,0.5],[0,1,0.5],[0.5,1,1],[1,0.5,1],[1,1,0.5]];
const TETRA_ALL  = [[0.25,0.25,0.25],[0.25,0.25,0.75],[0.25,0.75,0.25],[0.25,0.75,0.75],[0.75,0.25,0.25],[0.75,0.25,0.75],[0.75,0.75,0.25],[0.75,0.75,0.75]];
const TETRA_HALF = [[0.25,0.25,0.25],[0.25,0.75,0.75],[0.75,0.25,0.75],[0.75,0.75,0.25]];

function atomsFrom(el, fracList) {
  return fracList.map(f => ({ el, pos: cubic(f) }));
}

/* ---------- 六方晶格坐标（a1=(a,0,0), a2=(-a/2, a√3/2, 0), a3=(0,0,c)） ---------- */
function hexCart(a, c, u, v, w) {
  return [a * (u - v / 2), a * (v * Math.sqrt(3) / 2), c * w];
}

function buildGraphite() {
  const a = 2.0, c = 5.5;
  const basis = [[0,0,0],[1/3,2/3,0],[0,0,0.5],[2/3,1/3,0.5]];
  const atoms = [];
  for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) {
    basis.forEach(b => atoms.push({ el: 'C', pos: hexCart(a, c, u + b[0], v + b[1], b[2]) }));
  }
  return atoms;
}

function buildHCP() {
  const a = 1.6, c = 2.6;
  const basis = [[0,0,0],[1/3,2/3,0.5]];
  const atoms = [];
  for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) for (let w = 0; w < 2; w++) {
    basis.forEach(b => {
      const el = (b[2] === 0) ? 'M' : 'M2';
      atoms.push({ el, pos: hexCart(a, c, u + b[0], v + b[1], w + b[2]) });
    });
  }
  return atoms;
}

function buildCO2() {
  const sites = [[0,0,0],[0,0.5,0.5],[0.5,0,0.5],[0.5,0.5,0]];
  const dirs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(d => {
    const n = Math.sqrt(3); return d.map(x => x / n);
  });
  const off = 0.2;
  const atoms = [];
  sites.forEach((s, i) => {
    const d = dirs[i];
    atoms.push({ el: 'C', pos: cubic(s) });
    atoms.push({ el: 'O', pos: cubic([s[0]+d[0]*off, s[1]+d[1]*off, s[2]+d[2]*off]) });
    atoms.push({ el: 'O', pos: cubic([s[0]-d[0]*off, s[1]-d[1]*off, s[2]-d[2]*off]) });
  });
  return atoms;
}

/* ---------- 结构库（scale = 世界单位 / pm，使空间填充按真实半径比例） ---------- */
const STRUCTURES = [
  { id: 'sc',  name: '简单立方', formula: 'SC', category: '金属晶体', desc: '8 个顶点各 1 个原子，配位数 6', frame: 'cubic', scale: 4/260, build() { return atomsFrom('M', CORNERS); } },
  { id: 'bcc', name: '体心立方', formula: 'BCC', category: '金属晶体', desc: '顶点 + 体心各 1 个原子，配位数 8', frame: 'cubic', scale: 4/300, build() { return atomsFrom('M', CORNERS.concat([[0.5,0.5,0.5]])); } },
  { id: 'fcc', name: '面心立方', formula: 'FCC', category: '金属晶体', desc: '顶点 + 面心各 1 个原子，配位数 12', frame: 'cubic', scale: 4/360, build() { return atomsFrom('M', CORNERS.concat(FACES)); } },
  { id: 'nacl', name: '氯化钠（岩盐）', formula: 'NaCl', category: '离子晶体', desc: 'Na⁺ 与 Cl⁻ 交替排列，配位数 6', frame: 'cubic', scale: 4/564, build() { return atomsFrom('Cl', CORNERS.concat(FACES)).concat(atomsFrom('Na', EDGES.concat([[0.5,0.5,0.5]]))); } },
  { id: 'cscl', name: '氯化铯', formula: 'CsCl', category: '离子晶体', desc: 'Cl⁻ 在 8 个顶点，Cs⁺ 在体心，配位数 8', frame: 'cubic', scale: 4/411, build() { return atomsFrom('Cl', CORNERS).concat(atomsFrom('Cs', [[0.5,0.5,0.5]])); } },
  { id: 'caf2', name: '氟化钙（萤石）', formula: 'CaF₂', category: '离子晶体', desc: 'Ca²⁺ 面心立方，F⁻ 占据全部四面体空隙', frame: 'cubic', scale: 4/546, build() { return atomsFrom('Ca', CORNERS.concat(FACES)).concat(atomsFrom('F', TETRA_ALL)); } },
  { id: 'zns', name: '闪锌矿（ZnS）', formula: 'ZnS', category: '共价晶体', desc: 'S²⁻ 面心立方，Zn²⁺ 占据一半四面体空隙', frame: 'cubic', scale: 4/541, build() { return atomsFrom('S', CORNERS.concat(FACES)).concat(atomsFrom('Zn', TETRA_HALF)); } },
  { id: 'diamond', name: '金刚石', formula: 'C', category: '共价晶体', desc: '碳原子面心立方 + 4 个内部碳原子', frame: 'cubic', scale: 4/357, build() { return atomsFrom('C', CORNERS.concat(FACES).concat(TETRA_HALF)); } },
  { id: 'co2', name: '干冰（CO₂）', formula: 'CO₂', category: '分子晶体', desc: 'CO₂ 线性分子面心立方排列', frame: 'cubic', scale: 4/562, build: buildCO2 },
  { id: 'perovskite', name: '钙钛矿（CaTiO₃）', formula: 'CaTiO₃', category: '离子晶体', desc: 'Ca²⁺ 顶点，Ti⁴⁺ 体心，O²⁻ 面心', frame: 'cubic', scale: 4/384, build() { return atomsFrom('Ca', CORNERS).concat(atomsFrom('Ti', [[0.5,0.5,0.5]])).concat(atomsFrom('O', FACES)); } },
  { id: 'graphite', name: '石墨', formula: 'C', category: '共价晶体', desc: '层状六方结构，层内共价键', frame: 'hex', scale: 2.0/246, build: buildGraphite },
  { id: 'hcp', name: '六方最密堆积', formula: 'HCP', category: '金属晶体', desc: 'AB 两层最密堆积，配位数 12', frame: 'hex', scale: 1.6/250, build: buildHCP },
];

/* ---------- 状态 ---------- */
let scene, camera, renderer, controls;
let modelGroup, bondGroup, frameGroup, labelGroup, coordGroup, previewGroup;
let atomMeshes = [];
let currentAtoms = [];
let currentStruct = null;
let currentMode = 'stick';
let atomSize = 1.0;
let axisLength = 3.0;
let showLabels = false;
let showFrame = true;
let showLegend = true;
let coordState = null;   // { step, origin, xAxis }
let cameraStream = null;
let facingMode = 'environment';

/* ---------- DOM ---------- */
const $ = id => document.getElementById(id);
const panelEl = $('panel');
const backdropEl = $('backdrop');
const libraryEl = $('library');
const legendEl = $('legend');
const aiProviderEl = $('ai-provider');
const aiKeyEl = $('ai-key');
const aiModelEl = $('ai-model');
const aiBaseEl = $('ai-base');
const modelModeEl = $('model-mode');
const atomSizeEl = $('atom-size');
const atomSizeVal = $('atom-size-val');
const showFrameEl = $('show-frame');
const showLabelsEl = $('show-labels');
const showLegendEl = $('show-legend');
const axisLenEl = $('axis-len');
const axisLenVal = $('axis-len-val');
const fileInput = $('file-input');
const cameraModal = $('camera-modal');
const cameraVideo = $('camera-video');

/* ---------- 通用工具 ---------- */
function clearGroup(g) {
  while (g.children.length) g.remove(g.children[0]);
}
function dist3(a, b) {
  const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
}

function makeTextSprite(text, color) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.font = 'bold 72px "Microsoft YaHei", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.55, 0.55, 1);
  return sp;
}

function atomRadius(el) {
  const e = ELEMENTS[el] || ELEMENTS.M;
  const base = (currentMode === 'spacefill') ? (e.r * (currentStruct ? currentStruct.scale : 0.01)) : e.ball;
  return base * atomSize;
}

/* ---------- 场景 ---------- */
function initScene() {
  const stage = $('stage');
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef2f7');

  camera = new THREE.PerspectiveCamera(45, stage.clientWidth / stage.clientHeight, 0.1, 300);
  camera.position.set(8, 5.5, 8);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 0.85);
  key.position.set(8, 12, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.35);
  fill.position.set(-6, 3, -6);
  scene.add(fill);

  modelGroup = new THREE.Group();
  bondGroup = new THREE.Group();
  frameGroup = new THREE.Group();
  labelGroup = new THREE.Group();
  coordGroup = new THREE.Group();
  previewGroup = new THREE.Group();
  scene.add(modelGroup, bondGroup, frameGroup, labelGroup, coordGroup, previewGroup);

  window.addEventListener('resize', onResize);
  animate();
}

function onResize() {
  const stage = $('stage');
  const w = stage.clientWidth, h = stage.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

/* ---------- 结构建模 ---------- */
function centerAtoms(atoms) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  atoms.forEach(a => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a.pos[k]); mx[k] = Math.max(mx[k], a.pos[k]); } });
  const c = mn.map((m, k) => (m + mx[k]) / 2);
  atoms.forEach(a => { for (let k = 0; k < 3; k++) a.pos[k] -= c[k]; });
}

function computeBonds(atoms) {
  let minD = Infinity;
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    minD = Math.min(minD, dist3(atoms[i].pos, atoms[j].pos));
  }
  const thr = minD * 1.10;
  const bonds = [];
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    if (dist3(atoms[i].pos, atoms[j].pos) <= thr) bonds.push([i, j]);
  }
  return bonds;
}

function makeCylinder(p1, p2, r, material) {
  const a = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const b = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r, r, len, 12);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function cubicFrameEdges() {
  const h = L / 2;
  const c = [[-h,-h,-h],[h,-h,-h],[h,h,-h],[-h,h,-h],[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]];
  const idx = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  return idx.map(p => [c[p[0]][0],c[p[0]][1],c[p[0]][2], c[p[1]][0],c[p[1]][1],c[p[1]][2]]);
}

function hexFrameEdges(atoms) {
  let cx = 0, cy = 0, minZ = Infinity, maxZ = -Infinity, R = 0;
  atoms.forEach(a => { cx += a.pos[0]; cy += a.pos[1]; minZ = Math.min(minZ, a.pos[2]); maxZ = Math.max(maxZ, a.pos[2]); });
  cx /= atoms.length; cy /= atoms.length;
  atoms.forEach(a => { R = Math.max(R, Math.hypot(a.pos[0] - cx, a.pos[1] - cy)); });
  R *= 1.15;
  const pts = [];
  for (let i = 0; i < 6; i++) { const ang = Math.PI / 6 + i * Math.PI / 3; pts.push([cx + R * Math.cos(ang), cy + R * Math.sin(ang)]); }
  const edges = [];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    edges.push([pts[i][0], pts[i][1], maxZ, pts[j][0], pts[j][1], maxZ]);
    edges.push([pts[i][0], pts[i][1], minZ, pts[j][0], pts[j][1], minZ]);
    edges.push([pts[i][0], pts[i][1], maxZ, pts[i][0], pts[i][1], minZ]);
  }
  return edges;
}

function buildFrame(struct, atoms) {
  clearGroup(frameGroup);
  const edges = (struct.frame === 'hex') ? hexFrameEdges(atoms) : cubicFrameEdges();
  const positions = new Float32Array(edges.length * 6);
  edges.forEach((e, i) => positions.set(e, i * 6));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x94a3b8 });
  frameGroup.add(new THREE.LineSegments(geo, mat));
  frameGroup.visible = showFrame;
}

function loadStructure(struct) {
  currentStruct = struct;
  cancelCoordEditing();
  clearCoordSystem();

  const atoms = struct.build();
  centerAtoms(atoms);
  currentAtoms = atoms;

  clearGroup(modelGroup);
  clearGroup(bondGroup);
  clearGroup(labelGroup);
  atomMeshes = [];

  atoms.forEach((a, i) => {
    const e = ELEMENTS[a.el] || ELEMENTS.M;
    const mat = new THREE.MeshPhongMaterial({
      color: e.color,
      shininess: e.metal ? 90 : 30,
      specular: e.metal ? 0x555555 : 0x111111,
      emissive: 0x000000,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 36), mat);
    mesh.position.set(a.pos[0], a.pos[1], a.pos[2]);
    mesh.userData = { el: a.el, idx: i };
    modelGroup.add(mesh);
    atomMeshes.push(mesh);

    const sp = makeTextSprite(e.zh, e.color);
    sp.position.set(a.pos[0], a.pos[1], a.pos[2] + atomRadius(a.el) + 0.35);
    sp.userData.idx = i;
    labelGroup.add(sp);
  });

  const bonds = computeBonds(atoms);
  const bondMat = new THREE.MeshPhongMaterial({ color: 0x9aa4b2, shininess: 20 });
  bonds.forEach(([i, j]) => bondGroup.add(makeCylinder(atoms[i].pos, atoms[j].pos, 0.07, bondMat)));

  buildFrame(struct, atoms);
  buildLegend(atoms);
  applyMode();
  labelGroup.visible = showLabels;

  updateHUD();
  fitCamera(atoms);
}

function fitCamera(atoms) {
  let R2 = 0;
  atoms.forEach(a => { R2 = Math.max(R2, a.pos[0] * a.pos[0] + a.pos[1] * a.pos[1] + a.pos[2] * a.pos[2]); });
  const R = Math.sqrt(R2) + 1.5;
  const d = Math.max(R * 2.1, 6);
  camera.position.set(d * 0.75, d * 0.55, d * 0.75);
  controls.target.set(0, 0, 0);
  controls.minDistance = d * 0.25;
  controls.maxDistance = d * 6;
  controls.update();
}

function applyMode() {
  atomMeshes.forEach(m => {
    const r = atomRadius(m.userData.el);
    m.scale.setScalar(r);
    const lbl = labelGroup.children.find(c => c.userData && c.userData.idx === m.userData.idx);
    if (lbl) lbl.position.set(m.position.x, m.position.y + r + 0.35, m.position.z);
  });
  bondGroup.visible = (currentMode === 'stick');
}

function updateHUD() {
  $('current-struct').textContent = currentStruct.name;
  $('current-formula').textContent = currentStruct.formula + ' · ' + currentStruct.category + ' · ' + currentStruct.desc;
}

function buildLegend(atoms) {
  const seen = [];
  atoms.forEach(a => { if (seen.indexOf(a.el) < 0) seen.push(a.el); });
  legendEl.innerHTML = seen.map(el => {
    const e = ELEMENTS[el];
    return '<span class="legend-item"><i style="background:' + e.color + '"></i>' + e.name + '</span>';
  }).join('');
}

/* ---------- 坐标系（选点建系） ---------- */
function startCoordEditing() {
  if (coordState) { cancelCoordEditing(); return; }
  if (!currentStruct) { toast('请先加载一个结构'); return; }
  coordState = { step: 1, origin: null, xAxis: null };
  clearGroup(previewGroup);
  updateCoordHint();
  $('btn-add-coord').classList.add('active');
}

function cancelCoordEditing() {
  coordState = null;
  clearGroup(previewGroup);
  updateCoordHint();
  $('btn-add-coord').classList.remove('active');
}

function updateCoordHint() {
  const el = $('coord-hint');
  const el2 = $('coord-hint2');
  if (!coordState) {
    el.classList.add('hidden');
    el2.textContent = '点击「添加坐标系」后，依次点击：原点原子 → x 轴方向原子 → y 轴方向原子。';
    return;
  }
  let msg = '';
  if (coordState.step === 1) msg = '请点击一个原子作为原点 O';
  else if (coordState.step === 2) msg = '请点击一个原子确定 +x 轴方向';
  else msg = '请点击一个原子确定 +y 轴方向（勿与原点、x 点共线）';
  el.textContent = msg;
  el.classList.remove('hidden');
  el2.textContent = msg;
}

function onAtomPicked(mesh) {
  if (!coordState) return;
  const p = mesh.position.clone();
  if (coordState.step === 1) {
    coordState.origin = p.clone();
    coordState.step = 2;
    clearGroup(previewGroup);
    const mk = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    mk.position.copy(p);
    previewGroup.add(mk);
    updateCoordHint();
  } else if (coordState.step === 2) {
    const dir = p.clone().sub(coordState.origin);
    if (dir.lengthSq() < 1e-6) { toast('请选择与原点不同的原子'); return; }
    coordState.xAxis = dir.normalize();
    coordState.step = 3;
    clearGroup(previewGroup);
    const mk = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    mk.position.copy(coordState.origin);
    previewGroup.add(mk);
    previewGroup.add(new THREE.ArrowHelper(coordState.xAxis, coordState.origin, axisLength, 0xef4444, axisLength * 0.25, axisLength * 0.08));
    updateCoordHint();
  } else if (coordState.step === 3) {
    const raw = p.clone().sub(coordState.origin);
    const dot = raw.dot(coordState.xAxis);
    const y = raw.clone().sub(coordState.xAxis.clone().multiplyScalar(dot));
    if (y.lengthSq() < 1e-6) { toast('三点共线，无法确定平面，请重新选择 y 轴原子'); return; }
    y.normalize();
    finishCoordinateSystem(coordState.origin, coordState.xAxis, y);
    cancelCoordEditing();
  }
}

function finishCoordinateSystem(origin, xAxis, yAxis) {
  clearCoordSystem();
  const z = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const len = axisLength;
  const mk = (dir, colorHex, label) => {
    coordGroup.add(new THREE.ArrowHelper(dir, origin, len, colorHex, len * 0.22, len * 0.08));
    const tip = origin.clone().add(dir.clone().multiplyScalar(len * 1.12));
    const sp = makeTextSprite(label, '#' + colorHex.toString(16).padStart(6, '0'));
    sp.position.copy(tip);
    sp.scale.set(0.5, 0.5, 1);
    coordGroup.add(sp);
  };
  mk(xAxis, 0xef4444, 'x');
  mk(yAxis, 0x22c55e, 'y');
  mk(z, 0x3b82f6, 'z');
  const om = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 20), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  om.position.copy(origin);
  coordGroup.add(om);
  $('btn-del-coord').disabled = false;
  toast('已建立坐标系（x 红 · y 绿 · z 蓝）');
}

function clearCoordSystem() {
  clearGroup(coordGroup);
  $('btn-del-coord').disabled = true;
}

/* ---------- 拾取 / 悬浮 ---------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let hovered = null;

function pick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(atomMeshes, false);
  return hits.length ? hits[0] : null;
}

function setHover(mesh) {
  if (hovered === mesh) return;
  if (hovered) hovered.material.emissive.setHex(0x000000);
  hovered = mesh;
  if (mesh) mesh.material.emissive.setHex(0x666666);
}

function atomTooltip(mesh) {
  const e = ELEMENTS[mesh.userData.el] || ELEMENTS.M;
  return coordState ? (e.name + ' — 点击选择') : e.name;
}

function showTooltip(x, y, text) {
  const t = $('tooltip');
  t.textContent = text;
  t.style.left = (x + 12) + 'px';
  t.style.top = (y + 12) + 'px';
  t.classList.remove('hidden');
}
function hideTooltip() { $('tooltip').classList.add('hidden'); }

function bindPointer() {
  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', e => {
    const hit = pick(e);
    if (hit) {
      setHover(hit.object);
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, atomTooltip(hit.object));
    } else {
      setHover(null);
      canvas.style.cursor = coordState ? 'crosshair' : 'grab';
      hideTooltip();
    }
  });
  canvas.addEventListener('click', e => {
    if (!coordState) return;
    const hit = pick(e);
    if (hit) { onAtomPicked(hit.object); hideTooltip(); }
  });
}

/* ---------- 相机 / 上传 ---------- */
function isCameraUsable() {
  return window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
}

async function openCamera() {
  const err = $('camera-error');
  err.classList.add('hidden');
  cameraModal.classList.remove('hidden');
  if (!window.isSecureContext) {
    showCameraError('当前页面不是安全上下文（手机相机必须 HTTPS 或 localhost）。请将网站部署到支持 HTTPS 的地址（如 GitHub Pages / Vercel），或改用「上传图片」。');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showCameraError('当前浏览器不支持相机 API，请改用「上传图片」。');
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
    cameraVideo.srcObject = cameraStream;
    await cameraVideo.play();
  } catch (e) {
    showCameraError('无法打开相机：' + (e && e.message ? e.message : e) + '。可改用「上传图片」。');
  }
}

function showCameraError(msg) {
  const err = $('camera-error');
  err.textContent = msg;
  err.classList.remove('hidden');
}

function closeCamera() {
  if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
  cameraVideo.srcObject = null;
  cameraModal.classList.add('hidden');
}

async function switchCamera() {
  facingMode = (facingMode === 'environment') ? 'user' : 'environment';
  if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facingMode }, audio: false });
    cameraVideo.srcObject = cameraStream;
    await cameraVideo.play();
  } catch (e) { showCameraError('切换摄像头失败：' + (e && e.message ? e.message : e)); }
}

function capturePhoto() {
  if (!cameraVideo.videoWidth) { toast('相机尚未就绪，请稍候'); return; }
  const cv = document.createElement('canvas');
  cv.width = cameraVideo.videoWidth;
  cv.height = cameraVideo.videoHeight;
  cv.getContext('2d').drawImage(cameraVideo, 0, 0, cv.width, cv.height);
  const dataUrl = cv.toDataURL('image/jpeg', 0.85);
  closeCamera();
  submitImage(dataUrl);
}

function onFileChosen() {
  const f = fileInput.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => submitImage(reader.result);
  reader.readAsDataURL(f);
  fileInput.value = '';
}

function submitImage(dataUrl) {
  const wrap = $('photo-result');
  wrap.classList.remove('hidden');
  $('photo-thumb').src = dataUrl;
  const ai = $('ai-result');
  ai.classList.remove('hidden');
  const key = aiKeyEl.value.trim();
  if (!key) {
    ai.textContent = '未配置 API Key：请在下方「结构库」选择对应结构；或到「AI 识别设置」填入 Key 后重新拍照识别。';
    openLibrary();
    return;
  }
  ai.textContent = '正在识别…';
  recognize(dataUrl).then(s => {
    if (s) {
      ai.innerHTML = '识别结果：<b>' + s.name + '</b>（' + s.formula + '）';
      loadStructure(s);
      highlightLibraryCard(s.id);
      toast('已自动搭建：' + s.name);
    } else {
      ai.textContent = '未能识别，请在结构库手动选择。';
      openLibrary();
    }
  }).catch(err => {
    ai.textContent = '识别失败：' + (err && err.message ? err.message : err) + '。请在结构库手动选择。';
    openLibrary();
  });
}

/* ---------- AI 识别 ---------- */
function buildRecognitionPrompt() {
  const list = STRUCTURES.map(s => '- ' + s.id + '：' + s.name + '（' + s.formula + '）').join('\n');
  return '你是高中化学晶体结构识别助手。请判断这张图片展示的晶胞属于下面哪一种结构：\n' + list +
    '\n请只返回一个 JSON 对象，格式为 {"id":"结构id"}，不要输出其他任何内容。如果无法确定，返回 {"id":"unknown"}。';
}

async function recognize(dataUrl) {
  const provider = aiProviderEl.value;
  const key = aiKeyEl.value.trim();
  const model = aiModelEl.value.trim();
  const base = aiBaseEl.value.trim();
  const prompt = buildRecognitionPrompt();
  const text = (provider === 'gemini')
    ? await callGemini(key, model, dataUrl, prompt)
    : await callOpenAI(base, key, model, dataUrl, prompt);
  return matchStructure(text);
}

async function callGemini(key, model, dataUrl, prompt) {
  const m = model || 'gemini-2.0-flash';
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent?key=' + encodeURIComponent(key);
  const body = {
    contents: [{ parts: [
      { inlineData: { mimeType: 'image/jpeg', data: dataUrl.split(',')[1] } },
      { text: prompt },
    ] }],
  };
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('Gemini 返回 ' + r.status + '（请检查 Key 或模型名）');
  const j = await r.json();
  const c = j.candidates && j.candidates[0] && j.candidates[0].content;
  const p = c && c.parts && c.parts[0];
  return (p && p.text) || '';
}

async function callOpenAI(base, key, model, dataUrl, prompt) {
  const root = (base || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const m = model || 'gpt-4o-mini';
  const body = {
    model: m,
    messages: [{ role: 'user', content: [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url: dataUrl } },
    ] }],
  };
  const r = await fetch(root + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('接口返回 ' + r.status + '（请检查 Key / 模型 / 地址）');
  const j = await r.json();
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
}

function matchStructure(text) {
  const s = String(text || '');
  let id = null;
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); id = o.id || o.structure || o.name; } catch (e) {} }

  if (id && String(id).toLowerCase() !== 'unknown') {
    const exact = STRUCTURES.find(x => String(id).toLowerCase() === x.id);
    if (exact) return exact;
  }
  if (/无法|不能|不确定|未知|unknown/i.test(s)) return null;

  const low = s.toLowerCase();
  const kws = [
    ['nacl', ['nacl', '氯化钠', '岩盐', 'rock salt', 'halite', 'sodium chloride']],
    ['cscl', ['cscl', '氯化铯', 'cesium chloride', 'caesium chloride']],
    ['caf2', ['caf2', 'caf₂', '氟化钙', '萤石', 'fluorite', 'calcium fluoride']],
    ['zns', ['zns', '闪锌矿', '硫化锌', 'sphalerite', 'zinc blende']],
    ['diamond', ['金刚石', '钻石', 'diamond']],
    ['graphite', ['石墨', 'graphite', 'graphene']],
    ['co2', ['co2', 'co₂', '干冰', '二氧化碳', 'dry ice', 'carbon dioxide']],
    ['perovskite', ['钙钛矿', 'perovskite', 'catio3', 'catio₃']],
    ['sc', ['简单立方', 'simple cubic']],
    ['bcc', ['体心立方', 'bcc', 'body-cent', 'body cent']],
    ['fcc', ['面心立方', 'fcc', 'face-cent', 'face cent']],
    ['hcp', ['六方', 'hcp', 'hexagonal']],
  ];
  for (const [sid, arr] of kws) {
    if (arr.some(k => low.indexOf(k) >= 0)) return STRUCTURES.find(x => x.id === sid);
  }
  if (id) {
    const found = STRUCTURES.find(x => String(id).toLowerCase().indexOf(x.id) >= 0 || x.name.indexOf(String(id)) >= 0);
    if (found) return found;
  }
  return null;
}

/* ---------- 面板 / 结构库 ---------- */
function setPanelOpen(open) {
  panelEl.classList.toggle('open', open);
  backdropEl.classList.toggle('show', open);
}
function closePanelOnMobile() { if (window.innerWidth <= 840) setPanelOpen(false); }
function openLibrary() { setPanelOpen(true); $('sec-library').scrollIntoView({ behavior: 'smooth', block: 'start' }); }

function buildLibrary() {
  libraryEl.innerHTML = STRUCTURES.map(s =>
    '<button class="lib-card" data-id="' + s.id + '">' +
      '<div class="lib-name">' + s.name + '</div>' +
      '<div class="lib-formula">' + s.formula + '</div>' +
      '<div class="lib-cat">' + s.category + '</div>' +
    '</button>'
  ).join('');
}

function highlightLibraryCard(id) {
  libraryEl.querySelectorAll('.lib-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
}

/* ---------- 设置持久化 ---------- */
function saveSettings() {
  try {
    localStorage.setItem('cellSettings', JSON.stringify({
      provider: aiProviderEl.value, key: aiKeyEl.value, model: aiModelEl.value, base: aiBaseEl.value,
    }));
  } catch (e) {}
}
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('cellSettings') || '{}');
    if (s.provider) aiProviderEl.value = s.provider;
    if (s.key) aiKeyEl.value = s.key;
    if (s.model) aiModelEl.value = s.model;
    if (s.base) aiBaseEl.value = s.base;
  } catch (e) {}
  updateAiFields();
}
function updateAiFields() {
  aiBaseEl.closest('.field').style.display = (aiProviderEl.value === 'openai') ? '' : 'none';
}

/* ---------- 事件绑定 ---------- */
function bindUI() {
  $('menu-btn').addEventListener('click', () => setPanelOpen(!panelEl.classList.contains('open')));
  backdropEl.addEventListener('click', () => setPanelOpen(false));

  $('btn-camera').addEventListener('click', openCamera);
  $('camera-close').addEventListener('click', closeCamera);
  $('camera-capture').addEventListener('click', capturePhoto);
  $('camera-switch').addEventListener('click', switchCamera);
  $('btn-upload').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', onFileChosen);

  libraryEl.addEventListener('click', e => {
    const card = e.target.closest('.lib-card');
    if (!card) return;
    const s = STRUCTURES.find(x => x.id === card.dataset.id);
    if (s) { loadStructure(s); highlightLibraryCard(s.id); closePanelOnMobile(); }
  });

  modelModeEl.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    currentMode = b.dataset.mode;
    modelModeEl.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    applyMode();
  });

  atomSizeEl.addEventListener('input', () => {
    atomSize = parseFloat(atomSizeEl.value);
    atomSizeVal.textContent = atomSize.toFixed(2);
    applyMode();
  });
  axisLenEl.addEventListener('input', () => {
    axisLength = parseFloat(axisLenEl.value);
    axisLenVal.textContent = axisLength.toFixed(1);
  });

  showFrameEl.addEventListener('change', () => { showFrame = showFrameEl.checked; frameGroup.visible = showFrame; });
  showLabelsEl.addEventListener('change', () => { showLabels = showLabelsEl.checked; labelGroup.visible = showLabels; });
  showLegendEl.addEventListener('change', () => { showLegend = showLegendEl.checked; legendEl.classList.toggle('hidden', !showLegend); });

  $('btn-add-coord').addEventListener('click', startCoordEditing);
  $('btn-del-coord').addEventListener('click', clearCoordSystem);
  $('reset-view').addEventListener('click', () => { if (currentStruct) fitCamera(currentAtoms); });

  aiProviderEl.addEventListener('change', () => { updateAiFields(); saveSettings(); });
  [aiKeyEl, aiModelEl, aiBaseEl].forEach(el => el.addEventListener('change', saveSettings));

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (coordState) cancelCoordEditing();
      else if (!cameraModal.classList.contains('hidden')) closeCamera();
    }
  });
}

/* ---------- 启动 ---------- */
function init() {
  showFrame = showFrameEl.checked;
  showLabels = showLabelsEl.checked;
  showLegend = showLegendEl.checked;
  atomSize = parseFloat(atomSizeEl.value);
  axisLength = parseFloat(axisLenEl.value);

  buildLibrary();
  loadSettings();
  initScene();
  bindPointer();
  bindUI();

  loadStructure(STRUCTURES.find(s => s.id === 'nacl'));
  highlightLibraryCard('nacl');
}

init();
