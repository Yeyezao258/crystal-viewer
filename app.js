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
  K:  { name: '钾离子 K⁺',   zh: 'K⁺',   color: '#f97316', r: 138, ball: 0.26 },
};

/* 全部 118 种元素（原子半径 pm 为近似值；颜色按符号自动分配） */
const ELEMENT_DATA = [
  ['H','氢',53],['He','氦',31],['Li','锂',167],['Be','铍',112],['B','硼',87],['C','碳',77],['N','氮',75],['O','氧',73],['F','氟',72],['Ne','氖',38],
  ['Na','钠',190],['Mg','镁',145],['Al','铝',118],['Si','硅',111],['P','磷',98],['S','硫',88],['Cl','氯',79],['Ar','氩',71],['K','钾',243],['Ca','钙',194],
  ['Sc','钪',184],['Ti','钛',176],['V','钒',171],['Cr','铬',166],['Mn','锰',161],['Fe','铁',156],['Co','钴',152],['Ni','镍',149],['Cu','铜',145],['Zn','锌',142],
  ['Ga','镓',136],['Ge','锗',125],['As','砷',114],['Se','硒',103],['Br','溴',94],['Kr','氪',88],['Rb','铷',265],['Sr','锶',219],['Y','钇',212],['Zr','锆',206],
  ['Nb','铌',198],['Mo','钼',190],['Tc','锝',183],['Ru','钌',178],['Rh','铑',173],['Pd','钯',169],['Ag','银',165],['Cd','镉',161],['In','铟',156],['Sn','锡',145],
  ['Sb','锑',133],['Te','碲',123],['I','碘',115],['Xe','氙',108],['Cs','铯',298],['Ba','钡',253],['La','镧',226],['Ce','铈',210],['Pr','镨',247],['Nd','钕',206],
  ['Pm','钷',205],['Sm','钐',238],['Eu','铕',231],['Gd','钆',233],['Tb','铽',225],['Dy','镝',228],['Ho','钬',226],['Er','铒',226],['Tm','铥',222],['Yb','镱',222],
  ['Lu','镥',217],['Hf','铪',208],['Ta','钽',200],['W','钨',193],['Re','铼',188],['Os','锇',185],['Ir','铱',180],['Pt','铂',177],['Au','金',174],['Hg','汞',171],
  ['Tl','铊',156],['Pb','铅',154],['Bi','铋',143],['Po','钋',135],['At','砹',127],['Rn','氡',120],['Fr','钫',348],['Ra','镭',215],['Ac','锕',195],['Th','钍',180],
  ['Pa','镤',180],['U','铀',175],['Np','镎',175],['Pu','钚',175],['Am','镅',175],['Cm','锔',176],['Bk','锫',176],['Cf','锎',176],['Es','锿',176],['Fm','镄',176],
  ['Md','钔',176],['No','锘',176],['Lr','铹',176],['Rf','Rf',157],['Db','Db',149],['Sg','Sg',143],['Bh','Bh',141],['Hs','Hs',134],['Mt','Mt',129],['Ds','Ds',128],
  ['Rg','Rg',121],['Cn','Cn',122],['Nh','Nh',136],['Fl','Fl',143],['Mc','Mc',162],['Lv','Lv',175],['Ts','Ts',165],['Og','Og',157],
];

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  const to = v => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

ELEMENT_DATA.forEach(([sym, zhName, r], i) => {
  if (ELEMENTS[sym]) return;
  ELEMENTS[sym] = {
    name: zhName === sym ? sym : zhName + ' ' + sym,
    zh: sym,
    color: hslToHex((i * 137.508) % 360, 64, 52),
    r,
    ball: 0.26,
  };
});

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
  return fracList.map(f => ({ el, pos: cubic(f), frac: f.slice() }));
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
    basis.forEach(b => atoms.push({ el: 'C', frac: [u + b[0], v + b[1], b[2]], pos: hexCart(a, c, u + b[0], v + b[1], b[2]) }));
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
      atoms.push({ el, frac: [u + b[0], v + b[1], w + b[2]], pos: hexCart(a, c, u + b[0], v + b[1], w + b[2]) });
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
    atoms.push({ el: 'C', frac: s.slice(), pos: cubic(s) });
    atoms.push({ el: 'O', frac: [s[0]+d[0]*off, s[1]+d[1]*off, s[2]+d[2]*off], pos: cubic([s[0]+d[0]*off, s[1]+d[1]*off, s[2]+d[2]*off]) });
    atoms.push({ el: 'O', frac: [s[0]-d[0]*off, s[1]-d[1]*off, s[2]-d[2]*off], pos: cubic([s[0]-d[0]*off, s[1]-d[1]*off, s[2]-d[2]*off]) });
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
  { id: 'kcaf3', name: '钾钙氟（KCaF₃，钙钛矿型）', formula: 'KCaF₃', category: '离子晶体', desc: 'K⁺ 顶点，Ca²⁺ 体心，F⁻ 面心', frame: 'cubic', scale: 4/440, build() { return atomsFrom('K', CORNERS).concat(atomsFrom('Ca', [[0.5,0.5,0.5]])).concat(atomsFrom('F', FACES)); } },
  { id: 'graphite', name: '石墨', formula: 'C', category: '混合型晶体', desc: '层状六方结构，层内共价键、层间范德华力', frame: 'hex', scale: 2.0/246, build: buildGraphite },
  { id: 'hcp', name: '六方最密堆积', formula: 'HCP', category: '金属晶体', desc: 'AB 两层最密堆积，配位数 12', frame: 'hex', scale: 1.6/250, build: buildHCP },
];
if (window.CrystalProps && Array.isArray(window.CrystalProps.extraStructures)) {
  STRUCTURES.push(...window.CrystalProps.extraStructures);
}

/* ---------- 状态 ---------- */
let scene, camera, renderer, controls;
let modelGroup, bondGroup, frameGroup, labelGroup, coordGroup, previewGroup, selectGroup, glowGroup;
let atomMeshes = [];
let currentAtoms = [];
let currentStruct = null;
let currentMode = 'stick';
let currentStyle = 'classic';
let atomSize = 1.0;
let axisLength = 4.5;
let showLabels = false;
let showFrame = true;
let showLegend = true;
let coordState = null;   // { step, origin, xAxis }
let coordSystem = null;  // { origin, xAxis, yAxis, zAxis } 建系后用于读取坐标
let selectedAtom = null;
let cameraStream = null;
let facingMode = 'environment';
let frameMat = null;
let bondMat = null;
let glowTexture = null;
let glowSprites = [];
let sparkleGroup = null;
let sparkleSprites = [];
let sparkleTexture = null;
let spatialGroup = null;
let coordLabelGroup = null;
let coordPointGroup = null;
let showSpatial = true;
let hoverRing = null;
let usePixelation = false;
let pixelRT = null, pixelScene = null, pixelCam = null;
let cameraAnim = null;
let editorOpen = false;
let editorAtoms = [];      // [{ el, frac: [x,y,z] }]
let editorSelectedIdx = -1;
let editorPickMode = false;
let editorAutoOpen = true;
let editorSnapshot = null; // 打开编辑器前的结构，用于「还原并关闭」

/* ---------- 视觉风格 ---------- */
const PIXEL_SCALE = 4;
const STYLES = {
  classic: { name: '经典', bg: '#eef2f7', frame: 0x94a3b8, bond: 0x9aa4b2 },
  toon:    { name: '卡通', bg: '#eaf4ff', frame: 0x7c8aa0, bond: 0x8a94a6 },
  pixel:   { name: '像素游戏', bg: '#d9d4cb', frame: 0x3b4252, bond: 0x4b5563 },
  neon:    { name: '霓虹赛博', bg: '#08080f', frame: 0x37404f, bond: 0x22d3ee },
};
/* 像素风格限色宝石调色板（每类原子的主色） */
const PIXEL_COLORS = {
  M: '#a9b8e8', M2: '#f2b880', Na: '#a78bfa', Cl: '#4ade80', Cs: '#fbbf24',
  Ca: '#34d399', F: '#bef264', Zn: '#94a3b8', S: '#fde047', C: '#64748b', K: '#fb923c',
  O: '#f87171', Si: '#f59e0b', Ti: '#cbd5e1',
};
const sphereGeo = new THREE.SphereGeometry(1, 36, 36);
const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
const gemGeo = new THREE.IcosahedronGeometry(1, 1);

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
const showSpatialEl = $('show-spatial');
const axisLenEl = $('axis-len');
const axisLenVal = $('axis-len-val');
const fileInput = $('file-input');
const cameraModal = $('camera-modal');
const cameraVideo = $('camera-video');

/* ---------- 通用工具 ---------- */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* 弹簧动画：response 为响应时间（秒），damping 为阻尼比（1 = 无过冲） */
class Spring {
  constructor(value, opts = {}) {
    this.value = value;
    this.target = opts.target !== undefined ? opts.target : value;
    this.velocity = opts.velocity || 0;
    this.damping = opts.damping !== undefined ? opts.damping : 1;
    this.response = opts.response !== undefined ? opts.response : 0.35;
    this.epsilon = opts.epsilon !== undefined ? opts.epsilon : 0.002;
    this.onUpdate = opts.onUpdate || null;
    this.onRest = opts.onRest || null;
    this._raf = 0;
    this._last = 0;
    this._tick = this._tick.bind(this);
  }
  setTarget(target, velocity) {
    this.target = target;
    if (velocity !== undefined) this.velocity = velocity;
    if (!this._raf) {
      this._last = performance.now();
      this._raf = requestAnimationFrame(this._tick);
    }
  }
  stop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }
  _tick(now) {
    const dt = Math.min((now - this._last) / 1000, 0.032);
    this._last = now;
    this._step(dt);
    if (this.onUpdate) this.onUpdate(this.value);
    if (Math.abs(this.velocity) < this.epsilon && Math.abs(this.target - this.value) < this.epsilon) {
      this.value = this.target;
      this.velocity = 0;
      if (this.onUpdate) this.onUpdate(this.value);
      this._raf = 0;
      if (this.onRest) this.onRest();
      return;
    }
    this._raf = requestAnimationFrame(this._tick);
  }
  _step(dt) {
    const omega = (2 * Math.PI) / Math.max(0.05, this.response);
    const k = omega * omega;
    const c = 2 * this.damping * omega;
    const steps = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = -k * (this.value - this.target) - c * this.velocity;
      this.velocity += a * h;
      this.value += this.velocity * h;
    }
  }
}

/* 动量投射与边界橡皮筋（像素/秒 -> 终点像素） */
function projectMomentum(velocity, decelerationRate = 0.998) {
  return (velocity / 1000) * decelerationRate / (1 - decelerationRate);
}
function rubberband(overshoot, dimension, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}
function haptic(ms) {
  if (navigator.vibrate && !prefersReducedMotion.matches) {
    try { navigator.vibrate(ms); } catch (e) {}
  }
}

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
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

