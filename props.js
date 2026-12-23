'use strict';

/* ============================================================
   晶胞性质图谱数据 + 课本常见晶胞扩展
   参考：人教版（2019）选择性必修2《物质结构与性质》第三章
   温度均为常压（101 kPa）近似值；标注「升华」「分解」者表示常压下不经过液态
   ============================================================ */

function buildSiO2() {
  // 简化的 β-石英共价网络：Si 占据金刚石型位置，O 位于相邻 Si—Si 连线中点
  const siFrac = CORNERS.concat(FACES).concat(TETRA_HALF);
  const dirs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
  const seen = new Set();
  const atoms = atomsFrom('Si', siFrac);
  siFrac.forEach(f => dirs.forEach(d => {
    const o = [f[0]+d[0]/4, f[1]+d[1]/4, f[2]+d[2]/4];
    const w = o.map(x => ((x % 1) + 1) % 1);
    const key = w.map(x => Math.round(x * 1000)).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    atoms.push({ el: 'O', frac: w, pos: cubic(w) });
  }));
  return atoms;
}

function buildDiatomicFCC(el, off) {
  const sites = [[0,0,0],[0,0.5,0.5],[0.5,0,0.5],[0.5,0.5,0]];
  const dirs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(d => d.map(x => x / Math.sqrt(3)));
  const atoms = [];
  sites.forEach((s, i) => {
    const d = dirs[i];
    const a = [s[0]+d[0]*off, s[1]+d[1]*off, s[2]+d[2]*off];
    const b = [s[0]-d[0]*off, s[1]-d[1]*off, s[2]-d[2]*off];
    atoms.push({ el, frac: a, pos: cubic(a) });
    atoms.push({ el, frac: b, pos: cubic(b) });
  });
  return atoms;
}

function buildP4() {
  const sites = [[0,0,0],[0,0.5,0.5],[0.5,0,0.5],[0.5,0.5,0]];
  const dirs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(d => d.map(x => x * 0.11));
  const atoms = [];
  sites.forEach(s => dirs.forEach(d => {
    const f = [s[0]+d[0], s[1]+d[1], s[2]+d[2]];
    atoms.push({ el: 'P', frac: f, pos: cubic(f) });
  }));
  return atoms;
}

function buildHexLayer(pairs, a, c, repeats) {
  const atoms = [];
  const rep = repeats || 2;
  for (let u = 0; u < rep; u++) for (let v = 0; v < rep; v++) {
    pairs.forEach(([el, du, dv, dw]) => {
      const frac = [u + du, v + dv, dw];
      atoms.push({ el, frac, pos: hexCart(a, c, u + du, v + dv, dw) });
    });
  }
  return atoms;
}

const EXTRA_STRUCTURES = [
  { id:'si',     name:'晶体硅',            formula:'Si',     category:'共价晶体', desc:'金刚石型 sp³ 空间网状结构，半导体', frame:'cubic', scale:4/543, build(){ return atomsFrom('Si', CORNERS.concat(FACES).concat(TETRA_HALF)); } },
  { id:'sic',    name:'碳化硅（金刚砂）',  formula:'SiC',    category:'共价晶体', desc:'Si、C 交替的闪锌矿型空间网状结构', frame:'cubic', scale:4/436, build(){ return atomsFrom('Si', CORNERS.concat(FACES)).concat(atomsFrom('C', TETRA_HALF)); } },
  { id:'sio2',   name:'二氧化硅（石英）',  formula:'SiO₂',   category:'共价晶体', desc:'SiO₄ 四面体共顶连成螺旋网，无独立分子', frame:'cubic', scale:4/500, build:buildSiO2 },
  { id:'ice',    name:'冰（Ih）',          formula:'H₂O',    category:'分子晶体', desc:'六方氢键开放网络，每个水分子 4 个氢键', frame:'hex',   scale:2.0/452, build(){ return buildHexLayer([['O',0,0,0],['O',1/3,2/3,0.5]], 2.0, 3.26, 2); } },
  { id:'i2',     name:'碘',                formula:'I₂',     category:'分子晶体', desc:'I₂ 双原子分子面心立方排列，易升华', frame:'cubic', scale:4/715, build(){ return buildDiatomicFCC('I', 0.14); } },
  { id:'c60',    name:'富勒烯 C₆₀',        formula:'C₆₀',    category:'分子晶体', desc:'C₆₀ 足球烯分子面心立方堆积', frame:'cubic', scale:4/1414, build(){ return atomsFrom('C', CORNERS.concat(FACES)); } },
  { id:'p4',     name:'白磷',              formula:'P₄',     category:'分子晶体', desc:'P₄ 正四面体分子面心立方排列，熔点很低', frame:'cubic', scale:4/1851, build:buildP4 },
  { id:'mgo',    name:'氧化镁',            formula:'MgO',    category:'离子晶体', desc:'NaCl 型，Mg²⁺ 与 O²⁻ 电荷高，晶格能大', frame:'cubic', scale:4/421, build(){ return atomsFrom('O', CORNERS.concat(FACES)).concat(atomsFrom('Mg', EDGES.concat([[0.5,0.5,0.5]]))); } },
  { id:'batio3', name:'钛酸钡',            formula:'BaTiO₃', category:'离子晶体', desc:'钙钛矿型，Ti⁴⁺ 偏移产生自发极化（铁电性）', frame:'cubic', scale:4/399, build(){ return atomsFrom('Ba', CORNERS).concat(atomsFrom('Ti', [[0.5,0.5,0.5]])).concat(atomsFrom('O', FACES)); } },
  { id:'cu',     name:'铜',                formula:'Cu',     category:'金属晶体', desc:'面心立方最密堆积，导电导热性极佳', frame:'cubic', scale:4/361, build(){ return atomsFrom('Cu', CORNERS.concat(FACES)); } },
  { id:'al',     name:'铝',                formula:'Al',     category:'金属晶体', desc:'面心立方最密堆积，轻金属、延展性好', frame:'cubic', scale:4/405, build(){ return atomsFrom('Al', CORNERS.concat(FACES)); } },
  { id:'fe',     name:'铁（α-Fe）',        formula:'Fe',     category:'金属晶体', desc:'体心立方，具有铁磁性', frame:'cubic', scale:4/287, build(){ return atomsFrom('Fe', CORNERS.concat([[0.5,0.5,0.5]])); } },
  { id:'w',      name:'钨',                formula:'W',      category:'金属晶体', desc:'体心立方，熔点最高的金属（3422 ℃）', frame:'cubic', scale:4/316, build(){ return atomsFrom('W', CORNERS.concat([[0.5,0.5,0.5]])); } },
  { id:'po',     name:'钋（α-Po）',        formula:'Po',     category:'金属晶体', desc:'唯一的简单立方金属单质，配位数 6', frame:'cubic', scale:4/335, build(){ return atomsFrom('Po', CORNERS); } },
  { id:'bn',     name:'六方氮化硼',        formula:'h-BN',   category:'混合型晶体', desc:'类石墨层状结构，白色、润滑但绝缘（白石墨）', frame:'hex', scale:2.0/250, build(){ return buildHexLayer([['B',0,0,0],['N',1/3,2/3,0],['N',0,0,0.5],['B',2/3,1/3,0.5]], 2.0, 5.4, 2); } },
  { id:'mos2',   name:'二硫化钼',          formula:'MoS₂',   category:'混合型晶体', desc:'S—Mo—S 三明治层状结构，优良固体润滑剂', frame:'hex', scale:2.0/316, build(){ return buildHexLayer([['Mo',0,0,0],['S',0,0,0.12],['S',0,0,0.88],['Mo',1/3,2/3,0.5],['S',1/3,2/3,0.62],['S',1/3,2/3,0.38]], 2.0, 7.8, 2); } },
];