function makeTextSprite(text, color) {
  const cv = document.createElement('canvas');
  const pixel = (currentStyle === 'pixel');
  cv.width = cv.height = pixel ? 64 : 128;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.font = pixel ? 'bold 26px "Courier New", monospace' : 'bold 72px "Microsoft YaHei", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const c = cv.width / 2;
  ctx.fillText(text, c, c);
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
  tex.magFilter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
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

/* ---------- 材质 / 风格 ---------- */
function makeToonGradient() {
  if (makeToonGradient._t) return makeToonGradient._t;
  const cv = document.createElement('canvas');
  cv.width = 5; cv.height = 1;
  const ctx = cv.getContext('2d');
  ['#3b4252', '#6b7280', '#9aa3b2', '#cbd5e1', '#ffffff'].forEach((c, i) => {
    ctx.fillStyle = c; ctx.fillRect(i, 0, 1, 1);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  makeToonGradient._t = tex;
  return tex;
}

function makeGlowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

function pixelColor(el) {
  const e = ELEMENTS[el] || ELEMENTS.M;
  return PIXEL_COLORS[el] || e.color;
}

function pixelOutlineColor(el) {
  return new THREE.Color(pixelColor(el)).multiplyScalar(0.28);
}

function makeSparkleTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 4, 4, 24);
  ctx.fillRect(4, 14, 24, 4);
  ctx.fillRect(12, 12, 8, 8);
  ctx.fillRect(9, 9, 3, 3);
  ctx.fillRect(20, 9, 3, 3);
  ctx.fillRect(9, 20, 3, 3);
  ctx.fillRect(20, 20, 3, 3);
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function buildSparkles(atoms) {
  if (!sparkleGroup) return;
  clearGroup(sparkleGroup);
  sparkleSprites = [];
  if (!sparkleTexture) sparkleTexture = makeSparkleTexture();
  atoms.forEach((a, i) => {
    if (i % 5 !== 0 && i !== atoms.length - 1) return;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sparkleTexture, color: 0xffffff, transparent: true,
      depthWrite: false, depthTest: false, opacity: 0.95,
    }));
    const r = atomRadius(a.el);
    sp.position.set(a.pos[0] + r * 0.45, a.pos[1] + r * 0.55, a.pos[2] + r * 0.45);
    sp.scale.setScalar(Math.max(0.35, r * 2.2));
    sp.userData.idx = i;
    sparkleGroup.add(sp);
    sparkleSprites.push(sp);
  });
  sparkleGroup.visible = (currentStyle === 'pixel');
}

function updatePixelOutlines() {
  atomMeshes.forEach(m => {
    const el = m.userData.el;
    if (currentStyle === 'pixel') {
      let o = m.userData.outline;
      if (!o) {
        o = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: pixelOutlineColor(el), side: THREE.BackSide }));
        o.scale.setScalar(1.06);
        m.add(o);
        m.userData.outline = o;
      } else {
        o.geometry = m.geometry;
        o.material.color.copy(pixelOutlineColor(el));
      }
    } else if (m.userData.outline) {
      m.remove(m.userData.outline);
      m.userData.outline.material.dispose();
      m.userData.outline = null;
    }
  });
}

function makeAtomMaterial(el) {
  const e = ELEMENTS[el] || ELEMENTS.M;
  const color = e.color;
  switch (currentStyle) {
    case 'toon':
      return new THREE.MeshToonMaterial({ color, gradientMap: makeToonGradient() });
    case 'pixel':
      return new THREE.MeshPhongMaterial({ color: pixelColor(el), flatShading: true, shininess: 15, specular: 0x8899aa });
    case 'neon':
      return new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.9), roughness: 0.35, metalness: 0.15 });
    case 'classic':
    default:
      return new THREE.MeshPhongMaterial({ color, shininess: e.metal ? 90 : 30, specular: e.metal ? 0x555555 : 0x111111 });
  }
}

function makeBondMaterial() {
  const cfg = STYLES[currentStyle];
  if (currentStyle === 'neon') {
    return new THREE.MeshStandardMaterial({ color: cfg.bond, emissive: new THREE.Color(cfg.bond).multiplyScalar(0.8), roughness: 0.4 });
  }
  if (currentStyle === 'pixel') {
    return new THREE.MeshLambertMaterial({ color: cfg.bond, flatShading: true });
  }
  if (currentStyle === 'toon') {
    return new THREE.MeshLambertMaterial({ color: cfg.bond });
  }
  return new THREE.MeshPhongMaterial({ color: cfg.bond, shininess: 20 });
}

function buildGlow(atoms) {
  clearGroup(glowGroup);
  glowSprites = [];
  if (!glowTexture) glowTexture = makeGlowTexture();
  atoms.forEach((a, i) => {
    const e = ELEMENTS[a.el] || ELEMENTS.M;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color: e.color, blending: THREE.AdditiveBlending,
      depthWrite: false, transparent: true, opacity: 0.7,
    }));
    sp.position.set(a.pos[0], a.pos[1], a.pos[2]);
    sp.userData.idx = i;
    glowGroup.add(sp);
    glowSprites.push(sp);
  });
  glowGroup.visible = (currentStyle === 'neon');
}

function applyEnvironment() {
  const cfg = STYLES[currentStyle];
  scene.background = new THREE.Color(cfg.bg);
  if (frameMat) frameMat.color.setHex(cfg.frame);
  glowGroup.visible = (currentStyle === 'neon');
  if (sparkleGroup) sparkleGroup.visible = (currentStyle === 'pixel');
  document.body.classList.toggle('pixel-theme', currentStyle === 'pixel');
  setPixelation(currentStyle === 'pixel');
}

function applyStyle(style) {
  currentStyle = style;
  atomMeshes.forEach(m => {
    if (m.material) m.material.dispose();
    m.material = makeAtomMaterial(m.userData.el);
    m.geometry = (currentStyle === 'pixel') ? gemGeo : sphereGeo;
  });
  updatePixelOutlines();
  if (bondMat) bondMat.dispose();
  bondMat = makeBondMaterial();
  bondGroup.children.forEach(c => { c.material = bondMat; });
  applyEnvironment();
  applyMode();
  buildSpatialGuides();
  buildCoordLabels();
  if (coordSystem) redrawCoordAxes();
  if (coordState) drawCoordPreview();
}

function setupPixelRT() {
  if (pixelRT) pixelRT.dispose();
  if (pixelScene) {
    pixelScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  const stage = $('stage');
  const w = Math.max(8, Math.floor(stage.clientWidth / PIXEL_SCALE));
  const h = Math.max(8, Math.floor(stage.clientHeight / PIXEL_SCALE));
  pixelRT = new THREE.WebGLRenderTarget(w, h);
  pixelRT.texture.minFilter = THREE.NearestFilter;
  pixelRT.texture.magFilter = THREE.NearestFilter;
  pixelScene = new THREE.Scene();
  pixelCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: pixelRT.texture }));
  pixelScene.add(quad);
}

function setPixelation(on) {
  usePixelation = on;
  if (on && !pixelRT) setupPixelRT();
}

/* ---------- 坐标格式化 ---------- */
function formatFrac(v) {
  const eps = 0.015;
  const nice = [[0, '0'], [1, '1'], [1/2, '½'], [1/3, '⅓'], [2/3, '⅔'], [1/4, '¼'], [3/4, '¾'], [1/6, '⅙'], [5/6, '⅚']];
  for (const [num, sym] of nice) if (Math.abs(v - num) < eps) return sym;
  return (Math.round(v * 100) / 100).toFixed(2);
}

/* ---------- 场景 ---------- */
function initScene() {
  const stage = $('stage');
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, preserveDrawingBuffer: true });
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
  controls.addEventListener('start', stopCameraAnim);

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
  selectGroup = new THREE.Group();
  glowGroup = new THREE.Group();
  sparkleGroup = new THREE.Group();
  spatialGroup = new THREE.Group();
  coordLabelGroup = new THREE.Group();
  coordPointGroup = new THREE.Group();
  scene.add(modelGroup, bondGroup, frameGroup, labelGroup, coordGroup, previewGroup, selectGroup, glowGroup, sparkleGroup, spatialGroup, coordLabelGroup, coordPointGroup);

  window.addEventListener('resize', onResize);
  animate();
}

function onResize() {
  const stage = $('stage');
  const w = stage.clientWidth, h = stage.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (pixelRT) setupPixelRT();
  if (mobileQuery.matches && !sheetDrag) applySheetProgress(sheetProgress);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  if (usePixelation && pixelRT) {
    renderer.setRenderTarget(pixelRT);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(pixelScene, pixelCam);
  } else {
    renderer.render(scene, camera);
  }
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
  frameMat = new THREE.LineBasicMaterial({ color: STYLES[currentStyle].frame });
  frameGroup.add(new THREE.LineSegments(geo, frameMat));
  frameGroup.visible = showFrame;
}

function loadStructure(struct, keepCamera) {
  currentStruct = struct;
  cancelCoordEditing();
  clearCoordSystem();
  clearAtomInfo();

  const atoms = struct.build();
  centerAtoms(atoms);
  currentAtoms = atoms;

  clearGroup(modelGroup);
  clearGroup(bondGroup);
  clearGroup(labelGroup);
  atomMeshes = [];

  const atomGeo = (currentStyle === 'pixel') ? gemGeo : sphereGeo;
  atoms.forEach((a, i) => {
    const e = ELEMENTS[a.el] || ELEMENTS.M;
    const mesh = new THREE.Mesh(atomGeo, makeAtomMaterial(a.el));
    mesh.position.set(a.pos[0], a.pos[1], a.pos[2]);
    mesh.userData = { el: a.el, idx: i, frac: a.frac };
    modelGroup.add(mesh);
    atomMeshes.push(mesh);

    const sp = makeTextSprite(e.zh, e.color);
    sp.position.set(a.pos[0], a.pos[1], a.pos[2] + atomRadius(a.el) + 0.35);
    sp.userData.idx = i;
    labelGroup.add(sp);
  });
  updatePixelOutlines();

  const bonds = computeBonds(atoms);
  bondMat = makeBondMaterial();
  bonds.forEach(([i, j]) => bondGroup.add(makeCylinder(atoms[i].pos, atoms[j].pos, 0.07, bondMat)));

  buildGlow(atoms);
  buildSparkles(atoms);
  buildFrame(struct, atoms);
  buildSpatialGuides();
  buildLegend(atoms);
  applyEnvironment();
  applyMode();
  labelGroup.visible = showLabels;

  updateHUD();
  if (!keepCamera) fitCamera(atoms);
}

function stopCameraAnim() {
  if (cameraAnim) {
    cameraAnim.forEach(s => s.stop());
    cameraAnim = null;
  }
}

function cameraFitRadius(atoms) {
  let R2 = 0;
  atoms.forEach(a => { R2 = Math.max(R2, a.pos[0] * a.pos[0] + a.pos[1] * a.pos[1] + a.pos[2] * a.pos[2]); });
  if (coordSystem) {
    const reach = axisLength + 0.9;
    [coordSystem.xAxis, coordSystem.yAxis, coordSystem.zAxis].forEach(ax => {
      const p = coordSystem.origin.clone().addScaledVector(ax, reach);
      R2 = Math.max(R2, p.lengthSq());
      const q = coordSystem.origin.clone().addScaledVector(ax, -reach * 0.3);
      R2 = Math.max(R2, q.lengthSq());
    });
  }
  return Math.sqrt(R2) + 1.5;
}

function fitCamera(atoms, animate) {
  const R = cameraFitRadius(atoms);
  const d = Math.max(R * 2.1, 6);
  controls.minDistance = d * 0.25;
  controls.maxDistance = d * 6;
  stopCameraAnim();
  const px = d * 0.75, py = d * 0.55, pz = d * 0.75;
  if (!animate || prefersReducedMotion.matches) {
    camera.position.set(px, py, pz);
    controls.target.set(0, 0, 0);
    controls.update();
    return;
  }
  const from = camera.position.clone();
  const fromT = controls.target.clone();
  const mk = (start, to, set) => {
    const s = new Spring(start, { damping: 1, response: 0.4, epsilon: 0.001, onUpdate: set });
    s.setTarget(to);
    return s;
  };
  cameraAnim = [
    mk(from.x, px, v => { camera.position.x = v; }),
    mk(from.y, py, v => { camera.position.y = v; }),
    mk(from.z, pz, v => { camera.position.z = v; }),
    mk(fromT.x, 0, v => { controls.target.x = v; }),
    mk(fromT.y, 0, v => { controls.target.y = v; }),
    mk(fromT.z, 0, v => { controls.target.z = v; }),
  ];
}

function ensureAxesVisible() {
  if (!coordSystem) return;
  const R = cameraFitRadius(currentAtoms);
  const need = Math.max(R * 2.1, 6);
  const target = controls.target.clone();
  const dir = camera.position.clone().sub(target);
  const cur = dir.length();
  if (cur >= need * 0.98) return;
  dir.normalize();
  stopCameraAnim();
  const apply = s => camera.position.copy(target).addScaledVector(dir, s);
  const sp = new Spring(cur, {
    damping: 1, response: 0.38, epsilon: 0.001,
    onUpdate: apply,
  });
  if (prefersReducedMotion.matches) { apply(need); return; }
  sp.setTarget(need);
  cameraAnim = [sp];
}

function applyMode() {
  atomMeshes.forEach(m => {
    const r = atomRadius(m.userData.el);
    const isCube = (m.geometry === cubeGeo);
    m.scale.setScalar(isCube ? r * 2 : r);
    const lbl = labelGroup.children.find(c => c.userData && c.userData.idx === m.userData.idx);
    if (lbl) lbl.position.set(m.position.x, m.position.y + r + 0.35, m.position.z);
  });
  glowSprites.forEach(sp => {
    const r = atomRadius(atomMeshes[sp.userData.idx].userData.el);
    sp.scale.setScalar(r * 5);
  });
  sparkleSprites.forEach(sp => {
    const mesh = atomMeshes[sp.userData.idx];
    if (!mesh) return;
    const r = atomRadius(mesh.userData.el);
    sp.position.set(mesh.position.x + r * 0.45, mesh.position.y + r * 0.55, mesh.position.z + r * 0.45);
    sp.scale.setScalar(Math.max(0.35, r * 2.2));
  });
  if (coordLabelGroup) {
    coordLabelGroup.children.forEach(sp => {
      const m = atomMeshes[sp.userData.idx];
      if (!m) return;
      const r = atomRadius(m.userData.el);
      sp.position.set(m.position.x, m.position.y - r - 0.32, m.position.z);
    });
  }
  bondGroup.visible = (currentMode === 'stick');
  if (coordSystem) redrawCoordAxes();
  if (coordState) drawCoordPreview();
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
const AXIS_COLORS = { x: 0xef4444, y: 0x22c55e, z: 0x3b82f6 };

function makeAxisLabelSprite(text, color) {
  const pixel = (currentStyle === 'pixel');
  const size = pixel ? 64 : 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const c = size / 2;
  const r = size * 0.40;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = size * 0.055;
  ctx.strokeStyle = 'rgba(15,23,42,0.78)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, r * 0.78, Math.PI * 1.08, Math.PI * 1.72);
  ctx.lineWidth = size * 0.04;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = (pixel ? 'bold 34px' : 'bold 68px') + ' "Microsoft YaHei", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c, c + size * 0.02);
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
  tex.magFilter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.58, 0.58, 1);
  return sp;
}

function drawAxisArrow(group, origin, dir, len, colorHex, label, startOff, opacity) {
  const alpha = opacity === undefined ? 1 : opacity;
  const color = new THREE.Color(colorHex);
  const headLen = Math.min(Math.max(len * 0.075, 0.24), 0.5);
  const headRadius = headLen * 0.42;
  const shaftRadius = Math.min(0.06, Math.max(0.022, len * 0.008));
  const tip = origin.clone().addScaledVector(dir, len);
  const shaftStart = origin.clone().addScaledVector(dir, startOff);
  const shaftLen = Math.max(0.01, len - startOff - headLen);
  const mat = new THREE.MeshPhongMaterial({
    color, shininess: 70, specular: 0xffffff,
    emissive: color.clone().multiplyScalar(0.18),
    transparent: alpha < 1, opacity: alpha,
  });
  const up = new THREE.Vector3(0, 1, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 18, 1), mat);
  shaft.position.copy(shaftStart).addScaledVector(dir, shaftLen / 2);
  shaft.quaternion.setFromUnitVectors(up, dir);
  group.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(headRadius, headLen, 24, 1), mat);
  head.position.copy(tip).addScaledVector(dir, -headLen / 2);
  head.quaternion.setFromUnitVectors(up, dir);
  group.add(head);
  const negLen = Math.min(len * 0.32, 1.3);
  const negStart = origin.clone().addScaledVector(dir, -(startOff * 0.8 + negLen));
  const negMat = new THREE.MeshPhongMaterial({
    color, transparent: true, opacity: 0.35 * alpha, depthWrite: false,
    emissive: color.clone().multiplyScalar(0.15),
  });
  const neg = new THREE.Mesh(new THREE.CylinderGeometry(shaftRadius * 0.55, shaftRadius * 0.55, negLen, 12, 1), negMat);
  neg.position.copy(negStart).addScaledVector(dir, negLen / 2);
  neg.quaternion.setFromUnitVectors(up, dir);
  group.add(neg);
  const sp = makeAxisLabelSprite(label, '#' + color.getHexString());
  sp.position.copy(origin).addScaledVector(dir, len + 0.3);
  sp.material.opacity = alpha;
  group.add(sp);
}

function addOriginMarker(group, origin) {
  const mat = new THREE.MeshPhongMaterial({ color: 0x111827, shininess: 90, specular: 0xffffff });
  const om = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 20), mat);
  om.position.copy(origin);
  group.add(om);
}

function originStartOffset(origin) {
  const originMesh = atomMeshes.find(m => m.position.distanceTo(origin) < 1e-3);
  return originMesh ? atomRadius(originMesh.userData.el) + 0.25 : 0.35;
}

function redrawCoordAxes() {
  if (!coordGroup) return;
  clearGroup(coordGroup);
  if (!coordSystem) return;
  const cs = coordSystem;
  const startOff = originStartOffset(cs.origin);
  drawAxisArrow(coordGroup, cs.origin, cs.xAxis, axisLength, AXIS_COLORS.x, 'x', startOff, 1);
  drawAxisArrow(coordGroup, cs.origin, cs.yAxis, axisLength, AXIS_COLORS.y, 'y', startOff, 1);
  drawAxisArrow(coordGroup, cs.origin, cs.zAxis, axisLength, AXIS_COLORS.z, 'z', startOff, 1);
  addOriginMarker(coordGroup, cs.origin);
}

function drawCoordPreview() {
  clearGroup(previewGroup);
  if (!coordState || !coordState.origin) return;
  const cs = coordState;
  addOriginMarker(previewGroup, cs.origin);
  if (cs.xAxis) drawAxisArrow(previewGroup, cs.origin, cs.xAxis, axisLength, AXIS_COLORS.x, 'x', cs.startOff, 0.9);
  if (cs.yAxis) drawAxisArrow(previewGroup, cs.origin, cs.yAxis, axisLength, AXIS_COLORS.y, 'y', cs.startOff, 0.9);
  if (cs.zPreview) drawAxisArrow(previewGroup, cs.origin, cs.zPreview, axisLength, AXIS_COLORS.z, 'z', cs.startOff, 0.55);
}

function startCoordEditing() {
  if (coordState) { cancelCoordEditing(); return; }
  if (!currentStruct) { toast('请先加载一个结构'); return; }
  coordState = { step: 1, origin: null, xAxis: null, yAxis: null, zPreview: null, startOff: 0.35 };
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
    el2.textContent = '点击「添加坐标系」后，依次点击：原点原子 → x 轴方向原子 → y 轴方向原子 → z 轴指向原子（可跳过）。';
    return;
  }
  let msg = '';
  if (coordState.step === 1) msg = '请点击一个原子作为原点 O';
  else if (coordState.step === 2) msg = '请点击一个原子确定 +x 轴方向';
  else if (coordState.step === 3) msg = '请点击一个原子确定 +y 轴方向（勿与原点、x 点共线）';
  else msg = '请点击一个原子确定 +z 轴指向；点击空白处或按回车则按右手定则使用默认方向';
  el.textContent = msg;
  el.classList.remove('hidden');
  el2.textContent = msg;
}

function onAtomPicked(mesh) {
  if (!coordState) return;
  const p = mesh.position.clone();
  if (coordState.step === 1) {
    coordState.origin = p.clone();
    coordState.startOff = originStartOffset(p);
    coordState.step = 2;
    drawCoordPreview();
    updateCoordHint();
  } else if (coordState.step === 2) {
    const dir = p.clone().sub(coordState.origin);
    if (dir.lengthSq() < 1e-6) { toast('请选择与原点不同的原子'); return; }
    coordState.xAxis = dir.normalize();
    coordState.step = 3;
    drawCoordPreview();
    updateCoordHint();
  } else if (coordState.step === 3) {
    const raw = p.clone().sub(coordState.origin);
    const dot = raw.dot(coordState.xAxis);
    const y = raw.clone().sub(coordState.xAxis.clone().multiplyScalar(dot));
    if (y.lengthSq() < 1e-6) { toast('三点共线，无法确定平面，请重新选择 y 轴原子'); return; }
    coordState.yAxis = y.normalize();
    coordState.zPreview = new THREE.Vector3().crossVectors(coordState.xAxis, coordState.yAxis).normalize();
    coordState.step = 4;
    drawCoordPreview();
    updateCoordHint();
  } else if (coordState.step === 4) {
    const raw = p.clone().sub(coordState.origin);
    const along = raw.dot(coordState.zPreview);
    if (Math.abs(along) < 1e-6) { toast('该原子在 x-y 平面内，无法指示 z 轴方向，请另选一个原子'); return; }
    finishCoordinateSystem(coordState.origin, coordState.xAxis, coordState.yAxis,
      coordState.zPreview.clone().multiplyScalar(along > 0 ? 1 : -1));
    cancelCoordEditing();
  }
}

function finishCoordinateSystem(origin, xAxis, yAxis, zHint) {
  clearCoordSystem();
  const z = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  if (zHint && zHint.dot(z) < 0) z.negate();
  coordSystem = { origin: origin.clone(), xAxis: xAxis.clone(), yAxis: yAxis.clone(), zAxis: z.clone() };
  redrawCoordAxes();
  ensureAxesVisible();
  $('btn-del-coord').disabled = false;
  const flipBtn = $('btn-flip-z');
  if (flipBtn) flipBtn.disabled = false;
  buildSpatialGuides();
  buildCoordLabels();
  if (selectedAtom) showAtomInfo(selectedAtom);
  haptic(10);
  toast('已建立坐标系（x 红 · y 绿 · z 蓝），点击任意原子查看坐标');
}

function flipZAxis() {
  if (!coordSystem) return;
  coordSystem.zAxis.multiplyScalar(-1).normalize();
  redrawCoordAxes();
  ensureAxesVisible();
  if (selectedAtom) showAtomInfo(selectedAtom);
  haptic(8);
  toast('已翻转 z 轴正方向');
}

function clearCoordSystem() {
  clearGroup(coordGroup);
  coordSystem = null;
  if (coordLabelGroup) clearSpatialGroup(coordLabelGroup);
  if (coordPointGroup) clearSpatialGroup(coordPointGroup);
  $('btn-del-coord').disabled = true;
  const flipBtn = $('btn-flip-z');
  if (flipBtn) flipBtn.disabled = true;
  buildSpatialGuides();
  if (selectedAtom) showAtomInfo(selectedAtom);
}

/* ---------- 坐标标签与点到坐标轴的虚线投影 ---------- */
function spatialGuideColor() {
  if (currentStyle === 'neon') return 0x7dd3fc;
  if (currentStyle === 'pixel') return 0x3b4252;
  return 0x64748b;
}