/* ---------- 性质图谱：每条 features 绑定一个 Canvas 动画 demo ----------
   字段：type 晶体类型 / particles 构成微粒 / force 微粒间作用力 / meltBreak 熔化克服的作用力
   mp 熔点 / bp 沸点 / hardness 硬度 / density 密度 / electric 导电性 / coord 配位数
   dissolve 溶解性 / z 晶胞内微粒数 / summary 结构一句话
   features: [{ title, text, demo, opts?, tag }]
*/
const PROPERTY_DATA = {
  sc: {
    type:'金属晶体', particles:'金属阳离子 + 自由电子', force:'金属键（无方向性、无饱和性）', meltBreak:'金属键',
    mp:'钋 254 ℃（代表单质）', bp:'钋 962 ℃', hardness:'较低', density:'钋 9.20 g/cm³',
    electric:'良好（自由电子定向移动）', coord:'6', dissolve:'不溶（部分与水反应）', z:'Z = 1',
    summary:'仅 8 个顶点有原子，空间利用率 52.4%，是配位数最低的金属堆积。',
    features:[
      { title:'简单立方的现实代表——钋', text:'理论上有 8 种堆积方式，但金属单质中只有 α-钋采取简单立方。配位数只有 6、空隙大，所以空间利用率低，金属键较弱。', demo:'packing', opts:{focus:'sc'}, tag:'结构特例' },
      { title:'自由电子与金属导电', text:'金属阳离子浸在「电子气」中，外加电场时自由电子定向移动形成电流；温度升高晶格振动加剧，电阻反而增大。', demo:'metal-conduct', tag:'典型性质' },
    ],
  },
  bcc: {
    type:'金属晶体', particles:'金属阳离子 + 自由电子', force:'金属键', meltBreak:'金属键',
    mp:'铁 1538 ℃ · 钨 3422 ℃ · 钠 97.8 ℃', bp:'铁 2862 ℃ · 钨 5555 ℃', hardness:'铁莫氏 4 · 钨 7.5', density:'铁 7.87 · 钨 19.25 g/cm³',
    electric:'良好（Ag > Cu > Al）', coord:'8', dissolve:'不溶于水', z:'Z = 2',
    summary:'顶点 + 体心各 1 个原子，空间利用率 68.0%，碱金属与钨、铁均采用此结构。',
    features:[
      { title:'金属延展性：滑移而不断裂', text:'受外力时阳离子层发生相对滑移，但自由电子气会立刻重新「胶合」新位置，金属键没有方向性，因此能拉成丝、压成片。', demo:'metal-ductile', tag:'结构→性质' },
      { title:'金属熔点差异极大', text:'钨 3422 ℃（熔点最高的金属），而同族的钠仅 97.8 ℃。金属键强弱由阳离子半径与价电子数决定，不可一概而论。', demo:'metal-mp', tag:'易错点' },
      { title:'铁磁性（α-Fe 特有）', text:'铁、钴、镍内部存在自发磁化的「磁畴」，外磁场作用下磁畴转向并合并，表现出强磁性；加热到居里温度（铁 770 ℃）后磁性消失。', demo:'magnetic', tag:'特殊性质' },
    ],
  },
  fcc: {
    type:'金属晶体', particles:'金属阳离子 + 自由电子', force:'金属键', meltBreak:'金属键',
    mp:'铜 1084.6 ℃ · 铝 660.3 ℃', bp:'铜 2562 ℃ · 铝 2327 ℃', hardness:'铜莫氏 3 · 铝 2.75', density:'铜 8.96 · 铝 2.70 g/cm³',
    electric:'极佳（铜仅次于银）', coord:'12', dissolve:'不溶于水', z:'Z = 4',
    summary:'顶点 + 面心，空间利用率 74.0%（最密堆积），又称立方最密堆积 A1。',
    features:[
      { title:'最密堆积与四面体/八面体空隙', text:'A、B、C 三层按 ABCABC… 堆积，配位数 12，空间利用率 74%；其中存在四面体空隙与八面体空隙，是离子晶体结构的基础。', demo:'packing', opts:{focus:'fcc'}, tag:'结构规律' },
      { title:'导电导热与自由电子', text:'离域电子既能定向迁移导电，又能快速传递动能导热；铜、铝因此被大量用作导线和散热材料。', demo:'metal-conduct', tag:'典型性质' },
      { title:'金属延展性', text:'密堆积晶面可沿特定方向滑移，自由电子维系结合，故铜可拉成极细铜丝、金可锤成极薄金箔。', demo:'metal-ductile', tag:'典型性质' },
    ],
  },
  nacl: {
    type:'离子晶体', particles:'Na⁺ 与 Cl⁻', force:'离子键（静电作用，无方向性/饱和性）', meltBreak:'离子键',
    mp:'801 ℃', bp:'1465 ℃', hardness:'莫氏 2.5', density:'2.16 g/cm³',
    electric:'固态不导电；熔融或水溶液导电', coord:'Na⁺ 6 : Cl⁻ 6', dissolve:'易溶于水，难溶于有机溶剂', z:'Z = 4（4 Na⁺ + 4 Cl⁻）',
    summary:'Cl⁻ 面心立方，Na⁺ 填满全部 12 个棱心 + 体心（八面体空隙）。',
    features:[
      { title:'硬而脆：错层后同号相斥而解理', text:'受冲击使离子层错动半个晶格，原本异号相邻的 Na⁺/Cl⁻ 变成同号相邻，强烈排斥使晶体沿解理面碎裂——这就是离子晶体「硬而脆」的根源。', demo:'ionic-brittle', tag:'结构→性质' },
      { title:'固态绝缘、熔融导电', text:'固态离子被固定在晶格结点，只能振动；加热到 801 ℃ 熔化（或溶于水）后产生自由移动的离子，接通电源即可导电。', demo:'ionic-conduct', tag:'核心考点' },
      { title:'配位数 6 : 6 与半径比', text:'r(Na⁺)/r(Cl⁻) ≈ 0.525，落在 0.414~0.732 区间，故形成八面体配位（6:6）；半径比更大时配位数升高。', demo:'coordination', opts:{focus:'nacl'}, tag:'结构规律' },
      { title:'离子键强弱决定熔点', text:'U ∝ Z⁺Z⁻/(r⁺+r⁻)。MgO 中离子电荷 ±2 且半径更小，晶格能远大于 NaCl，故熔点 2852 ℃ ≫ 801 ℃。', demo:'lattice-energy', tag:'规律对比' },
    ],
  },
  cscl: {
    type:'离子晶体', particles:'Cs⁺ 与 Cl⁻', force:'离子键', meltBreak:'离子键',
    mp:'645 ℃', bp:'1290 ℃', hardness:'莫氏 2.5', density:'3.99 g/cm³',
    electric:'固态不导电；熔融或水溶液导电', coord:'Cs⁺ 8 : Cl⁻ 8', dissolve:'易溶于水', z:'Z = 1',
    summary:'Cl⁻ 在 8 个顶点，Cs⁺ 在体心；注意它不是体心立方金属！',
    features:[
      { title:'配位数 8 : 8 的立方配位', text:'r(Cs⁺)/r(Cl⁻) ≈ 0.934 > 0.732，阳离子足够大，可同时接触 8 个 Cl⁻，形成立方体配位，与 NaCl 的 6:6 不同。', demo:'coordination', opts:{focus:'cscl'}, tag:'易错点' },
      { title:'熔点低于 NaCl 的原因', text:'Cs⁺ 半径（174 pm）大于 Na⁺（102 pm），核间距增大、离子键变弱，所以 CsCl 熔点 645 ℃ < NaCl 801 ℃。', demo:'lattice-energy', opts:{focus:'cscl'}, tag:'规律对比' },
      { title:'离子晶体的脆性与导电', text:'离子键强而无方向性：受压错位即同号排斥而碎裂；熔融后离子自由移动才能导电。', demo:'ionic-brittle', tag:'典型性质' },
    ],
  },
  caf2: {
    type:'离子晶体', particles:'Ca²⁺ 与 F⁻', force:'离子键', meltBreak:'离子键',
    mp:'1418 ℃', bp:'2533 ℃', hardness:'莫氏 4', density:'3.18 g/cm³',
    electric:'固态不导电；熔融或水溶液导电', coord:'Ca²⁺ 8 : F⁻ 4', dissolve:'微溶于水', z:'Z = 4',
    summary:'萤石型：Ca²⁺ 面心立方，F⁻ 占据全部 8 个四面体空隙。',
    features:[
      { title:'8 : 4 配位与化学式推导', text:'Ca²⁺ 周围有 8 个 F⁻（立方体），F⁻ 周围有 4 个 Ca²⁺（四面体），配位数之比 8:4 = 2:1，正好对应 CaF₂。', demo:'coordination', opts:{focus:'caf2'}, tag:'结构计算' },
      { title:'晶胞均摊法', text:'Ca²⁺：8×1/8 + 6×1/2 = 4；F⁻：8 个全在晶胞内 = 8，故一个晶胞含 4 个 CaF₂。', demo:'unit-cell-count', tag:'必考计算' },
      { title:'离子晶体的熔融导电', text:'CaF₂ 熔点高达 1418 ℃，熔融时 Ca²⁺、F⁻ 可自由迁移，工业上用于电解制氟。', demo:'ionic-conduct', tag:'性质应用' },
    ],
  },
  zns: {
    type:'共价晶体', particles:'Zn 原子与 S 原子（过渡型，常按共价晶体讨论）', force:'Zn—S 共价键（sp³）', meltBreak:'共价键',
    mp:'约 1718 ℃（升华/分解）', bp:'约 1850 ℃（分解）', hardness:'莫氏 3.5~4', density:'4.09 g/cm³',
    electric:'半导体（禁带约 3.6 eV）', coord:'4 : 4', dissolve:'不溶于水', z:'Z = 4',
    summary:'闪锌矿型：S²⁻ 面心立方，Zn²⁺ 只占一半四面体空隙，全部 sp³ 四配位。',
    features:[
      { title:'四面体 4 : 4 配位', text:'与金刚石拓扑相同，只是两种原子交替占据；每个 Zn 被 4 个 S 包围，形成正四面体，最小环为六元环。', demo:'coordination', opts:{focus:'zns'}, tag:'结构规律' },
      { title:'一半四面体空隙的占位规律', text:'面心立方有 8 个四面体空隙，ZnS 只占其中 4 个（相间占据），若全部占满则是 CaF₂ 型（8:4）。', demo:'unit-cell-count', tag:'结构辨析' },
      { title:'空间网状结构与高熔点', text:'熔化需断裂三维共价键，故熔点远高于分子晶体；与 SiO₂、Si 同属四面体网络家族。', demo:'diamond-network', tag:'典型性质' },
    ],
  },
  diamond: {
    type:'共价晶体', particles:'C 原子', force:'C—C 共价键（sp³，键长 154 pm）', meltBreak:'共价键',
    mp:'> 3550 ℃（常压先石墨化）', bp:'约 4827 ℃', hardness:'莫氏 10（天然最硬）', density:'3.51 g/cm³',
    electric:'不导电（无自由电子）', coord:'4（正四面体，键角 109°28′）', dissolve:'不溶于任何常见溶剂', z:'Z = 8',
    summary:'每个 C 以 sp³ 与 4 个 C 成键，向三维延伸成正四面体空间网状结构。',
    features:[
      { title:'三维共价网 → 超高硬度与高熔点', text:'所有原子都由强共价键连成一个「巨分子」，受力时没有可滑移的弱结合面，因此是天然最硬物质；熔化必须断裂大量 C—C 键。', demo:'diamond-network', tag:'结构→性质' },
      { title:'同素异形体对比：金刚石 vs 石墨', text:'同为碳原子，金刚石 sp³ 三维网状 → 硬而绝缘；石墨 sp² 层状 + 离域 π 电子 → 软而导电、可润滑。结构决定性质的最经典范例。', demo:'polymorph', tag:'核心考点' },
      { title:'不导电的原因', text:'价电子全部定域在 4 个 σ 键中，没有可自由移动的电子或离子，因此既不导电也不导热导电（但导热性因晶格振动极佳）。', demo:'diamond-network', opts:{focus:'insulator'}, tag:'易错点' },
    ],
  },
  co2: {
    type:'分子晶体', particles:'CO₂ 分子', force:'分子间作用力（范德华力）', meltBreak:'分子间作用力（不破坏 C=O 键）',
    mp:'-56.6 ℃（需 5.11 atm）', bp:'-78.5 ℃ 常压直接升华', hardness:'很小', density:'约 1.56 g/cm³（-78 ℃）',
    electric:'不导电', coord:'每个分子周围 12 个 CO₂ 分子', dissolve:'能溶于水（部分反应生成碳酸）', z:'Z = 4',
    summary:'CO₂ 线性分子占据面心立方格点，分子内共价键、分子间范德华力。',
    features:[
      { title:'常压易升华，只克服范德华力', text:'干冰受热直接变成气体，CO₂ 分子本身完好无损，只是分子间距拉开——分子晶体熔化/升华破坏的是分子间作用力，不是共价键。', demo:'molecular-sublime', tag:'核心考点' },
      { title:'CO₂ 与 SiO₂ 性质天差地别', text:'CO₂ 是独立小分子（分子晶体，-78.5 ℃ 升华）；SiO₂ 是空间网状共价晶体（1713 ℃ 熔化）。化学式相似≠晶体类型相同。', demo:'network-vs-molecular', tag:'高频易错' },
      { title:'分子晶体的熔沸点规律', text:'组成结构相似时相对分子质量越大范德华力越强；有氢键则反常偏高。拖动温度尺可对比各类晶体的熔化先后。', demo:'mp-compare', tag:'规律总结' },
    ],
  },
  perovskite: {
    type:'离子晶体', particles:'Ca²⁺、Ti⁴⁺、O²⁻', force:'离子键 + 部分共价性', meltBreak:'离子键',
    mp:'约 1975 ℃（分解）', bp:'分解', hardness:'莫氏约 5.5', density:'约 4.10 g/cm³',
    electric:'固态绝缘（掺杂后可作半导体/离子导体）', coord:'Ca²⁺ 12 : Ti⁴⁺ 6 : O²⁻ 2/6', dissolve:'不溶于水', z:'Z = 1',
    summary:'ABX₃ 型：A(Ca²⁺) 在顶点、B(Ti⁴⁺) 在体心、X(O²⁻) 在面心，TiO₆ 八面体共顶连接。',
    features:[
      { title:'八面体共顶的三维骨架', text:'体心 Ti⁴⁺ 被 6 个面心 O²⁻ 包围成 TiO₆ 八面体，相邻八面体共用一个顶点 O²⁻，Ca²⁺ 填在 12 配位的立方空隙中。', demo:'coordination', opts:{focus:'perovskite'}, tag:'结构解析' },
      { title:'晶胞均摊法求化学式', text:'Ca：8×1/8 = 1；Ti：1（体心）；O：6×1/2 = 3 → CaTiO₃。这是均摊法最经典的练习之一。', demo:'unit-cell-count', tag:'必考计算' },
      { title:'钙钛矿的铁电与光伏应用', text:'Ti⁴⁺ 稍偏离八面体中心即产生自发极化（铁电性）；依靠容忍因子可容纳多种 A、B 离子，衍生出 BaTiO₃、CH₃NH₃PbI₃ 光伏材料。', demo:'perovskite', tag:'前沿应用' },
    ],
  },
  kcaf3: {
    type:'离子晶体', particles:'K⁺、Ca²⁺、F⁻', force:'离子键', meltBreak:'离子键',
    mp:'约 1300 ℃（高温稳定）', bp:'高温分解', hardness:'较高', density:'约 3.0 g/cm³',
    electric:'固态不导电；熔融可导电', coord:'K⁺ 12 : Ca²⁺ 6 : F⁻', dissolve:'微溶', z:'Z = 1',
    summary:'钙钛矿型 KCaF₃：K⁺ 顶点、Ca²⁺ 体心、F⁻ 面心（与 CaTiO₃ 同型）。',
    features:[
      { title:'与 CaTiO₃ 同构的 ABX₃ 钙钛矿', text:'把 Ca²⁺→K⁺、Ti⁴⁺→Ca²⁺、O²⁻→F⁻ 即得到 KCaF₃；只要 A、B、X 电荷与半径满足容忍因子，就能形成同一骨架。', demo:'perovskite', tag:'结构迁移' },
      { title:'配位数与化学式', text:'体心 Ca²⁺ 被 6 个面心 F⁻ 八面体配位，顶点 K⁺ 与 12 个 F⁻ 相邻；均摊得 K : Ca : F = 1 : 1 : 3。', demo:'coordination', opts:{focus:'perovskite'}, tag:'结构计算' },
      { title:'离子晶体的脆性与熔融导电', text:'受外力错位后同号离子相邻而碎裂；熔化后离子自由移动可导电。', demo:'ionic-brittle', tag:'典型性质' },
    ],
  },
  graphite: {
    type:'混合型晶体', particles:'C 原子（层内 sp² + 离域 π 电子）', force:'层内 C—C 共价键 + 大 π 键；层间范德华力', meltBreak:'层内强共价键',
    mp:'约 3652~3850 ℃（常压直接升华）', bp:'约 4827 ℃', hardness:'莫氏 1~2（层间极软；层内很强）', density:'2.26 g/cm³',
    electric:'沿层面良好导电，垂直层面几乎绝缘（各向异性）', coord:'层内 3（平面六元环）', dissolve:'不溶于水和有机溶剂', z:'层状六方，层间距 335 pm',
    summary:'层内 sp² 共价六元网 + 离域大 π 键，层间仅靠微弱范德华力结合。',
    features:[
      { title:'易滑动 · 润滑性（层间范德华力弱）', text:'层内 C—C 键长 142 pm、键能很大，但层间距 335 pm，只靠范德华力维系（约为共价键的 1/100）。轻轻一推层与层便相对滑移，所以石墨质软、有滑腻感，可作润滑剂和铅笔芯。', demo:'graphite-slide', tag:'核心考点' },
      { title:'导电性 · 各向异性（离域大 π 电子）', text:'每个 C 用 3 个 sp² 轨道成 σ 键，剩余 1 个 2p 电子形成遍及整层的离域大 π 键，电子可沿层面自由移动；层间距大，电子难以跨层跃迁，故沿层导电、垂直层绝缘。', demo:'graphite-conduct', tag:'核心考点' },
      { title:'熔点反常高于金刚石', text:'石墨层内 C—C 键长 142 pm < 金刚石 154 pm，键能更大；熔化/升华需破坏层内 covalent 键，所以石墨熔点（约 3652~3850 ℃）反而高于金刚石（3550 ℃），更稳定。', demo:'polymorph', tag:'高频易错' },
      { title:'混合型晶体：三种作用力并存', text:'层内共价键（共价晶体特征）、层间范德华力（分子晶体特征）、离域电子可导电（金属晶体特征），因此石墨不属于四大晶体中的任何单一类型，而称「混合型晶体」。', demo:'graphite-slide', opts:{variant:'compare'}, tag:'概念辨析' },
    ],
  },
  hcp: {
    type:'金属晶体', particles:'金属阳离子 + 自由电子', force:'金属键', meltBreak:'金属键',
    mp:'镁 650 ℃ · 锌 419.5 ℃ · 钛 1668 ℃', bp:'镁 1091 ℃ · 锌 907 ℃', hardness:'镁莫氏 2.5', density:'镁 1.74 · 锌 7.14 g/cm³',
    electric:'良好', coord:'12', dissolve:'不溶于水', z:'Z = 6（常规六方晶胞）',
    summary:'ABAB… 两层交替最密堆积，配位数 12，空间利用率 74.0%。',
    features:[
      { title:'ABAB 最密堆积与空隙', text:'第一层 A，第二层 B 填在 A 层三角形空隙上，第三层回到 A 正上方，形成六方对称；四面体与八面体空隙各占一定比例。', demo:'packing', opts:{focus:'hcp'}, tag:'结构规律' },
      { title:'金属延展性与滑移系', text:'金属键无方向性，密排面滑移后自由电子重新粘合，故镁、锌可塑性变形（hcp 滑移系少于 fcc，室温塑性 weaker）。', demo:'metal-ductile', tag:'典型性质' },
    ],
  },
  si: {
    type:'共价晶体', particles:'Si 原子', force:'Si—Si 共价键（sp³，键长 235 pm）', meltBreak:'共价键',
    mp:'1414 ℃', bp:'3265 ℃', hardness:'莫氏 7', density:'2.33 g/cm³',
    electric:'半导体（禁带 1.12 eV，导电性随温度升高而增强）', coord:'4（正四面体）', dissolve:'不溶于水', z:'Z = 8',
    summary:'与金刚石同型的 sp³ 空间网状结构，但 Si—Si 键长更长、键能更小。',
    features:[
      { title:'半导体特性：升温反而更导电', text:'价带与导带之间禁带较窄（1.12 eV）。温度升高或光照时部分电子跃迁到导带，同时留下空穴，载流子增多，导电性增强——与金属（升温电阻增大）恰好相反。', demo:'semiconductor', tag:'特殊性质' },
      { title:'熔点低于金刚石的原因', text:'原子半径 Si > C，Si—Si 键长 235 pm > C—C 154 pm，键能较小，故熔点 1414 ℃ < 3550 ℃。同族共价晶体熔点：金刚石 > 碳化硅 > 晶体硅。', demo:'mp-compare', tag:'规律对比' },
      { title:'三维共价网与高硬度', text:'每个 Si 与 4 个 Si 以共价键相连成空间网状，熔化需断键，因此硬度大、熔点高、不溶于常见溶剂。', demo:'diamond-network', tag:'典型性质' },
    ],
  },
  sic: {
    type:'共价晶体', particles:'Si 原子与 C 原子', force:'Si—C 共价键（sp³）', meltBreak:'共价键',
    mp:'约 2730 ℃（常压分解/升华）', bp:'约 2830 ℃（分解）', hardness:'莫氏 9.5', density:'3.21 g/cm³',
    electric:'半导体（宽禁带约 3.2 eV）', coord:'4 : 4（四面体）', dissolve:'不溶于水', z:'Z = 4',
    summary:'闪锌矿型三维共价网，Si 与 C 交替以 sp³ 成键，俗称金刚砂。',
    features:[
      { title:'熔点介于金刚石与晶体硅之间', text:'键长 C—C (154 pm) < C—Si (188 pm) < Si—Si (235 pm)，键能依次减小，故熔点与硬度：金刚石 > SiC > 晶体硅。', demo:'mp-compare', tag:'规律对比' },
      { title:'高硬度、耐高温、耐磨', text:'三维共价网使其硬度接近金刚石（莫氏 9.5），用作砂轮、磨料、高温结构陶瓷与第三代半导体功率器件。', demo:'diamond-network', tag:'性质应用' },
      { title:'四配位四面体结构', text:'每个 C 周围 4 个 Si、每个 Si 周围 4 个 C，与闪锌矿 ZnS 拓扑相同，是「共价晶体四配位家族」成员。', demo:'coordination', opts:{focus:'zns'}, tag:'结构规律' },
    ],
  },
  sio2: {
    type:'共价晶体', particles:'Si 原子与 O 原子（不存在 SiO₂ 分子）', force:'Si—O 共价键（键能约 460 kJ/mol）', meltBreak:'共价键',
    mp:'约 1713 ℃（石英）', bp:'约 2950 ℃', hardness:'莫氏 7', density:'2.65 g/cm³',
    electric:'不导电（石英为优良绝缘体，具压电性）', coord:'Si 4 : O 2', dissolve:'不溶于水（除 HF）', z:'每 1 个 Si 对应 2 个 O',
    summary:'每个 Si 位于 SiO₄ 四面体中心，每个 O 桥连两个 Si，向空间延伸成网状。',
    features:[
      { title:'SiO₂ 晶体里没有「SiO₂ 分子」', text:'化学式只表示 Si : O = 1 : 2 的原子个数比。1 mol SiO₂ 中含 4 mol Si—O 键，整个晶体是一个巨大共价网状「分子」。', demo:'network-vs-molecular', tag:'高频易错' },
      { title:'与干冰 CO₂ 的本质区别', text:'C 半径小，能与 O 形成稳定双键，得到独立 CO₂ 分子（分子晶体）；Si 半径大，倾向形成 4 个 Si—O 单键桥连成网（共价晶体），故熔点 1713 ℃ vs -78.5 ℃ 升华。', demo:'network-vs-molecular', tag:'核心对比' },
      { title:'石英的压电性', text:'SiO₄ 四面体螺旋排列使 α-石英无对称中心，受压产生电荷、加电场发生形变，用于石英钟晶振与传感器。', demo:'perovskite', opts:{focus:'piezo'}, tag:'特殊性质' },
    ],
  },
  ice: {
    type:'分子晶体', particles:'H₂O 分子', force:'分子间氢键（每分子最多 4 个）', meltBreak:'部分氢键 + 范德华力',
    mp:'0 ℃', bp:'100 ℃', hardness:'莫氏 1.5', density:'0.917 g/cm³（0 ℃）',
    electric:'纯冰几乎不导电', coord:'每个 H₂O 氢键配位 4', dissolve:'与水互溶', z:'六方 Ih',
    summary:'水分子通过四面体氢键形成有空隙的六方开放网络。',
    features:[
      { title:'密度反常：冰浮在水面', text:'冰中每个 H₂O 用 4 个氢键固定成开放的四面体骨架，分子间留出较大空隙，密度 0.917 < 液态水 1.00 g/cm³；融化后部分氢键断裂、分子填入空隙，体积反而缩小、密度增大。', demo:'hydrogen-bond', tag:'核心考点' },
      { title:'氢键使熔沸点反常偏高', text:'同主族氢化物沸点 H₂O(100 ℃) ≫ H₂S(-60.3 ℃)，因为水分子间能形成较强的氢键；拆除氢键需要额外能量。', demo:'hydrogen-bond', opts:{focus:'bp'}, tag:'规律对比' },
      { title:'分子晶体：熔化不破坏 O—H 共价键', text:'冰熔化只破坏部分分子间氢键，H₂O 分子本身保持完整，因此液态水仍由 H₂O 分子构成。', demo:'molecular-sublime', opts:{focus:'ice'}, tag:'核心概念' },
    ],
  },
  i2: {
    type:'分子晶体', particles:'I₂ 分子', force:'范德华力（色散力为主）', meltBreak:'分子间作用力',
    mp:'113.7 ℃', bp:'184.4 ℃（易升华）', hardness:'很软、脆', density:'4.93 g/cm³',
    electric:'不导电', coord:'每个 I₂ 周围 12 个 I₂ 分子', dissolve:'微溶于水，易溶于 CCl₄/酒精', z:'Z = 4（4 个 I₂ 分子）',
    summary:'I₂ 双原子分子面心立方排列，相对分子质量大、色散力强，加热易升华成紫色蒸气。',
    features:[
      { title:'加热易升华（碘锤实验）', text:'I₂ 分子间只有较弱的范德华力，受热直接脱离晶格变成紫色蒸气，冷却又凝华成晶体；整个过程 I—I 共价键不断裂。', demo:'molecular-sublime', tag:'经典实验' },
      { title:'卤素单质熔沸点递变', text:'F₂ < Cl₂ < Br₂ < I₂：组成结构相似时相对分子质量越大，电子云越易变形，色散力越强，熔沸点越高。', demo:'mp-compare', tag:'规律总结' },
      { title:'相似相溶', text:'I₂ 为非极性分子，微溶于极性溶剂水，易溶于非极性溶剂 CCl₄、苯（呈紫红色）。', demo:'molecular-sublime', opts:{focus:'solubility'}, tag:'性质拓展' },
    ],
  },
  c60: {
    type:'分子晶体', particles:'C₆₀ 分子（足球烯）', force:'分子间范德华力', meltBreak:'分子间作用力',
    mp:'约 600 ℃ 升华（常压不熔化）', bp:'升华', hardness:'分子晶体较软（掺碱金属后可超导）', density:'约 1.65 g/cm³',
    electric:'纯 C₆₀ 绝缘；K₃C₆₀ 等为超导体', coord:'面心立方，每分子 12 个近邻', dissolve:'不溶于水，溶于甲苯/CS₂', z:'Z = 4',
    summary:'60 个碳原子以五元环/六元环围成足球状分子，分子再作面心立方堆积。',
    features:[
      { title:'分子晶体却由碳原子组成', text:'判断晶体类型不看元素种类，而看微粒间作用力。C₆₀ 以独立分子存在，分子间是范德华力，所以是分子晶体；石墨、金刚石才是碳的共价/混合型晶体。', demo:'polymorph', opts:{focus:'c60'}, tag:'易错点' },
      { title:'升华只克服范德华力', text:'足球状 C₆₀ 分子内部是强共价键，但分子间作用力弱，加热易升华而分子骨架不散。', demo:'molecular-sublime', tag:'典型性质' },
      { title:'碱金属掺杂可超导', text:'C₆₀ 分子可接纳电子；掺杂 K、Rb 后形成 K₃C₆₀ 等离子化合物，在低温下表现出超导性。', demo:'mp-compare', opts:{focus:'mol'}, tag:'前沿应用' },
    ],
  },
  p4: {
    type:'分子晶体', particles:'P₄ 正四面体分子', force:'范德华力', meltBreak:'分子间作用力',
    mp:'44.1 ℃', bp:'280.5 ℃', hardness:'很软（蜡状）', density:'1.82 g/cm³',
    electric:'不导电', coord:'分子内 P—P 键角 60°', dissolve:'不溶于水，易溶于 CS₂', z:'Z = 4（4 个 P₄ 分子）',
    summary:'4 个 P 原子构成张力很大的正四面体分子，分子间作用力弱。',
    features:[
      { title:'低熔点与分子晶体本质', text:'白磷 44.1 ℃ 即熔化，只需克服范德华力；分子内 P—P 共价键并不断裂。因键角 60° 远小于正常键角，张力大、化学性质活泼、易自燃。', demo:'molecular-sublime', tag:'典型性质' },
      { title:'第三周期单质熔点峰值在 Si', text:'Na 98 ℃ → Mg 650 ℃ → Al 660 ℃ → Si 1414 ℃（共价晶体峰值）→ P₄ 44 ℃ → S₈ 115 ℃ → Cl₂ -102 ℃，是判断晶体类型的经典数据链。', demo:'mp-compare', tag:'规律总结' },
    ],
  },
  mgo: {
    type:'离子晶体', particles:'Mg²⁺ 与 O²⁻', force:'离子键（强静电作用）', meltBreak:'离子键',
    mp:'2852 ℃', bp:'约 3600 ℃', hardness:'莫氏 5.5', density:'3.58 g/cm³',
    electric:'固态不导电；熔融导电', coord:'6 : 6（NaCl 型）', dissolve:'微溶于水（缓慢生成 Mg(OH)₂）', z:'Z = 4',
    summary:'NaCl 型结构，但离子电荷为 ±2 且半径更小，晶格能 3791 kJ/mol。',
    features:[
      { title:'为什么 MgO 熔点远高于 NaCl', text:'晶格能 U ∝ Z⁺Z⁻/(r⁺+r⁻)。MgO 的 Z⁺Z⁻ = 4（NaCl 为 1），且 Mg²⁺、O²⁻ 半径更小，晶格能 3791 vs 785 kJ/mol，熔点 2852 ℃ vs 801 ℃。', demo:'lattice-energy', tag:'核心考点' },
      { title:'高熔点耐火材料', text:'MgO 熔点甚至高于 SiO₂（1713 ℃），说明「共价晶体熔点一定高于离子晶体」是错的，必须比较具体晶格能与键能。', demo:'mp-compare', tag:'易错点' },
      { title:'离子晶体硬而脆', text:'受冲击错位后同号离子相邻排斥而碎裂；熔融后离子自由移动可导电。', demo:'ionic-brittle', tag:'典型性质' },
    ],
  },
  batio3: {
    type:'离子晶体', particles:'Ba²⁺、Ti⁴⁺、O²⁻', force:'离子键 + 共价性（Ti—O）', meltBreak:'离子键',
    mp:'约 1625 ℃', bp:'分解', hardness:'较高（陶瓷）', density:'6.02 g/cm³',
    electric:'铁电体、压电陶瓷（绝缘体）', coord:'Ba²⁺ 12 : Ti⁴⁺ 6', dissolve:'不溶于水', z:'Z = 1',
    summary:'钙钛矿型铁电体：室温下 Ti⁴⁺ 偏离 O₆ 八面体中心，产生自发极化。',
    features:[
      { title:'铁电性：中心离子偏移产生偶极', text:'Ti⁴⁺ 半径小、电荷高，在 TiO₆ 八面体中偏离几何中心，正负电荷重心不重合，形成自发极化；外加电场可使极化方向翻转。', demo:'perovskite', tag:'特殊性质' },
      { title:'压电效应：机械能与电能互转', text:'加压使 Ti⁴⁺ 进一步位移，表面出现电荷（正压电效应）；加电压则晶体形变（逆压电效应），用于超声探头、点火器与蜂鸣器。', demo:'perovskite', opts:{focus:'piezo'}, tag:'性质应用' },
      { title:'钙钛矿骨架与均摊法', text:'Ba²⁺ 顶点 8×1/8=1，Ti⁴⁺ 体心=1，O²⁻ 面心 6×1/2=3 → BaTiO₃；与 CaTiO₃、KCaF₃ 同型。', demo:'unit-cell-count', tag:'必考计算' },
    ],
  },
  cu: {
    type:'金属晶体', particles:'Cu²⁺/Cu 原子实 + 自由电子', force:'金属键（电子气）', meltBreak:'金属键',
    mp:'1084.6 ℃', bp:'2562 ℃', hardness:'莫氏 3', density:'8.96 g/cm³',
    electric:'导电性第 2（仅次于 Ag），导热极佳', coord:'12（面心立方最密堆积）', dissolve:'不溶于水和稀酸', z:'Z = 4',
    summary:'面心立方最密堆积，一个 4s 电子脱离成为自由电子气。',
    features:[
      { title:'自由电子气与导电导热', text:'外加电场下自由电子定向移动形成电流；自由电子也快速传递热量，铜因此是电线与散热器的首选材料。', demo:'metal-conduct', tag:'结构→性质' },
      { title:'延展性：可拉成细铜丝', text:'Cu 原子层滑移后，离域电子依旧把金属阳离子「胶合」在一起，金属键无方向性，故延展性优异。', demo:'metal-ductile', tag:'典型性质' },
      { title:'金属键强弱与熔点', text:'Cu 的价电子数比 Na 多、半径更小，金属键更强，熔点 1084.6 ℃ ≫ Na 97.8 ℃。', demo:'metal-mp', tag:'规律对比' },
    ],
  },
  al: {
    type:'金属晶体', particles:'Al³⁺ + 自由电子', force:'金属键', meltBreak:'金属键',
    mp:'660.3 ℃', bp:'2327 ℃', hardness:'莫氏 2.75', density:'2.70 g/cm³',
    electric:'导电性第 3（约为铜的 61%，但更轻）', coord:'12（FCC）', dissolve:'不溶于水（表面有致密氧化膜）', z:'Z = 4',
    summary:'面心立方最密堆积，3 个价电子参与形成电子气，轻且导电好。',
    features:[
      { title:'同周期金属熔点 Na < Mg < Al', text:'价电子数 1→2→3 递增、原子半径递减，金属键依次增强，熔点 97.8 → 650 → 660 ℃、硬度增大。', demo:'metal-mp', tag:'核心规律' },
      { title:'轻金属 + 导电 + 抗腐蚀', text:'密度仅 2.70 g/cm³，表面形成致密 Al₂O₃ 薄膜阻止进一步氧化，是高压输电线与航空材料的重要选择。', demo:'metal-conduct', tag:'性质应用' },
      { title:'延展性', text:'面心立方有 12 个滑移方向，延展性极佳，可轧成薄铝箔。', demo:'metal-ductile', tag:'典型性质' },
    ],
  },
  fe: {
    type:'金属晶体', particles:'Fe 原子实 + 自由电子', force:'金属键', meltBreak:'金属键',
    mp:'1538 ℃', bp:'2862 ℃', hardness:'莫氏 4（纯铁较软，钢更硬）', density:'7.87 g/cm³',
    electric:'良好', coord:'8（体心立方）', dissolve:'不溶于水', z:'Z = 2',
    summary:'室温 α-Fe 为体心立方；合金化（加 C 等）可显著改变性能。',
    features:[
      { title:'铁磁性：磁畴的转向', text:'铁原子未成对电子产生磁矩，相邻原子自发平行排列形成「磁畴」；外磁场使磁畴合并转向而显强磁性，加热超过 770 ℃（居里点）则退磁。', demo:'magnetic', tag:'特殊性质' },
      { title:'合金熔点低于各组分金属', text:'纯铁 1538 ℃，碳钢约 1300~1400 ℃；合金中原子大小不一破坏规则堆积，通常使熔点降低、硬度增大。', demo:'metal-mp', tag:'规律拓展' },
      { title:'金属延展性', text:'体心立方滑移后由自由电子气维持结合，可锻打、轧制成型。', demo:'metal-ductile', tag:'典型性质' },
    ],
  },
  w: {
    type:'金属晶体', particles:'W 原子实 + 自由电子', force:'金属键（极强）', meltBreak:'金属键',
    mp:'3422 ℃（金属最高）', bp:'5555 ℃', hardness:'莫氏 7.5', density:'19.25 g/cm³',
    electric:'良好（高温稳定）', coord:'8（体心立方）', dissolve:'不溶于水', z:'Z = 2',
    summary:'体心立方，6 个价电子与较小原子半径造就最强金属键。',
    features:[
      { title:'熔点最高的金属', text:'钨的价电子数多（6）、原子半径较小，金属键极强，熔点 3422 ℃ 居所有金属之首，因此用作白炽灯灯丝、火箭喷嘴与高温电极。', demo:'metal-mp', tag:'金属之最' },
      { title:'「共价晶体熔点一定高于金属」是错的', text:'钨 3422 ℃ > 晶体硅 1414 ℃、SiO₂ 1713 ℃，说明金属晶体与共价晶体不能简单排序，必须看具体作用力强弱。', demo:'mp-compare', tag:'易错点' },
    ],
  },
  po: {
    type:'金属晶体', particles:'Po 原子实 + 自由电子', force:'金属键（较弱）', meltBreak:'金属键',
    mp:'254 ℃', bp:'962 ℃', hardness:'较软', density:'9.20 g/cm³',
    electric:'导电（金属性）', coord:'6（唯一简单立方金属）', dissolve:'不溶于水', z:'Z = 1',
    summary:'α-钋是自然界唯一采取简单立方堆积的金属单质。',
    features:[
      { title:'简单立方为何罕见', text:'配位数仅 6、空间利用率 52.4%，空隙太大，除 α-钋外没有金属采取这种堆积；绝大多数金属选择 bcc(68%)、fcc/hcp(74%)。', demo:'packing', opts:{focus:'sc'}, tag:'结构特例' },
      { title:'空间利用率对比', text:'简单立方 52.4% < 体心立方 68.0% < 面心立方/六方最密 74.0%，堆积越紧密配位数越高、通常金属键越强。', demo:'packing', tag:'结构规律' },
    ],
  },
  bn: {
    type:'混合型晶体', particles:'B 原子与 N 原子', force:'层内 B—N 共价键；层间范德华力', meltBreak:'层内共价键',
    mp:'约 3000 ℃（常压升华/部分分解）', bp:'升华', hardness:'莫氏 2（很软）', density:'2.27 g/cm³',
    electric:'优良绝缘体（禁带约 5.9 eV，与石墨相反）', coord:'层内 3（六元环）', dissolve:'不溶于水、耐酸碱', z:'六方层状，层间距 333 pm',
    summary:'与石墨同构的六方层状结构，但 B、N 交替排列，故又称「白石墨」。',
    features:[
      { title:'像石墨一样易滑动（层间范德华力弱）', text:'h-BN 层内 B—N 键很强，层间却只靠范德华力结合，层与层易相对滑移，摩擦系数低至 0.16，可作高温固体润滑剂。', demo:'graphite-slide', opts:{variant:'bn'}, tag:'结构→性质' },
      { title:'为什么石墨导电而 h-BN 绝缘', text:'石墨每个 C 剩余 1 个 p 电子形成离域大 π 键；h-BN 中 B(3e) 与 N(5e) 交替，价电子恰好填满 σ 与 π 成键轨道，无自由载流子，故禁带宽、绝缘。', demo:'graphite-conduct', opts:{variant:'bn'}, tag:'核心对比' },
      { title:'导热好却不导电', text:'强 B—N 共价键使晶格振动传热效率很高（面内可达 400 W/m·K），但电子被定域，因此是「导热绝缘」的理想电子封装材料。', demo:'graphite-conduct', opts:{variant:'bn'}, tag:'特殊性质' },
    ],
  },
  mos2: {
    type:'混合型晶体', particles:'Mo 原子层与 S 原子层', force:'层内 Mo—S 共价键；S…S 层间范德华力', meltBreak:'层内共价键',
    mp:'约 1185 ℃（分解）', bp:'分解', hardness:'莫氏 1~1.5（很软）', density:'5.06 g/cm³',
    electric:'半导体（单层为直接带隙）', coord:'Mo 6 : S 3（三棱柱配位）', dissolve:'不溶于水', z:'层状三明治 S—Mo—S',
    summary:'每层由 S—Mo—S 三个原子层夹成，层间靠弱范德华力堆叠。',
    features:[
      { title:'三明治层状结构与润滑性', text:'Mo 夹在两层 S 之间以共价键结合，相邻「三明治」之间只是 S…S 范德华力，剪切阻力极小，高温真空下仍是优良润滑剂（比石墨更耐高真空）。', demo:'graphite-slide', opts:{variant:'mos2'}, tag:'结构→性质' },
      { title:'单层化带来半导体性质', text:'体相 MoS₂ 是间接带隙半导体，剥离成单层后变为直接带隙，发光效率大幅提升，是二维半导体研究热点。', demo:'semiconductor', opts:{focus:'mos2'}, tag:'前沿应用' },
    ],
  },
};

window.CrystalProps = {
  extraStructures: EXTRA_STRUCTURES,
  propertyData: PROPERTY_DATA,
};