function clearSpatialGroup(g) {
  if (!g) return;
  while (g.children.length) {
    const c = g.children[0];
    g.remove(c);
    c.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}

function addDashedLine(group, from, to, color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([from.x, from.y, from.z, to.x, to.y, to.z], 3));
  const mat = new THREE.LineDashedMaterial({ color, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.95, depthTest: false });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  line.renderOrder = 5;
  group.add(line);
}

function buildSpatialGuides() {
  if (!spatialGroup) return;
  clearSpatialGroup(spatialGroup);
  updateSpatialVisibility();
}

function fmtCoordValue(v) {
  if (Math.abs(v) < 1e-9) return '0';
  const r = Math.round(v * 100) / 100;
  if (Math.abs(r - Math.round(r)) < 1e-9) return String(Math.round(r));
  return r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function makeCoordLabelSprite(text) {
  const pixel = (currentStyle === 'pixel');
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const font = pixel ? 'bold 26px "Courier New", monospace' : 'bold 26px "Courier New", "Microsoft YaHei", monospace';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 16;
  const h = 40;
  cv.width = w; cv.height = h;
  const c2 = cv.getContext('2d');
  c2.font = font;
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';
  c2.fillStyle = 'rgba(15,23,42,0.72)';
  c2.fillRect(0, 0, w, h);
  c2.fillStyle = '#f8fafc';
  c2.fillText(text, w / 2, h / 2 + 1);
  const tex = new THREE.CanvasTexture(cv);
  if (pixel) { tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter; }
  else { tex.minFilter = THREE.LinearFilter; }
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true });
  const sp = new THREE.Sprite(mat);
  const sh = 0.30;
  sp.scale.set(sh * w / h, sh, 1);
  return sp;
}

function atomCoordInSystem(pos) {
  const p = pos.clone().sub(coordSystem.origin);
  return [p.dot(coordSystem.xAxis), p.dot(coordSystem.yAxis), p.dot(coordSystem.zAxis)];
}

function buildCoordLabels() {
  if (!coordLabelGroup) return;
  clearSpatialGroup(coordLabelGroup);
  updateSpatialVisibility();
}

function buildPointProjection(mesh) {
  if (!coordPointGroup) return;
  clearSpatialGroup(coordPointGroup);
  if (!coordSystem || !mesh) { updateSpatialVisibility(); return; }
  const cs = coordSystem;
  const p = mesh.position.clone();
  const [x, y, z] = atomCoordInSystem(p);
  const specs = [
    { axis: cs.xAxis, val: x, color: 0xef4444, name: 'x' },
    { axis: cs.yAxis, val: y, color: 0x22c55e, name: 'y' },
    { axis: cs.zAxis, val: z, color: 0x3b82f6, name: 'z' },
  ];
  specs.forEach(({ axis, val, color, name }) => {
    const foot = cs.origin.clone().add(axis.clone().multiplyScalar(val));
    addDashedLine(coordPointGroup, p, foot, color);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 12),
      new THREE.MeshBasicMaterial({ color, depthTest: false })
    );
    dot.position.copy(foot);
    dot.renderOrder = 6;
    coordPointGroup.add(dot);
    const lbl = makeCoordLabelSprite(name + ' = ' + fmtCoordValue(val));
    lbl.position.copy(foot).add(axis.clone().multiplyScalar(val < 0 ? -0.5 : 0.5));
    lbl.renderOrder = 7;
    coordPointGroup.add(lbl);
  });
  updateSpatialVisibility();
}

function updateSpatialVisibility() {
  if (spatialGroup) spatialGroup.visible = showSpatial;
  if (coordLabelGroup) coordLabelGroup.visible = showSpatial && !!coordSystem && coordLabelGroup.children.length > 0;
  if (coordPointGroup) coordPointGroup.visible = showSpatial && !!coordSystem && coordPointGroup.children.length > 0;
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
  hovered = mesh;
  if (!hoverRing) {
    hoverRing = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5, depthTest: false })
    );
    scene.add(hoverRing);
  }
  if (mesh) {
    hoverRing.scale.setScalar(atomRadius(mesh.userData.el) * 1.14);
    hoverRing.position.copy(mesh.position);
    hoverRing.visible = true;
  } else {
    hoverRing.visible = false;
  }
}

function atomTooltip(mesh) {
  const e = ELEMENTS[mesh.userData.el] || ELEMENTS.M;
  if (coordState) return e.name + ' — 点击选择';
  if (coordSystem) {
    const [x, y, z] = atomCoordInSystem(mesh.position);
    return e.name + '  (' + fmtCoordValue(x) + ', ' + fmtCoordValue(y) + ', ' + fmtCoordValue(z) + ')';
  }
  return e.name;
}

function showTooltip(x, y, text) {
  const t = $('tooltip');
  t.textContent = text;
  t.style.left = (x + 12) + 'px';
  t.style.top = (y + 12) + 'px';
  t.classList.remove('hidden');
}
function hideTooltip() { $('tooltip').classList.add('hidden'); }

function markSelected(mesh) {
  clearGroup(selectGroup);
  if (!mesh) return;
  const ring = new THREE.Mesh(
    new THREE.SphereGeometry(1, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xff8c00, wireframe: true, transparent: true, opacity: 0.95, depthTest: false })
  );
  ring.scale.setScalar(atomRadius(mesh.userData.el) * 1.2);
  ring.position.copy(mesh.position);
  selectGroup.add(ring);
}

function clearAtomInfo() {
  selectedAtom = null;
  $('atom-info').classList.add('hidden');
  clearGroup(selectGroup);
  if (coordPointGroup) clearSpatialGroup(coordPointGroup);
  updateSpatialVisibility();
}

function showAtomInfo(mesh) {
  const e = ELEMENTS[mesh.userData.el] || ELEMENTS.M;
  selectedAtom = mesh;
  $('atom-info-swatch').style.background = e.color;
  $('atom-info-el').textContent = e.name;
  const f = mesh.userData.frac;
  $('atom-info-frac').textContent = f ? '(' + f.map(formatFrac).join(', ') + ')' : '—';
  const sysRow = $('atom-info-sysrow');
  if (coordSystem) {
    const p = mesh.position.clone().sub(coordSystem.origin);
    const x = p.dot(coordSystem.xAxis), y = p.dot(coordSystem.yAxis), z = p.dot(coordSystem.zAxis);
    const fmt = v => (Math.abs(v) < 1e-9 ? '0.00' : v.toFixed(2));
    $('atom-info-sys').textContent = '(' + fmt(x) + ', ' + fmt(y) + ', ' + fmt(z) + ')';
    sysRow.classList.remove('hidden');
  } else {
    sysRow.classList.add('hidden');
  }
  $('atom-info').classList.remove('hidden');
  markSelected(mesh);
  buildPointProjection(mesh);
}

function bindPointer() {
  const canvas = renderer.domElement;
  let downX = 0, downY = 0;
  canvas.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
  canvas.addEventListener('pointermove', e => {
    const hit = pick(e);
    if (editorOpen) {
      if (hit) {
        setHover(hit.object);
        canvas.style.cursor = 'pointer';
        showTooltip(e.clientX, e.clientY, '点击编辑 ' + (ELEMENTS[hit.object.userData.el] || ELEMENTS.M).name);
      } else {
        setHover(null);
        canvas.style.cursor = editorPickMode ? 'crosshair' : 'grab';
        if (editorPickMode) showTooltip(e.clientX, e.clientY, '点击此处嵌入原子');
        else hideTooltip();
      }
      return;
    }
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
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // 拖动不算点击
    if (editorOpen) {
      const hit = pick(e);
      if (hit) { editorSelectAtom(hit.object.userData.idx); hideTooltip(); }
      else if (editorPickMode) { editorAddAtomAt(editorPointFromEvent(e)); hideTooltip(); }
      else { editorSelectAtom(-1); }
      return;
    }
    if (coordState) {
      const hit = pick(e);
      if (hit) { onAtomPicked(hit.object); hideTooltip(); }
      else if (coordState.step === 4) {
        finishCoordinateSystem(coordState.origin, coordState.xAxis, coordState.yAxis, null);
        cancelCoordEditing();
      }
      return;
    }
    const hit = pick(e);
    if (hit) { showAtomInfo(hit.object); }
    else { clearAtomInfo(); }
  });
}

/* ---------- 相机 / 上传 ---------- */
let capturing = false;

function isCameraUsable() {
  return window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
}

async function openCamera() {
  capturing = false;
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
  if (capturing) return;
  if (!cameraVideo.videoWidth) { toast('相机尚未就绪，请稍候'); return; }
  capturing = true;
  const vw = cameraVideo.videoWidth, vh = cameraVideo.videoHeight;
  const sc = Math.min(1, 1280 / Math.max(vw, vh));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(vw * sc));
  cv.height = Math.max(1, Math.round(vh * sc));
  cv.getContext('2d').drawImage(cameraVideo, 0, 0, cv.width, cv.height);
  const dataUrl = cv.toDataURL('image/jpeg', 0.82);
  haptic(12);
  const flash = $('camera-flash');
  if (flash && !prefersReducedMotion.matches) {
    flash.classList.remove('flash');
    void flash.offsetWidth;
    flash.classList.add('flash');
  }
  const delay = prefersReducedMotion.matches ? 0 : 160;
  setTimeout(() => {
    capturing = false;
    closeCamera();
    submitImage(dataUrl);
  }, delay);
}

function onFileChosen() {
  const f = fileInput.files[0];
  if (!f) return;
  fileInput.value = '';
  if (f.size > 40 * 1024 * 1024) { toast('图片过大，请先截图或压缩后再上传'); return; }
  readImageCompressed(f).then(submitImage).catch(err => {
    toast('读取图片失败：' + (err && err.message ? err.message : err));
  });
}

function readImageCompressed(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('无法读取文件'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1280;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        const sc = Math.min(1, MAX / Math.max(w, h));
        w = Math.max(1, Math.round(w * sc));
        h = Math.max(1, Math.round(h * sc));
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('浏览器无法读取该图片格式，请改用 JPG/PNG 或截图上传'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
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
      ai.textContent = '识别结果：' + s.name + (s.formula ? '（' + s.formula + '）' : '') + '；已打开「自定义建模」，可继续修改元素与原子位置。';
      loadStructure(s);
      highlightLibraryCard(s.id);
      toast('已自动搭建：' + s.name);
      if (editorAutoOpen) openEditor(true);
    } else {
      ai.textContent = '未能识别，请在结构库手动选择。';
      openLibrary();
    }
  }).catch(err => {
    const rawMsg = err && err.message ? err.message : String(err || '未知错误');
    const isNet = /Failed to fetch|NetworkError|Load failed|network|fetch|超时/i.test(rawMsg);
    const extra = isNet
      ? '无法连接 AI 接口：请用系统浏览器（Safari / Chrome / Edge）打开本页，切换 Wi-Fi 或移动网络后重试。'
      : '请检查 API Key、模型名和接口地址，或刷新页面确保使用最新版本。';
    ai.textContent = '识别失败：' + rawMsg + '。' + extra + '也可直接在结构库手动选择对应结构。';
    openLibrary();
  });
}

/* ---------- AI 识别 ---------- */
function buildRecognitionPrompt() {
  const list = STRUCTURES.map(s => '- ' + s.id + '：' + s.name + '（' + s.formula + '）' + s.desc).join('\n');
  return '你是高中化学晶体结构识别助手。请根据图片中的元素符号、原子颜色/大小以及它们在晶胞中的位置（顶点、棱心、面心、体心、内部等），判断这张图片展示的晶胞。\n' +
    '如果图片右侧或旁边有图例，请先逐一读取图例中的元素符号（例如 K、Ca、F）以及它们对应的颜色/填充，再结合位置判断。\n' +
    '一、优先匹配下列结构库条目：\n' + list + '\n' +
    '如果图片中的元素与某个条目完全一致，优先返回该条目 id；如果元素不同但原子排布方式与某条目相同（属于同一种结构类型），也请返回该结构类型对应的 id。\n' +
    '二、如果结构库中没有合适条目，请返回自定义晶胞 JSON：\n' +
    '{"id":"custom","name":"结构名称","formula":"化学式","lattice":晶胞边长pm,"atoms":[{"el":"元素符号","frac":[x,y,z]}]}\n' +
    '其中 frac 为 0~1 的分数坐标（按立方晶胞，x 向右、y 向上、z 向前）；lattice 为晶胞边长（单位 pm），不确定时可省略。必须把图中画出的全部原子逐一列出——例如立方晶胞的 8 个顶点、6 个面心、12 个棱心、体心等都要分别写出来，不能只写独立原子数或只写不对称单元。元素符号使用标准写法（如 K、Ca、F），元素周期表中的任意元素都可以使用。\n' +
    '三、返回格式：只返回一个 JSON 对象，结构库匹配时格式为 {"id":"结构id"}；无法确定时返回 {"id":"unknown"}。不要输出其他任何内容。';
}

function ensureElementSymbol(raw) {
  const letters = String(raw == null ? '' : raw).replace(/[^A-Za-z]/g, '');
  if (!letters) return null;
  const sym = letters.charAt(0).toUpperCase() + letters.slice(1).toLowerCase();
  if (ELEMENTS[sym]) return sym;
  const hash = Array.from(sym).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  ELEMENTS[sym] = {
    name: sym,
    zh: sym,
    color: hslToHex((hash * 137.508) % 360, 62, 52),
    r: 120,
    ball: 0.26,
  };
  return sym;
}

function parseFracValue(v) {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^-?\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/.test(s)) {
      const p = s.split('/');
      return Number(p[0]) / Number(p[1]);
    }
    return Number(s);
  }
  return Number(v);
}

function extractJsonObject(text) {
  const s = String(text || '').replace(/```(?:json)?/gi, '');
  try { return JSON.parse(s.trim()); } catch (e) {}
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '{') continue;
    let depth = 0, inStr = false, esc = false;
    for (let j = i; j < s.length; j++) {
      const ch = s[j];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(s.slice(i, j + 1)); } catch (e) {}
          break;
        }
      }
    }
  }
  return null;
}

function makeCustomStructure(spec) {
  if (!spec || !Array.isArray(spec.atoms) || !spec.atoms.length) return null;
  const atoms = [];
  const seen = new Set();
  spec.atoms.slice(0, 260).forEach(a => {
    if (!a) return;
    const el = ensureElementSymbol(typeof a === 'string' ? a : (a.el || a.element || a.symbol || a.atom));
    const f = Array.isArray(a.frac) ? a.frac : (Array.isArray(a.fractional) ? a.fractional : (Array.isArray(a.pos) ? a.pos : (Array.isArray(a.position) ? a.position : null)));
    if (!el || !f || f.length < 3) return;
    const frac = [0, 1, 2].map(k => parseFracValue(f[k]));
    if (frac.some(v => !Number.isFinite(v) || v < -0.05 || v > 1.05)) return;
    for (let k = 0; k < 3; k++) frac[k] = Math.min(1, Math.max(0, frac[k]));
    const key = el + '|' + frac.map(v => v.toFixed(4)).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    atoms.push({ el, frac });
  });
  if (!atoms.length) return null;
  const lattice = Number(spec.lattice) > 0 ? Number(spec.lattice) : 400;
  const scale = 4 / Math.min(2000, Math.max(150, lattice));
  const counts = {};
  atoms.forEach(a => { counts[a.el] = (counts[a.el] || 0) + 1; });
  const formula = String(spec.formula || Object.keys(counts).map(el => el + (counts[el] > 1 ? counts[el] : '')).join('')).slice(0, 60);
  const name = String(spec.name || 'AI 自定义结构').slice(0, 60);
  const desc = String(spec.desc || ('AI 生成 · ' + atoms.length + ' 个原子')).slice(0, 90);
  return {
    id: 'custom',
    name,
    formula,
    category: String(spec.category || 'AI 识别').slice(0, 30),
    desc,
    frame: 'cubic',
    scale,
    build() {
      return atoms.map(a => ({ el: a.el, frac: a.frac.slice(), pos: cubic(a.frac) }));
    },
  };
}

async function recognize(dataUrl) {
  const provider = aiProviderEl.value;
  const key = aiKeyEl.value.trim();
  const model = aiModelEl.value.trim();
  const base = aiBaseEl.value.trim();
  const prompt = buildRecognitionPrompt();
  let text;
  if (provider === 'gemini') {
    text = await callGemini(key, model, dataUrl, prompt);
  } else if (provider === 'deepseek') {
    text = await callOpenAI('https://api.deepseek.com', key, model || 'deepseek-flash', dataUrl, prompt);
  } else {
    text = await callOpenAI(base, key, model, dataUrl, prompt);
  }
  return matchStructure(text);
}

async function fetchWithRetry(url, options, attempts = 2, timeoutMs = 120000) {
  let lastErr = null;
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
    } catch (e) {
      lastErr = e;
      if (e && e.name === 'AbortError') throw new Error('请求超时，请检查网络后重试');
      if (i < attempts - 1) await new Promise(r => setTimeout(r, 700));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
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
  const r = await fetchWithRetry(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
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
  const r = await fetchWithRetry(root + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    let detail = '';
    try {
      const ej = await r.json();
      if (ej && ej.error && ej.error.message) detail = '：' + ej.error.message;
    } catch (e) {}
    throw new Error('接口返回 ' + r.status + detail + '（请检查 Key / 模型 / 地址）');
  }
  const j = await r.json();
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
}

/* ---------- AI 接口连通性自检 ---------- */
function makeTinyTestImage() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 8;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#cccccc';
  ctx.fillRect(0, 0, 8, 8);
  return cv.toDataURL('image/jpeg', 0.6);
}

function aiTestRequest(withImage) {
  const provider = aiProviderEl.value;
  const key = aiKeyEl.value.trim();
  const model = aiModelEl.value.trim();
  const base = aiBaseEl.value.trim();
  const prompt = '请只回复 OK 两个字母，不要输出其他内容。';
  const tiny = withImage ? makeTinyTestImage() : null;
  if (provider === 'gemini') {
    const m = model || 'gemini-2.0-flash';
    const parts = [{ text: prompt }];
    if (tiny) parts.push({ inlineData: { mimeType: 'image/jpeg', data: tiny.split(',')[1] } });
    return {
      url: 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent?key=' + encodeURIComponent(key),
      options: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts }] }) },
    };
  }
  const content = [{ type: 'text', text: prompt }];
  if (tiny) content.push({ type: 'image_url', image_url: { url: tiny } });
  const root = provider === 'deepseek' ? 'https://api.deepseek.com' : (base || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const m = provider === 'deepseek' ? (model || 'deepseek-flash') : (model || 'gpt-4o-mini');
  return {
    url: root + '/chat/completions',
    options: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: m, messages: [{ role: 'user', content }] }),
    },
  };
}

async function aiTestOnce(withImage) {
  const req = aiTestRequest(withImage);
  const r = await fetchWithRetry(req.url, req.options, 1, 20000);
  if (!r.ok) {
    let detail = '';
    try {
      const ej = await r.json();
      if (ej && ej.error && ej.error.message) detail = '：' + String(ej.error.message).slice(0, 140);
    } catch (e) {}
    throw new Error('HTTP ' + r.status + detail);
  }
  return true;
}

function describeAiError(err) {
  const msg = err && err.message ? String(err.message) : String(err || '未知错误');
  if (err && err.name === 'AbortError') return '请求超时（20 秒无响应），网络不稳或接口被拦，请换系统浏览器/切换网络后重试。';
  if (/Failed to fetch|NetworkError|Load failed|network|fetch/i.test(msg)) {
    return '连不上接口（浏览器报 Failed to fetch）：多半是当前网络拦截、DNS 异常，或在微信/QQ 内置浏览器中打开。请用系统 Safari/Chrome/Edge，切换 Wi-Fi 与移动流量后重试。';
  }
  if (/API key not valid|api_key_invalid|Invalid API Key/i.test(msg)) return '接口已连通，但 API Key 无效，请重新粘贴 Key。';
  if (/401|403|Authentication|Unauthorized/i.test(msg)) return '接口已连通，但 Key 无效或无权限，请检查 API Key 是否填对、是否过期。';
  if (/404|Not Found|does not exist/i.test(msg)) return '接口已连通，但接口地址或模型名不存在，请检查接口地址与模型名。';
  if (/429|rate limit|quota|insufficient/i.test(msg)) return '接口已连通，但触发限流或余额不足，请稍后重试或更换 Key。';
  if (/400|Bad Request|Unsupported|does not support|invalid.*model/i.test(msg)) return '接口已连通，但请求或模型不被接受：请确认模型名正确，且该模型支持图片输入（如 deepseek-flash / gemini-2.0-flash / gpt-4o-mini）。';
  return '接口返回异常：' + msg.slice(0, 160);
}

async function testAiConnection() {
  const btn = $('btn-ai-test');
  const out = $('ai-test-result');
  const key = aiKeyEl.value.trim();
  if (!key) {
    out.className = 'ai-test-result err';
    out.textContent = '请先填写 API Key 再测试。';
    return;
  }
  saveSettings();
  btn.disabled = true;
  out.className = 'ai-test-result';
  out.textContent = '① 正在测试文字请求…';
  try {
    await aiTestOnce(false);
  } catch (err) {
    out.className = 'ai-test-result err';
    out.textContent = '① 文字请求失败：' + describeAiError(err);
    btn.disabled = false;
    return;
  }
  out.className = 'ai-test-result ok';
  out.textContent = '① 文字请求成功（网络、Key、模型均可用）\n② 正在测试图片请求…';
  try {
    await aiTestOnce(true);
    out.className = 'ai-test-result ok';
    out.textContent = '✅ 自检通过：接口连通、Key 与模型可用，且支持图片输入。现在可以正常拍照识别。';
  } catch (err) {
    out.className = 'ai-test-result warn';
    out.textContent = '① 文字请求成功，但 ② 图片请求失败：' + describeAiError(err) + ' 请换用支持视觉的模型（如 deepseek-flash / gemini-2.0-flash / gpt-4o-mini）。';
  } finally {
    btn.disabled = false;
  }
}

function matchStructure(text) {
  const s = String(text || '');
  let id = null;
  const o = extractJsonObject(s);
  if (o) {
    if (Array.isArray(o.atoms) && o.atoms.length) {
      const custom = makeCustomStructure(o);
      if (custom) return custom;
    }
    id = o.id || o.structure || o.name;
  }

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
    ['kcaf3', ['kcaf3', 'kcaf₃', 'kca f₃', '氟化钾钙', '钾钙氟']],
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

/* ---------- 面板 / 底部抽屉（手势 + 弹簧） ---------- */
const mobileQuery = window.matchMedia('(max-width: 840px)');
let sheetSpring = null;
let sheetProgress = 0;
let sheetDrag = null;

function getSheetHeight() {
  const h = panelEl.offsetHeight;
  return h > 0 ? h : window.innerHeight * 0.72;
}

function applySheetProgress(p) {
  sheetProgress = p;
  if (!mobileQuery.matches) return;
  const h = getSheetHeight();
  panelEl.style.transform = 'translate3d(0,' + ((1 - p) * h).toFixed(2) + 'px,0)';
  const bd = Math.max(0, Math.min(1, p));
  backdropEl.style.opacity = String(bd);
  backdropEl.style.pointerEvents = bd > 0.02 ? 'auto' : 'none';
  backdropEl.classList.toggle('show', bd > 0.001);
}

function ensureSheetSpring() {
  if (!sheetSpring) {
    sheetSpring = new Spring(sheetProgress, { damping: 1, response: 0.35, onUpdate: applySheetProgress });
  }
  return sheetSpring;
}

function setSheetState(open) {
  panelEl.classList.toggle('open', open);
  $('menu-btn').setAttribute('aria-expanded', String(open));
}

function setPanelOpen(open) {
  $('menu-btn').setAttribute('aria-expanded', String(open));
  if (!mobileQuery.matches) {
    panelEl.classList.toggle('open', open);
    return;
  }
  setSheetState(open);
  const sp = ensureSheetSpring();
  if (prefersReducedMotion.matches) {
    sp.stop();
    sp.value = open ? 1 : 0;
    sp.target = sp.value;
    sp.velocity = 0;
    applySheetProgress(sp.value);
  } else {
    sp.setTarget(open ? 1 : 0);
  }
}

function closePanelOnMobile() { if (mobileQuery.matches) setPanelOpen(false); }
function openLibrary() {
  setPanelOpen(true);
  $('sec-library').scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
}

function bindSheetDrag() {
  const handle = $('panel-handle');
  if (!handle) return;
  handle.addEventListener('pointerdown', e => {
    if (!mobileQuery.matches) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const sp = ensureSheetSpring();
    sp.stop();
    sheetDrag = {
      id: e.pointerId,
      startY: e.clientY,
      startProgress: sheetProgress,
      history: [{ t: performance.now(), y: e.clientY }],
    };
    try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    panelEl.classList.add('dragging');
    e.preventDefault();
  });
  handle.addEventListener('pointermove', e => {
    if (!sheetDrag || e.pointerId !== sheetDrag.id) return;
    if (e.cancelable) e.preventDefault();
    const h = getSheetHeight();
    const baseY = (1 - sheetDrag.startProgress) * h;
    let y = baseY + (e.clientY - sheetDrag.startY);
    if (y < 0) y = -rubberband(-y, h * 0.5);
    else if (y > h) y = h + rubberband(y - h, h * 0.5);
    applySheetProgress(1 - y / h);
    const now = performance.now();
    sheetDrag.history.push({ t: now, y: e.clientY });
    while (sheetDrag.history.length > 2 && now - sheetDrag.history[0].t > 100) sheetDrag.history.shift();
  });
  const finish = e => {
    if (!sheetDrag || e.pointerId !== sheetDrag.id) return;
    const h = getSheetHeight();
    const hist = sheetDrag.history;
    let vy = 0;
    if (hist.length >= 2) {
      const first = hist[0], last = hist[hist.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.004) vy = (last.y - first.y) / dt;
    }
    sheetDrag = null;
    panelEl.classList.remove('dragging');
    const currentY = (1 - sheetProgress) * h;
    const projectedY = currentY + projectMomentum(vy, 0.998);
    const open = projectedY < h * 0.5;
    setSheetState(open);
    const sp = ensureSheetSpring();
    if (prefersReducedMotion.matches) {
      sp.stop();
      sp.value = open ? 1 : 0;
      sp.target = sp.value;
      sp.velocity = 0;
      applySheetProgress(sp.value);
    } else {
      sp.damping = Math.abs(vy) > 120 ? 0.8 : 1.0;
      sp.response = 0.3;
      sp.setTarget(open ? 1 : 0, -vy / h);
    }
  };
  handle.addEventListener('pointerup', finish);
  handle.addEventListener('pointercancel', finish);
}

function initSheet() {
  const onChange = () => {
    if (!mobileQuery.matches) {
      if (sheetSpring) sheetSpring.stop();
      sheetSpring = null;
      sheetDrag = null;
      sheetProgress = 0;
      panelEl.classList.remove('dragging');
      panelEl.style.transform = '';
      backdropEl.style.opacity = '';
      backdropEl.style.pointerEvents = '';
      backdropEl.classList.remove('show');
    } else {
      applySheetProgress(panelEl.classList.contains('open') ? 1 : 0);
    }
  };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onChange);
  else if (mobileQuery.addListener) mobileQuery.addListener(onChange);
  applySheetProgress(mobileQuery.matches && panelEl.classList.contains('open') ? 1 : 0);
}

let libraryFilter = '全部';
const LIBRARY_CATS = ['全部', '共价晶体', '离子晶体', '分子晶体', '金属晶体', '混合型晶体'];

function buildLibrary() {
  const filterEl = $('library-filter');
  if (filterEl && !filterEl.dataset.ready) {
    filterEl.innerHTML = LIBRARY_CATS.map(c =>
      '<button type="button" data-cat="' + c + '" class="' + (c === libraryFilter ? 'active' : '') + '">' + c + '</button>'
    ).join('');
    filterEl.addEventListener('click', e => {
      const b = e.target.closest('button[data-cat]');
      if (!b) return;
      libraryFilter = b.dataset.cat;
      filterEl.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      buildLibrary();
    });
    filterEl.dataset.ready = '1';
  }
  const list = STRUCTURES.filter(s => libraryFilter === '全部' || s.category === libraryFilter);
  libraryEl.innerHTML = list.map(s =>
    '<div class="lib-card-wrap">' +
      '<button class="lib-card" data-id="' + s.id + '">' +
        '<div class="lib-name">' + s.name + '</div>' +
        '<div class="lib-formula">' + s.formula + '</div>' +
        '<div class="lib-cat">' + s.category + '</div>' +
      '</button>' +
      '<button type="button" class="lib-prop-btn" data-prop="' + s.id + '" title="查看性质与动画演示">📖 性质</button>' +
    '</div>'
  ).join('');
}

function highlightLibraryCard(id) {
  libraryEl.querySelectorAll('.lib-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
}

/* ---------- 自定义建模编辑器 ---------- */
const CUSTOM_MODELS_KEY = 'cellCustomModels';
const editorHitBox = new THREE.Mesh(new THREE.BoxGeometry(L, L, L), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
const SITE_PRESETS = {
  corner: [0, 0, 0],
  edge: [0.5, 0, 0],
  face: [0.5, 0.5, 0],
  center: [0.5, 0.5, 0.5],
  tetra: [0.25, 0.25, 0.25],
  octa: [0.5, 0, 0],
};

function clampFrac(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000 : 0;
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function elementOptionsHtml(selected) {
  const list = ELEMENT_DATA.map(([sym, zh]) => [sym, sym + ' ' + zh]);
  if (selected && !ELEMENT_DATA.some(x => x[0] === selected)) list.unshift([selected, selected]);
  return list.map(([sym, label]) => '<option value="' + sym + '"' + (sym === selected ? ' selected' : '') + '>' + label + '</option>').join('');
}

function getSavedModels() {
  try {
    const arr = JSON.parse(localStorage.getItem(CUSTOM_MODELS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function setSavedModels(arr) {
  try { localStorage.setItem(CUSTOM_MODELS_KEY, JSON.stringify(arr)); }
  catch (e) { toast('本地存储空间不足，保存失败'); }
}

function renderSavedModels() {
  const sel = $('editor-saved-list');
  const arr = getSavedModels();
  sel.innerHTML = arr.length
    ? arr.map((m, i) => '<option value="' + i + '">' + escapeHtml(m.name) + '（' + (m.atoms ? m.atoms.length : 0) + ' 原子）</option>').join('')
    : '<option value="">（暂无保存的模型）</option>';
}

function initEditorUi() {
  $('editor-add-el').innerHTML = elementOptionsHtml('Na');
  $('editor-auto-open').checked = editorAutoOpen;
  renderSavedModels();
}

function templateAtoms(kind) {
  if (kind === 'empty') return [];
  if (kind === 'current') {
    return (currentAtoms || []).map(a => ({ el: a.el, frac: a.frac.map(v => clampFrac(((v % 1) + 1) % 1)) }));
  }
  let list = CORNERS;
  if (kind === 'bcc') list = CORNERS.concat([[0.5, 0.5, 0.5]]);
  else if (kind === 'fcc') list = CORNERS.concat(FACES);
  return atomsFrom('M', list).map(a => ({ el: a.el, frac: a.frac.slice() }));
}

function buildEditorStruct() {
  const spec = editorAtoms.map(a => ({ el: a.el, frac: a.frac.slice() }));
  const counts = {};
  spec.forEach(a => { counts[a.el] = (counts[a.el] || 0) + 1; });
  const formula = Object.keys(counts).map(el => el + (counts[el] > 1 ? counts[el] : '')).join('');
  const name = $('editor-name').value.trim() || '自定义晶胞';
  return {
    id: 'custom-editor',
    name,
    formula: formula || '—',
    category: '自定义建模',
    desc: spec.length + ' 个原子 · 可自由修改',
    frame: 'cubic',
    scale: 4 / 400,
    atomsSpec: spec,
    build() { return spec.map(a => ({ el: a.el, frac: a.frac.slice(), pos: cubic(a.frac) })); },
  };
}

function editorApplyPreview() {
  loadStructure(buildEditorStruct(), true);
  $('editor-count').textContent = '（' + editorAtoms.length + ' 个）';
}

function renderEditorList() {
  const box = $('editor-atom-list');
  if (!editorAtoms.length) {
    box.innerHTML = '<p class="hint">还没有原子。可在上方添加，或开启「点画布添加」直接在 3D 中嵌入。</p>';
    $('editor-count').textContent = '（0 个）';
    return;
  }
  box.innerHTML = editorAtoms.map((a, i) =>
    '<div class="editor-atom-row' + (i === editorSelectedIdx ? ' active' : '') + '" data-idx="' + i + '">' +
      '<span class="editor-atom-idx">' + (i + 1) + '</span>' +
      '<select class="editor-atom-el" aria-label="第' + (i + 1) + '个原子的元素">' + elementOptionsHtml(a.el) + '</select>' +
      '<input class="editor-atom-x" type="number" step="0.05" min="0" max="1" value="' + a.frac[0] + '" aria-label="x">' +
      '<input class="editor-atom-y" type="number" step="0.05" min="0" max="1" value="' + a.frac[1] + '" aria-label="y">' +
      '<input class="editor-atom-z" type="number" step="0.05" min="0" max="1" value="' + a.frac[2] + '" aria-label="z">' +
      '<button class="editor-atom-del" type="button" aria-label="删除第' + (i + 1) + '个原子">✕</button>' +
    '</div>'
  ).join('');
  $('editor-count').textContent = '（' + editorAtoms.length + ' 个）';
}

function editorSelectAtom(idx) {
  editorSelectedIdx = idx;
  $('editor-atom-list').querySelectorAll('.editor-atom-row').forEach((r, i) => r.classList.toggle('active', i === idx));
  if (idx >= 0 && atomMeshes[idx]) {
    markSelected(atomMeshes[idx]);
    const row = $('editor-atom-list').querySelector('.editor-atom-row[data-idx="' + idx + '"]');
    if (row) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else {
    clearGroup(selectGroup);
  }
}

function editorAddAtomAt(frac, el) {
  const f = frac.map(clampFrac);
  editorAtoms.push({ el: el || $('editor-add-el').value || 'M', frac: f });
  editorSelectedIdx = editorAtoms.length - 1;
  renderEditorList();
  editorApplyPreview();
  editorSelectAtom(editorSelectedIdx);
  haptic(6);
}

function editorPointFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  editorHitBox.updateMatrixWorld();
  const hit = raycaster.intersectObject(editorHitBox, false)[0];
  let p = hit ? hit.point : null;
  if (!p) {
    const normal = camera.getWorldDirection(new THREE.Vector3()).negate();
    p = raycaster.ray.intersectPlane(new THREE.Plane(normal, 0), new THREE.Vector3()) || new THREE.Vector3();
  }
  return [p.x / L + 0.5, p.y / L + 0.5, p.z / L + 0.5];
}

function updateEditorPickUi() {
  const btn = $('editor-pick-mode');
  btn.classList.toggle('editor-pick-on', editorPickMode);
  btn.setAttribute('aria-pressed', editorPickMode ? 'true' : 'false');
  $('editor-pick-hint').textContent = editorPickMode
    ? '已开启：点击 3D 晶胞表面即可在该位置嵌入原子；点击已有原子则选中编辑。再次点按钮关闭。'
    : '开启「点画布添加」后，点击 3D 晶胞表面即可在该位置嵌入原子；点击已有原子则选中它。';
}

function openEditor(fromAI) {
  editorSnapshot = currentStruct;
  editorAtoms = (currentAtoms || []).map(a => ({ el: a.el, frac: a.frac.map(v => clampFrac(((v % 1) + 1) % 1)) }));
  editorSelectedIdx = -1;
  editorPickMode = false;
  updateEditorPickUi();
  $('editor-template').value = 'current';
  $('editor-auto-open').checked = editorAutoOpen;
  if (fromAI) {
    $('editor-name').value = (currentStruct && currentStruct.name ? currentStruct.name : 'AI 识别晶胞') + '（修改）';
    $('editor-status').textContent = 'AI 已初始建模，可修改元素、坐标或嵌入新原子';
  } else {
    $('editor-name').value = (currentStruct && currentStruct.id === 'custom-editor') ? currentStruct.name : '我的晶胞';
    $('editor-status').textContent = '可载入简单框架，或直接修改当前模型';
  }
  editorOpen = true;
  $('editor-panel').classList.remove('hidden');
  if (mobileQuery.matches) setPanelOpen(false);
  renderEditorList();
  renderSavedModels();
}

function closeEditor(restore) {
  editorOpen = false;
  editorPickMode = false;
  updateEditorPickUi();
  $('editor-panel').classList.add('hidden');
  clearGroup(selectGroup);
  clearAtomInfo();
  if (restore && editorSnapshot) {
    loadStructure(editorSnapshot);
    highlightLibraryCard(editorSnapshot.id);
  }
  editorSnapshot = null;
}

function applyEditorTemplate() {
  const sel = $('editor-template');
  const kind = sel.value;
  editorAtoms = templateAtoms(kind);
  editorSelectedIdx = -1;
  const names = { empty: '空白晶胞', sc: '简单立方（自定义）', bcc: '体心立方（自定义）', fcc: '面心立方（自定义）', current: '我的晶胞' };
  if (kind !== 'current') $('editor-name').value = names[kind] || '我的晶胞';
  renderEditorList();
  editorApplyPreview();
  toast('已载入框架：' + (sel.selectedOptions[0] ? sel.selectedOptions[0].text : '框架'));
}

function saveEditorModel() {
  const name = $('editor-name').value.trim() || '我的晶胞';
  const arr = getSavedModels();
  const item = { name, atoms: editorAtoms.map(a => ({ el: a.el, frac: a.frac.slice() })), savedAt: Date.now() };
  const idx = arr.findIndex(m => m.name === name);
  if (idx >= 0) arr[idx] = item; else arr.unshift(item);
  setSavedModels(arr.slice(0, 30));
  renderSavedModels();
  const sel = $('editor-saved-list');
  for (let i = 0; i < sel.options.length; i++) {
    if (sel.options[i].text.indexOf(name + '（') === 0) { sel.value = String(i); break; }
  }
  toast('已保存到本设备：' + name);
}

function loadEditorModel() {
  const sel = $('editor-saved-list');
  const m = getSavedModels()[Number(sel.value)];
  if (!m || !Array.isArray(m.atoms)) { toast('请先保存或选择一个模型'); return; }
  editorAtoms = m.atoms.map(a => ({ el: a.el, frac: a.frac.map(clampFrac) }));
  editorSelectedIdx = -1;
  $('editor-name').value = m.name;
  renderEditorList();
  editorApplyPreview();
  toast('已载入：' + m.name);
}

function deleteEditorModel() {
  const sel = $('editor-saved-list');
  const idx = Number(sel.value);
  const arr = getSavedModels();
  if (!arr[idx]) { toast('没有可删除的模型'); return; }
  const name = arr[idx].name;
  arr.splice(idx, 1);
  setSavedModels(arr);
  renderSavedModels();
  toast('已删除：' + name);
}

function bindEditorEvents() {
  $('btn-editor').addEventListener('click', () => { haptic(6); openEditor(false); });
  $('btn-top-editor').addEventListener('click', () => { haptic(6); openEditor(false); });
  $('editor-close').addEventListener('click', () => closeEditor(false));
  $('editor-cancel').addEventListener('click', () => closeEditor(true));
  $('editor-apply').addEventListener('click', () => {
    closeEditor(false);
    highlightLibraryCard('');
    toast('已完成自定义建模：' + (currentStruct ? currentStruct.name : '我的晶胞'));
  });
  $('editor-template').addEventListener('change', () => { $('editor-status').textContent = '点「载入」切换到该框架'; });
  $('editor-name').addEventListener('change', () => { if (editorOpen) editorApplyPreview(); });
  $('editor-apply-template').addEventListener('click', applyEditorTemplate);
  $('editor-auto-open').addEventListener('change', e => { editorAutoOpen = e.target.checked; saveSettings(); });
  $('editor-add-site').addEventListener('change', e => {
    const p = SITE_PRESETS[e.target.value];
    if (p) { $('editor-add-x').value = p[0]; $('editor-add-y').value = p[1]; $('editor-add-z').value = p[2]; }
  });
  $('editor-add-atom').addEventListener('click', () => {
    editorAddAtomAt([$('editor-add-x').value, $('editor-add-y').value, $('editor-add-z').value], $('editor-add-el').value);
  });
  $('editor-pick-mode').addEventListener('click', () => { editorPickMode = !editorPickMode; updateEditorPickUi(); });
  $('editor-save').addEventListener('click', saveEditorModel);
  $('editor-load').addEventListener('click', loadEditorModel);
  $('editor-delete').addEventListener('click', deleteEditorModel);

  const listEl = $('editor-atom-list');
  listEl.addEventListener('change', e => {
    const row = e.target.closest('.editor-atom-row');
    if (!row) return;
    const idx = Number(row.dataset.idx);
    if (!editorAtoms[idx]) return;
    if (e.target.classList.contains('editor-atom-el')) editorAtoms[idx].el = e.target.value;
    else if (e.target.classList.contains('editor-atom-x')) editorAtoms[idx].frac[0] = clampFrac(e.target.value);
    else if (e.target.classList.contains('editor-atom-y')) editorAtoms[idx].frac[1] = clampFrac(e.target.value);
    else if (e.target.classList.contains('editor-atom-z')) editorAtoms[idx].frac[2] = clampFrac(e.target.value);
    else return;
    editorApplyPreview();
    editorSelectAtom(idx);
  });
  listEl.addEventListener('click', e => {
    const row = e.target.closest('.editor-atom-row');
    if (!row) return;
    const idx = Number(row.dataset.idx);
    if (e.target.classList.contains('editor-atom-del')) {
      editorAtoms.splice(idx, 1);
      editorSelectedIdx = -1;
      renderEditorList();
      editorApplyPreview();
      return;
    }
    editorSelectAtom(idx);
  });
}

/* ---------- 账号与个人晶胞仓库（本机多账号） ---------- */
const ACCOUNTS_KEY = 'cellAccounts';
const SESSION_KEY = 'cellSession';
const VAULT_LIMIT = 60;
let accountMode = 'login';

function getAccounts() {
  try {
    const arr = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}
function setAccounts(arr) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(arr)); return true; }
  catch (e) { toast('本地存储空间不足，注册失败'); return false; }
}
function currentAccount() {
  const id = localStorage.getItem(SESSION_KEY);
  return id ? (getAccounts().find(a => a.id === id) || null) : null;
}
function vaultKey(uid) { return 'cellVault_' + uid; }
function getVaultItems(uid) {
  try {
    const arr = JSON.parse(localStorage.getItem(vaultKey(uid)) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}
function setVaultItems(uid, arr) {
  try { localStorage.setItem(vaultKey(uid), JSON.stringify(arr)); return true; }
  catch (e) { toast('本地存储空间不足，无法保存晶胞与预览图'); return false; }
}
function randomId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
function hashPass(pass, salt) {
  const s = salt + '::' + pass;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let k = 0; k < 8; k++) {
    h ^= h >>> 13;
    h = Math.imul(h, 1274126177);
  }
  return (h >>> 0).toString(36);
}
function capturePreview() {
  try {
    renderer.render(scene, camera);
    const src = $('scene');
    const w = 240, h = 180;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#eef2f7';
    ctx.fillRect(0, 0, w, h);
    const sw = src.width || 1, sh = src.height || 1;
    const r = Math.max(w / sw, h / sh);
    const dw = sw * r, dh = sh * r;
    ctx.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return c.toDataURL('image/jpeg', 0.72);
  } catch (e) { return ''; }
}
function makeCustomStruct(name, spec) {
  const counts = {};
  spec.forEach(a => { counts[a.el] = (counts[a.el] || 0) + 1; });
  const formula = Object.keys(counts).map(el => el + (counts[el] > 1 ? counts[el] : '')).join('');
  const atoms = spec.map(a => ({ el: a.el, frac: a.frac.slice() }));
  return {
    id: 'vault-model',
    name,
    formula: formula || '—',
    category: '个人仓库',
    desc: atoms.length + ' 个原子 · 来自个人仓库',
    frame: 'cubic',
    scale: 4 / 400,
    atomsSpec: atoms,
    build() { return atoms.map(a => ({ el: a.el, frac: a.frac.slice(), pos: cubic(a.frac) })); },
  };
}
function setAccountMode(mode) {
  accountMode = mode;
  $('account-tab-login').classList.toggle('active', mode === 'login');
  $('account-tab-register').classList.toggle('active', mode === 'register');
  $('account-pass2-field').classList.toggle('hidden', mode !== 'register');
  $('account-submit').textContent = mode === 'login' ? '登录' : '注册并登录';
  $('account-error').classList.add('hidden');
}
function renderAccountState() {
  const acc = currentAccount();
  $('account-signed-out').classList.toggle('hidden', !!acc);
  $('account-signed-in').classList.toggle('hidden', !acc);
  if (acc) $('account-name').textContent = acc.username;
  else setAccountMode(accountMode);
  $('btn-account').textContent = acc ? '👤 ' + acc.username : '👤 登录/注册';
}
function openAccountModal() {
  renderAccountState();
  $('account-modal').classList.remove('hidden');
}
function closeAccountModal() { $('account-modal').classList.add('hidden'); }
function submitAccount(e) {
  e.preventDefault();
  const username = $('account-user').value.trim();
  const pass = $('account-pass').value;
  const err = msg => { $('account-error').textContent = msg; $('account-error').classList.remove('hidden'); };
  $('account-error').classList.add('hidden');
  if (username.length < 2 || username.length > 20) return err('用户名需为 2~20 个字符');
  if (pass.length < 4) return err('密码至少 4 位');
  const accounts = getAccounts();
  if (accountMode === 'register') {
    if ($('account-pass2').value !== pass) return err('两次密码不一致');
    if (accounts.some(a => a.username.toLowerCase() === username.toLowerCase())) {
      return err('该用户名已存在，请切换到「登录」');
    }
    const salt = randomId();
    const acc = { id: randomId(), username, salt, passHash: hashPass(pass, salt), createdAt: Date.now() };
    accounts.push(acc);
    if (!setAccounts(accounts)) return;
    localStorage.setItem(SESSION_KEY, acc.id);
    toast('注册成功：' + acc.username);
  } else {
    const acc = accounts.find(a => a.username.toLowerCase() === username.toLowerCase());
    if (!acc || acc.passHash !== hashPass(pass, acc.salt)) return err('用户名或密码不正确');
    localStorage.setItem(SESSION_KEY, acc.id);
    toast('已登录：' + acc.username);
  }
  $('account-pass').value = '';
  $('account-pass2').value = '';
  renderAccountState();
  renderVault();
}
function logoutAccount() {
  localStorage.removeItem(SESSION_KEY);
  renderAccountState();
  closeVault();
  toast('已退出登录');
}
function openVault() {
  const acc = currentAccount();
  if (!acc) { openAccountModal(); toast('请先登录或注册账号'); return; }
  renderVault();
  $('vault-modal').classList.remove('hidden');
}
function closeVault() { $('vault-modal').classList.add('hidden'); }
function renderVault() {
  const acc = currentAccount();
  if (!acc) return;
  const arr = getVaultItems(acc.id);
  $('vault-title').textContent = '📦 ' + acc.username + ' 的晶胞仓库';
  $('vault-count').textContent = '共 ' + arr.length + ' 个晶胞' + (arr.length >= VAULT_LIMIT ? '（已达上限）' : '');
  $('vault-empty').classList.toggle('hidden', arr.length > 0);
  $('vault-grid').innerHTML = arr.map(m => {
    const atoms = Array.isArray(m.atoms) ? m.atoms : [];
    const thumb = m.preview
      ? '<img class="vault-thumb" src="' + m.preview + '" alt="' + escapeHtml(m.name) + ' 预览图">'
      : '<div class="vault-thumb"></div>';
    const date = m.savedAt ? new Date(m.savedAt).toLocaleDateString('zh-CN') : '';
    return '<div class="vault-card" data-id="' + m.id + '">' + thumb +
      '<div class="vault-card-body">' +
      '<div class="vault-card-name" title="' + escapeHtml(m.name) + '">' + escapeHtml(m.name) + '</div>' +
      '<div class="vault-card-meta">' + atoms.length + ' 个原子' + (date ? ' · ' + date : '') + '</div>' +
      '</div>' +
      '<div class="vault-card-actions">' +
      '<button class="btn primary vault-export-btn" type="button">导出</button>' +
      '<button class="btn danger vault-del-btn" type="button" aria-label="删除 ' + escapeHtml(m.name) + '">✕</button>' +
      '</div></div>';
  }).join('');
}
function saveToVault(name, spec) {
  const acc = currentAccount();
  if (!acc) { openAccountModal(); toast('请先登录，再存入个人仓库'); return false; }
  if (!spec || !spec.length) { toast('当前晶胞没有原子，无法保存'); return false; }
  const cleanName = (name || '').trim() || '我的晶胞';
  const arr = getVaultItems(acc.id);
  const item = {
    id: randomId(),
    name: cleanName,
    atoms: spec.map(a => ({ el: a.el, frac: a.frac.map(clampFrac) })),
    preview: capturePreview(),
    savedAt: Date.now(),
  };
  const idx = arr.findIndex(m => m.name === cleanName);
  if (idx >= 0) { item.id = arr[idx].id; arr[idx] = item; }
  else arr.unshift(item);
  if (arr.length > VAULT_LIMIT) arr.length = VAULT_LIMIT;
  if (!setVaultItems(acc.id, arr)) return false;
  if (!$('vault-modal').classList.contains('hidden')) renderVault();
  toast('已存入 ' + acc.username + ' 的仓库：' + cleanName);
  return true;
}
function saveEditorToVault() {
  saveToVault($('editor-name').value.trim() || '我的晶胞', editorAtoms);
}
function saveCurrentToVault() {
  const spec = (currentStruct && Array.isArray(currentStruct.atomsSpec))
    ? currentStruct.atomsSpec.map(a => ({ el: a.el, frac: a.frac.slice() }))
    : (currentAtoms || []).map(a => ({ el: a.el, frac: a.frac.map(clampFrac) }));
  saveToVault(currentStruct && currentStruct.name ? currentStruct.name : '我的晶胞', spec);
}
function exportVaultModel(id) {
  const acc = currentAccount();
  if (!acc) return;
  const m = getVaultItems(acc.id).find(x => x.id === id);
  if (!m || !Array.isArray(m.atoms)) { toast('晶胞数据不存在'); return; }
  const spec = m.atoms.map(a => ({ el: a.el, frac: a.frac.map(clampFrac) }));
  closeVault();
  closeAccountModal();
  if (editorOpen) closeEditor(false);
  loadStructure(makeCustomStruct(m.name, spec));
  highlightLibraryCard('');
  toast('已导出并载入：' + m.name);
}
function deleteVaultModel(id) {
  const acc = currentAccount();
  if (!acc) return;
  const arr = getVaultItems(acc.id);
  const i = arr.findIndex(x => x.id === id);
  if (i < 0) return;
  const name = arr[i].name;
  arr.splice(i, 1);
  setVaultItems(acc.id, arr);
  renderVault();
  toast('已删除：' + name);
}
function bindAccountEvents() {
  $('btn-account').addEventListener('click', openAccountModal);
  $('account-close').addEventListener('click', closeAccountModal);
  $('account-tab-login').addEventListener('click', () => setAccountMode('login'));
  $('account-tab-register').addEventListener('click', () => setAccountMode('register'));
  $('account-form').addEventListener('submit', submitAccount);
  $('account-open-vault').addEventListener('click', () => { closeAccountModal(); openVault(); });
  $('account-logout').addEventListener('click', logoutAccount);
  $('vault-close').addEventListener('click', closeVault);
  $('vault-add-current').addEventListener('click', saveCurrentToVault);
  $('vault-grid').addEventListener('click', e => {
    const card = e.target.closest('.vault-card');
    if (!card) return;
    if (e.target.classList.contains('vault-export-btn')) exportVaultModel(card.dataset.id);
    else if (e.target.classList.contains('vault-del-btn')) deleteVaultModel(card.dataset.id);
  });
  $('editor-save-vault').addEventListener('click', saveEditorToVault);
}

/* ---------- 设置持久化 ---------- */
function saveSettings() {
  try {
    localStorage.setItem('cellSettings', JSON.stringify({
      provider: aiProviderEl.value, key: aiKeyEl.value, model: aiModelEl.value, base: aiBaseEl.value,
      editorAutoOpen,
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
    if (typeof s.editorAutoOpen === 'boolean') editorAutoOpen = s.editorAutoOpen;
  } catch (e) {}
  $('editor-auto-open').checked = editorAutoOpen;
  updateAiFields();
}
function updateAiFields() {
  const provider = aiProviderEl.value;
  aiBaseEl.closest('.field').style.display = (provider === 'openai') ? '' : 'none';
  aiModelEl.placeholder = provider === 'deepseek'
    ? '留空用 deepseek-flash'
    : (provider === 'gemini' ? '留空用 gemini-2.0-flash' : '留空用 gpt-4o-mini');
}

/* ---------- 事件绑定 ---------- */
function bindUI() {
  $('menu-btn').addEventListener('click', () => setPanelOpen(!panelEl.classList.contains('open')));
  backdropEl.addEventListener('click', () => setPanelOpen(false));

  $('btn-camera').addEventListener('click', openCamera);
  $('camera-close').addEventListener('click', closeCamera);
  $('camera-capture').addEventListener('click', capturePhoto);
  $('camera-switch').addEventListener('click', switchCamera);
  cameraModal.addEventListener('click', e => { if (e.target === cameraModal) closeCamera(); });
  $('btn-upload').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', onFileChosen);

  libraryEl.addEventListener('click', e => {
    const card = e.target.closest('.lib-card');
    if (!card) return;
    const s = STRUCTURES.find(x => x.id === card.dataset.id);
    if (s) { haptic(6); loadStructure(s); highlightLibraryCard(s.id); closePanelOnMobile(); }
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
    if (coordSystem) redrawCoordAxes();
    if (coordState) drawCoordPreview();
  });

  showFrameEl.addEventListener('change', () => { showFrame = showFrameEl.checked; frameGroup.visible = showFrame; });
  showLabelsEl.addEventListener('change', () => { showLabels = showLabelsEl.checked; labelGroup.visible = showLabels; });
  showLegendEl.addEventListener('change', () => { showLegend = showLegendEl.checked; legendEl.classList.toggle('hidden', !showLegend); });
  showSpatialEl.addEventListener('change', () => { showSpatial = showSpatialEl.checked; updateSpatialVisibility(); });

  $('style-switcher').addEventListener('click', e => {
    const b = e.target.closest('.style-chip');
    if (!b) return;
    applyStyle(b.dataset.style);
    $('style-switcher').querySelectorAll('.style-chip').forEach(x => x.classList.toggle('active', x === b));
  });
  $('atom-info-close').addEventListener('click', clearAtomInfo);

  $('btn-add-coord').addEventListener('click', startCoordEditing);
  $('btn-del-coord').addEventListener('click', clearCoordSystem);
  $('btn-flip-z').addEventListener('click', flipZAxis);
  $('reset-view').addEventListener('click', () => { if (currentStruct) fitCamera(currentAtoms, true); });

  aiProviderEl.addEventListener('change', () => { updateAiFields(); saveSettings(); });
  [aiKeyEl, aiModelEl, aiBaseEl].forEach(el => el.addEventListener('change', saveSettings));
  $('btn-ai-test').addEventListener('click', testAiConnection);
  bindEditorEvents();
  bindAccountEvents();

  bindSheetDrag();

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('lab-modal').classList.contains('hidden') && window.CrystalLab) window.CrystalLab.closeLab();
      else if (!$('prop-modal').classList.contains('hidden') && window.CrystalLab) window.CrystalLab.closePropertyModal();
      else if (!$('vault-modal').classList.contains('hidden')) closeVault();
      else if (!$('account-modal').classList.contains('hidden')) closeAccountModal();
      else if (editorOpen) closeEditor(false);
      else if (coordState) cancelCoordEditing();
      else if (!cameraModal.classList.contains('hidden')) closeCamera();
      else if (mobileQuery.matches && panelEl.classList.contains('open')) setPanelOpen(false);
    } else if (e.key === 'Enter' && coordState && coordState.step === 4) {
      finishCoordinateSystem(coordState.origin, coordState.xAxis, coordState.yAxis, null);
      cancelCoordEditing();
    }
  });
}

window.CrystalApp = {
  STRUCTURES,
  loadStructure,
  highlightLibraryCard,
  getCurrentStruct: () => currentStruct,
  toast,
};

/* ---------- 启动 ---------- */
function init() {
  showFrame = showFrameEl.checked;
  showLabels = showLabelsEl.checked;
  showLegend = showLegendEl.checked;
  showSpatial = showSpatialEl.checked;
  atomSize = parseFloat(atomSizeEl.value);
  axisLength = parseFloat(axisLenEl.value);

  buildLibrary();
  initEditorUi();
  renderAccountState();
  loadSettings();
  initScene();
  bindPointer();
  bindUI();
  initSheet();

  const params = new URLSearchParams(location.search);
  const pStyle = params.get('style');
  if (pStyle && STYLES[pStyle]) {
    applyStyle(pStyle);
    $('style-switcher').querySelectorAll('.style-chip').forEach(x => x.classList.toggle('active', x.dataset.style === pStyle));
  }
  const pStruct = params.get('struct');
  const startStruct = (pStruct && STRUCTURES.find(s => s.id === pStruct)) || STRUCTURES.find(s => s.id === 'nacl');
  loadStructure(startStruct);
  highlightLibraryCard(startStruct.id);
}

init();
