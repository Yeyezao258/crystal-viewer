'use strict';
/* ============================================================
   晶胞性质演示 · 3D 微场景引擎
   为结构 / 力学类性质提供真实球棍模型、光照与补间过渡
   ============================================================ */
(function () {
  const T = window.THREE;
  if (!T) { window.CrystalLab3D = { DEMOS: {}, ready: false }; return; }

  const UP = new T.Vector3(0, 1, 0);
  const _v = new T.Vector3();
  const GEO = {};
  const MATS = new Map();
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- 共享几何体 / 材质 ---------- */
  function gSphere() { return GEO.sphere || (GEO.sphere = new T.SphereGeometry(1, 18, 12)); }
  function gBond() { return GEO.bond || (GEO.bond = new T.CylinderGeometry(1, 1, 1, 8, 1)); }
  function mat(color, extra) {
    const key = color + (extra ? '|' + JSON.stringify(extra) : '');
    if (MATS.has(key)) return MATS.get(key);
    const m = new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.34, metalness: 0.12 }, extra || {}));
    MATS.set(key, m);
    return m;
  }
  function glowMat(color) {
    const key = 'g:' + color;
    if (MATS.has(key)) return MATS.get(key);
    const m = new T.MeshBasicMaterial({ color });
    MATS.set(key, m);
    return m;
  }
  function ball(parent, color, r, x, y, z, glow) {
    const m = new T.Mesh(gSphere(), glow ? glowMat(color) : mat(color));
    m.position.set(x, y, z);
    m.scale.setScalar(r);
    parent.add(m);
    return m;
  }
  function setBond(m, p1, p2, r) {
    const dx = p2.x - p1.x, dy = p2.y - p1.y, dz = p2.z - p1.z;
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
    m.position.set((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, (p1.z + p2.z) / 2);
    m.scale.set(r, len, r);
    _v.set(dx / len, dy / len, dz / len);
    m.quaternion.setFromUnitVectors(UP, _v);
  }
  function bond(parent, p1, p2, color, r) {
    const m = new T.Mesh(gBond(), mat(color, { roughness: 0.5, metalness: 0.05 }));
    setBond(m, p1, p2, r || 0.08);
    parent.add(m);
    return m;
  }

  const val = (s, k, d) => s.values[k] !== undefined ? s.values[k] : d;
  const flg = (s, k, d) => s.flags[k] !== undefined ? !!s.flags[k] : !!d;
  const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOutBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  /* ---------- 蜂窝碳网 ---------- */
  function honeycomb(cols, rows) {
    const s3 = Math.sqrt(3);
    const pts = [], seen = new Set();
    const maxX = (cols + rows / 2) * s3 + 0.15, maxZ = rows * 1.5 + 1.1;
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
      const ax = i * s3 + j * s3 / 2, az = j * 1.5;
      [[0, 0, 0], [0, 1, 1]].forEach(([dx, dz, sub]) => {
        const x = ax + dx, z = az + dz;
        if (x > maxX || z > maxZ) return;
        const key = x.toFixed(2) + ',' + z.toFixed(2);
        if (seen.has(key)) return;
        seen.add(key);
        pts.push({ x, z, sub });
      });
    }
    let cx = 0, cz = 0;
    pts.forEach(p => { cx += p.x; cz += p.z; });
    cx /= pts.length; cz /= pts.length;
    pts.forEach(p => { p.x -= cx; p.z -= cz; });
    const bonds = [];
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
      const d = Math.hypot(pts[a].x - pts[b].x, pts[a].z - pts[b].z);
      if (d > 0.9 && d < 1.12) bonds.push([a, b]);
    }
    return { pts, bonds };
  }
  function honeycombGroup(parent, o) {
    const hc = honeycomb(o.cols || 3, o.rows || 1);
    const g = new T.Group();
    const sc = o.scale || 0.72;
    const atomR = o.atomR || 0.22, bondR = o.bondR || 0.06;
    hc.pts.forEach(p => {
      const col = p.sub === 0 ? (o.colorA || '#64748b') : (o.colorB || o.colorA || '#64748b');
      ball(g, col, atomR, p.x * sc, 0, p.z * sc);
    });
    hc.bonds.forEach(([a, b]) => {
      bond(g, V(hc.pts[a].x * sc, 0, hc.pts[a].z * sc), V(hc.pts[b].x * sc, 0, hc.pts[b].z * sc), o.bondColor || '#94a3b8', bondR);
    });
    parent.add(g);
    return g;
  }

  /* ---------- 金刚石网（1×1×1 晶胞） ---------- */
  function diamondPts(a) {
    const frac = [
      [0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1],
      [0.5,0.5,0],[0.5,0,0.5],[0,0.5,0.5],[0.5,0.5,1],[0.5,1,0.5],[1,0.5,0.5],
      [0.25,0.25,0.25],[0.75,0.75,0.25],[0.75,0.25,0.75],[0.25,0.75,0.75]
    ];
    const pts = frac.map(f => [(f[0] - 0.5) * a, (f[1] - 0.5) * a, (f[2] - 0.5) * a]);
    const bonds = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]);
      if (d < a * 0.48) bonds.push([i, j]);
    }
    return { pts, bonds };
  }

  /* ---------- overlay 文字辅助 ---------- */
  function otxt(ctx, s, x, y, size, color, align, weight) {
    ctx.fillStyle = color || '#e2e8f0';
    ctx.font = (weight || 600) + ' ' + (size || 11) + 'px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function opill(ctx, x, y, w, h, text, bg, fg) {
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
    ctx.fillStyle = bg; ctx.fill();
    ctx.restore();
    otxt(ctx, text, x + w / 2, y + h / 2 + 0.5, 11, fg, 'center', 700);
  }
  function obar(ctx, x, y, w, h, ratio, color, bg) {
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
    ctx.fillStyle = bg || 'rgba(255,255,255,0.14)'; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, Math.max(0, Math.min(1, ratio)) * w, h, h / 2); else ctx.rect(x, y, Math.max(0, Math.min(1, ratio)) * w, h);
    ctx.fillStyle = color; ctx.fill();
    ctx.restore();
  }
  function oarrow(ctx, x1, y1, x2, y2, color, width, head) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1), h = head || 7;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
    ctx.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* ============================================================
     3D 演示定义
     ============================================================ */
  const DEMOS = {};

  /* 1. 石墨层间滑移 */
  DEMOS['graphite-slide'] = {
    mode: '3d',
    title: '石墨层间易滑动 · 范德华力微弱',
    badge: '混合型晶体 · 层间作用力',
    controls: [
      { type: 'slider', key: 'push', label: '层间推力', min: 0, max: 100, value: 30, fmt: v => v + '%' },
      { type: 'toggle', key: 'covalent', label: '假设层间是共价键' },
    ],
    explain(s) {
      const v = s.opts.variant;
      if (v === 'bn') return { html: '<b>六方氮化硼（白石墨）</b>与石墨同构：层内 B—N 是强共价键，层间却只有微弱范德华力，因此层与层可相对滑移，摩擦系数低至 0.16，是高温固体润滑剂。', formula: '层内 B—N 共价键（强） ≫ 层间范德华力（弱）' };
      if (v === 'mos2') return { html: '<b>二硫化钼</b>每一层是 S—Mo—S 三明治，层内以共价键结合；相邻三明治之间只是 S…S 范德华力，剪切阻力极小，真空高温下依然润滑。', formula: 'S—Mo—S ｜ 范德华力 ｜ S—Mo—S' };
      return { html: '<b>石墨易滑动的原因</b>：同一层内碳原子以 sp² 共价键连成坚固六元网（键长 142 pm），但层间距 335 pm，只靠<b>范德华力</b>维系，强度约为共价键的 1/100。轻轻一推，层与层便相对滑移，因此石墨质软、有滑腻感，可作铅笔芯和润滑剂。', formula: '层内 C—C 共价键 ≈ 347 kJ/mol  ≫  层间范德华力 ≈ 几 kJ/mol' };
    },
    cam: { dist: 11.5, theta: 0.52, phi: 1.12, target: [0, 0, 0] },
    build(s) {
      const v = s.opts.variant || 'graphite';
      const root = new T.Group();
      const layers = [];
      const gap = 2.0;
      const colA = v === 'bn' ? '#38bdf8' : (v === 'mos2' ? '#f59e0b' : '#64748b');
      const colB = v === 'bn' ? '#fb7185' : (v === 'mos2' ? '#475569' : '#64748b');
      for (let i = 0; i < 3; i++) {
        const g = honeycombGroup(root, { cols: 3, rows: 1, scale: 0.72, colorA: colA, colorB: colB, bondColor: '#94a3b8' });
        g.position.y = (i - 1) * gap;
        layers.push(g);
      }
      const vdw = [];
      for (let i = 0; i < 2; i++) {
        const y = (i - 0.5) * gap;
        for (let k = 0; k < 14; k++) {
          vdw.push(ball(root, '#22d3ee', 0.055, Math.sin(k * 2.1 + i) * 1.7, y, Math.cos(k * 1.7 + i * 2) * 1.0, true));
        }
      }
      const locks = [];
      for (let i = 0; i < 2; i++) {
        const y = (i - 0.5) * gap;
        for (let k = 0; k < 5; k++) {
          const m = new T.Mesh(gBond(), mat('#ef4444'));
          m.position.set(-1.6 + k * 0.8, y, 0);
          m.scale.set(0.001, 0.001, 0.001);
          root.add(m);
          locks.push(m);
        }
      }
      return { root, layers, vdw, locks };
    },
    update(parts, s, dt, anim) {
      const locked = flg(s, 'covalent', false);
      const push = val(s, 'push', 30) / 100;
      const auto = s.playing ? Math.sin(s.t * 1.1) * 0.35 : 0;
      const target = locked ? 0 : push * 0.9 + auto;
      anim.slide = approach(anim.slide || 0, target, 5, dt);
      anim.lock = approach(anim.lock || 0, locked ? 1 : 0, 6, dt);
      parts.layers[0].position.x = anim.slide * 1.6;
      parts.layers[1].position.x = anim.slide * 0.8;
      const vs = 1 - anim.lock;
      parts.vdw.forEach((m, i) => m.scale.setScalar(0.055 * vs * (0.8 + 0.2 * Math.sin(s.t * 3 + i))));
      parts.locks.forEach(m => m.scale.set(0.06 * anim.lock, 1.7 * anim.lock, 0.06 * anim.lock));
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const v = s.opts.variant || 'graphite';
      otxt(ctx, v === 'bn' ? 'B / N 交替六元层' : (v === 'mos2' ? 'S—Mo—S 三明治层' : 'sp² 碳六元平面层'), 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      const locked = flg(s, 'covalent', false);
      opill(ctx, W - (narrow ? 108 : 164), 14, narrow ? 96 : 150, 24, locked ? '✕ 共价键锁死' : '✓ 范德华力（弱）', locked ? 'rgba(239,68,68,0.22)' : 'rgba(34,211,238,0.18)', locked ? '#fca5a5' : '#67e8f9');
      otxt(ctx, locked ? '层间改为共价键 → 刚性整体，无法滑移' : '层内强共价键 · 层间弱范德华力（易滑动）', 14, H - 16, 11, 'rgba(203,213,225,0.88)', 'left', 600);
      if (!locked) {
        const p = clamp((anim.slide || 0) / 0.9, 0, 1);
        obar(ctx, W - (narrow ? 106 : 146), H - 22, narrow ? 92 : 132, 8, p, '#22d3ee', 'rgba(255,255,255,0.12)');
      }
    },
  };

  /* 2. 石墨导电各向异性 */
  DEMOS['graphite-conduct'] = {
    mode: '3d',
    title: '石墨导电 · 大 π 键与各向异性',
    badge: '混合型晶体 · 离域电子',
    controls: [
      { type: 'toggle', key: 'voltage', label: '施加外加电压', def: true },
      { type: 'slider', key: 'field', label: '电压强度', min: 0, max: 100, value: 70, fmt: v => v + '%' },
    ],
    explain(s) {
      if (s.opts.variant === 'bn') return { html: '<b>h-BN 与石墨的关键差别</b>：B(3 个价电子) 与 N(5 个价电子) 交替排列，价电子恰好填满所有 σ 与 π 成键轨道，没有可自由移动的离域电子，因此 h-BN 是<b>绝缘体</b>（禁带约 5.9 eV），但晶格传热仍很好。', formula: '石墨：离域 π 电子 → 导电   ｜   h-BN：电子定域 → 绝缘' };
      return { html: '<b>石墨为什么能导电，却只沿层面导电？</b>每个 C 用 3 个 sp² 轨道形成 σ 键，剩余的 2p 电子在整层形成<b>离域大 π 键</b>，可在平面内自由移动；层间距达 335 pm，电子难以跨层跃迁，所以沿层面导电性强、垂直层面几乎绝缘。', formula: '沿层方向：σ + 离域 π 电子 ⇒ 良导体  ｜  层间方向：无跃迁通道 ⇒ 绝缘' };
    },
    cam: { dist: 11.5, theta: 0.5, phi: 1.15, target: [0, 0, 0] },
    build(s) {
      const bn = s.opts.variant === 'bn';
      const root = new T.Group();
      const gap = 2.0;
      for (let i = 0; i < 3; i++) {
        const g = honeycombGroup(root, {
          cols: 3, rows: 1, scale: 0.72,
          colorA: bn ? '#38bdf8' : '#64748b', colorB: bn ? '#fb7185' : '#64748b', bondColor: '#94a3b8',
        });
        g.position.y = (i - 1) * gap;
      }
      const electrons = [];
      for (let i = 0; i < 15; i++) {
        const m = ball(root, '#22d3ee', 0.09, 0, 0, 0, true);
        m.userData.seed = i;
        electrons.push(m);
      }
      return { root, electrons, gap };
    },
    update(parts, s, dt, anim) {
      const bn = s.opts.variant === 'bn';
      const on = flg(s, 'voltage', true);
      const strength = val(s, 'field', 70) / 100;
      const targetSpeed = (on && !bn) ? (0.5 + strength * 2.2) : 0;
      anim.speed = approach(anim.speed || 0, targetSpeed, 3, dt);
      const L = 2.4;
      parts.electrons.forEach((m, i) => {
        const layer = i % 3;
        const y = (layer - 1) * parts.gap;
        const seed = m.userData.seed * 0.71;
        if (bn) {
          /* 电子定域：原地小幅抖动 */
          const x = -L + (seed % 1) * L * 2;
          const z = Math.sin(seed * 3) * 0.9;
          m.position.set(x + Math.sin(s.t * 2 + i) * 0.05, y, z);
          m.scale.setScalar(0.085);
          return;
        }
        const phase = (seed + s.t * anim.speed * 0.22) % 1;
        const x = -L + phase * L * 2;
        const fade = Math.min(1, phase / 0.08, (1 - phase) / 0.08);
        m.position.set(x, y + Math.sin(seed * 5) * 0.35, Math.cos(seed * 4) * 0.8);
        m.scale.setScalar(0.09 * Math.max(0, fade));
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const bn = s.opts.variant === 'bn';
      otxt(ctx, bn ? 'h-BN：电子被 B—N 键定域' : '石墨：离域大 π 电子沿层迁移', 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 100 : 150), 14, narrow ? 88 : 138, 24, bn ? '绝缘体 ✕' : '沿层导电 ✓', bn ? 'rgba(148,163,184,0.22)' : 'rgba(34,211,238,0.18)', bn ? '#cbd5e1' : '#67e8f9');
      otxt(ctx, bn ? '禁带 5.9 eV：无自由载流子' : '层间：电子无法跨越（各向异性）', 14, H - 34, 11, bn ? 'rgba(203,213,225,0.88)' : '#fca5a5', 'left', 600);
      otxt(ctx, bn ? '导热好，却不导电' : '电压越大，定向漂移越快', 14, H - 15, 11, 'rgba(148,163,184,0.9)', 'left', 600);
    },
  };

  /* 3. 三维共价网络 */
  DEMOS['diamond-network'] = {
    mode: '3d',
    title: '三维共价网 · 高硬度与高熔点',
    badge: '共价晶体 · sp³ 网状结构',
    controls: [
      { type: 'slider', key: 'press', label: '外加压力', min: 0, max: 100, value: 25, fmt: v => v + '%' },
      { type: 'toggle', key: 'electrons', label: '显示价电子分布' },
    ],
    explain(s) {
      if (s.opts.focus === 'insulator') return { html: '<b>金刚石为什么不导电？</b>碳的 4 个价电子全部定域在 4 个 sp³ σ 共价键中，晶体中既没有自由电子，也没有自由离子，因此不导电。', formula: '4 个价电子 → 4 个定域 σ 键 ⇒ 无自由载流子' };
      return { html: '<b>三维共价网 → 天然最硬</b>：每个原子以 sp³ 与 4 个邻居形成强共价键，向三维连成一个「巨分子」，任意方向都没有可滑移的弱结合面。受压时结构几乎不变形；熔化必须断裂大量共价键，故熔点很高。', formula: 'C—C 键长 154 pm · 键角 109°28′ · 配位数 4 · 莫氏硬度 10' };
    },
    cam: { dist: 12.5, theta: 0.62, phi: 1.08, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      const a = 3.6;
      const d = diamondPts(a);
      const atoms = [];
      d.pts.forEach(p => atoms.push(ball(root, '#475569', 0.26, p[0], p[1], p[2])));
      d.bonds.forEach(([i, j]) => {
        bond(root, V(d.pts[i][0], d.pts[i][1], d.pts[i][2]), V(d.pts[j][0], d.pts[j][1], d.pts[j][2]), '#94a3b8', 0.085);
      });
      const elec = [];
      d.bonds.forEach(([i, j]) => {
        const mx = (d.pts[i][0] + d.pts[j][0]) / 2, my = (d.pts[i][1] + d.pts[j][1]) / 2, mz = (d.pts[i][2] + d.pts[j][2]) / 2;
        for (let k = 0; k < 2; k++) {
          const e = ball(root, '#a78bfa', 0.075, mx + (k ? 0.14 : -0.14), my, mz, true);
          elec.push(e);
        }
      });
      elec.forEach(e => { e.visible = false; });
      return { root, atoms, elec, a };
    },
    update(parts, s, dt, anim) {
      const press = val(s, 'press', 25) / 100;
      anim.press = approach(anim.press || 0, press, 5, dt);
      const k = anim.press * 0.05;
      parts.root.scale.set(1 - k * 0.4, 1 - k, 1 - k * 0.4);
      const showE = flg(s, 'electrons', false);
      parts.elec.forEach(e => { e.visible = showE; });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const p = Math.round(val(s, 'press', 25));
      otxt(ctx, '金刚石型三维共价网 · 配位数 4', 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 112 : 150), 14, narrow ? 100 : 138, 24, '结构不变形 ✓', 'rgba(34,197,94,0.18)', '#86efac');
      otxt(ctx, '外加压力 ' + p + '%：所有方向都是强共价键', 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      obar(ctx, 14, H - 22, narrow ? 120 : 170, 8, p / 100, '#a78bfa', 'rgba(255,255,255,0.12)');
      otxt(ctx, '硬度 莫氏 10 · 熔点 > 3550 ℃', narrow ? 146 : 196, H - 18, 11, 'rgba(148,163,184,0.9)', 'left', 600);
    },
  };

  /* 4. 离子晶体脆性 */
  DEMOS['ionic-brittle'] = {
    mode: '3d',
    title: '离子晶体硬而脆 · 错层同号相斥',
    badge: '离子晶体 · 解理断裂',
    controls: [
      { type: 'slider', key: 'shear', label: '剪切位移', min: 0, max: 100, value: 0, fmt: v => v + '%' },
      { type: 'toggle', key: 'play', label: '自动加载外力', def: true },
    ],
    explain() {
      return { html: '<b>离子晶体为什么「硬而脆」？</b>离子键强，所以硬度较大、难压缩；但离子键无方向性且要求正负交替。受冲击使晶层错动后，<b>同号离子相邻</b>产生强烈静电排斥，晶体便沿解理面碎裂，不能像金属那样塑性变形。', formula: '错层前：+ − + −（吸引）  →  错层后：+ + − −（排斥 → 断裂）' };
    },
    cam: { dist: 10.6, theta: 0.55, phi: 1.15, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      const top = new T.Group();
      root.add(top);
      const sp = 1.32, cols = 4, deps = 2;
      for (let row = 0; row < 4; row++) for (let col = 0; col < cols; col++) for (let d = 0; d < deps; d++) {
        const isTop = row >= 2;
        const isPos = (row + col + d) % 2 === 0;
        const x = (col - (cols - 1) / 2) * sp;
        const y = (row - 1.5) * sp;
        const z = (d - (deps - 1) / 2) * sp;
        ball(isTop ? top : root, isPos ? '#f87171' : '#60a5fa', isPos ? 0.3 : 0.44, x, y, z);
      }
      const rep = [];
      for (let k = 0; k < 5; k++) {
        const m = ball(root, '#fca5a5', 0.1, (k - 1.6) * 0.8, 0.1, 1.15, true);
        m.visible = false;
        rep.push(m);
      }
      return { root, top, rep };
    },
    update(parts, s, dt, anim) {
      const auto = flg(s, 'play', true) ? (Math.sin(s.t * 1.3) * 0.5 + 0.5) * 100 : val(s, 'shear', 0);
      const target = auto / 100;
      anim.shift = approach(anim.shift || 0, target, 6, dt);
      anim.broken = approach(anim.broken || 0, anim.shift > 0.55 ? 1 : 0, 4, dt);
      const b = anim.broken || 0;
      /* 错层后沿解理面裂成上下两块：上块滑移 + 抬升 + 轻微翻转，断口留出排斥力标记 */
      parts.top.position.x = anim.shift * 1.3 + b * 0.75;
      parts.top.position.y = b * 0.95;
      parts.top.rotation.z = -b * 0.1;
      parts.rep.forEach((m, i) => {
        m.visible = b > 0.15;
        m.scale.setScalar(0.1 * b * (0.7 + 0.3 * Math.sin(s.t * 5 + i)));
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const broken = anim.broken > 0.5;
      otxt(ctx, 'NaCl 型离子晶格 · 上层受剪切', 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 118 : 170), 14, narrow ? 106 : 158, 24, broken ? '✕ 同号相邻 → 碎裂' : '✓ 异号相邻 → 稳定', broken ? 'rgba(239,68,68,0.22)' : 'rgba(34,197,94,0.18)', broken ? '#fca5a5' : '#86efac');
      otxt(ctx, broken ? '沿解理面断裂：离子键强 → 硬，错层排斥 → 脆' : '离子层相对滑移 ' + Math.round((anim.shift || 0) * 100) + '%', 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      obar(ctx, 14, H - 22, narrow ? 120 : 170, 8, anim.broken || 0, '#ef4444', 'rgba(255,255,255,0.12)');
      otxt(ctx, '排斥力', narrow ? 146 : 196, H - 18, 11, broken ? '#fca5a5' : 'rgba(148,163,184,0.9)', 'left', 600);
    },
  };

  /* 5. 金属延展性 */
  DEMOS['metal-ductile'] = {
    mode: '3d',
    title: '金属延展性 · 电子气粘合模型',
    badge: '金属晶体 · 无方向性',
    controls: [
      { type: 'slider', key: 'strain', label: '拉伸 / 锻打形变', min: 0, max: 100, value: 30, fmt: v => v + '%' },
      { type: 'toggle', key: 'compare', label: '对比：换成离子晶体' },
    ],
    explain(s) {
      if (flg(s, 'compare', false)) return { html: '<b>对比实验</b>：若把金属换成离子晶体，阳离子层滑移后同号离子相邻、强烈排斥，晶体立刻碎裂；而金属中的自由电子气不专属于某个离子，滑移后能立刻重新包裹新位置，故金属键<b>没有方向性</b>，可以塑性变形。', formula: '金属：滑移后电子气重新粘合 ⇒ 延展  ｜  离子：同号排斥 ⇒ 脆裂' };
      return { html: '<b>金属为什么能拉成丝、压成片？</b>金属阳离子层在外力下发生相对滑移，但弥漫整个晶体的<b>自由电子气</b>会随之重新分布，继续把阳离子粘合在一起。金属键无方向性、无饱和性，因此不会像离子晶体那样碎裂。', formula: '金属阳离子 + 自由电子气（离域、无方向性）' };
    },
    cam: { dist: 11.5, theta: 0.55, phi: 1.15, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      const top = new T.Group();
      root.add(top);
      const sp = 1.45, cols = 4, deps = 3;
      const atoms = [];
      for (let row = 0; row < 3; row++) for (let col = 0; col < cols; col++) for (let d = 0; d < deps; d++) {
        const isTop = row === 2;
        const x = (col - (cols - 1) / 2) * sp;
        const y = (row - 1) * sp;
        const z = (d - (deps - 1) / 2) * sp;
        const m = ball(isTop ? top : root, '#94a3b8', 0.42, x, y, z);
        m.userData.pos = (row + col + d) % 2 === 0;
        atoms.push(m);
      }
      const gas = [];
      for (let i = 0; i < 60; i++) {
        const m = ball(root, '#22d3ee', 0.065, 0, 0, 0, true);
        m.userData.seed = i;
        gas.push(m);
      }
      return { root, top, atoms, gas };
    },
    update(parts, s, dt, anim) {
      const strain = val(s, 'strain', 30) / 100;
      const ionic = flg(s, 'compare', false);
      anim.strain = approach(anim.strain || 0, strain, 6, dt);
      anim.ionic = approach(anim.ionic || 0, ionic ? 1 : 0, 5, dt);
      anim.breakT = approach(anim.breakT || 0, (ionic && anim.strain > 0.45) ? 1 : 0, 4, dt);
      const shift = anim.strain * 1.7;
      parts.top.position.x = shift;
      parts.top.position.y = anim.breakT * 0.55;
      parts.top.rotation.z = -anim.breakT * 0.07;
      /* 球体颜色随对比模式切换 */
      parts.atoms.forEach(m => {
        if (anim.ionic > 0.5) {
          m.material = mat(m.userData.pos ? '#f87171' : '#60a5fa');
        } else {
          m.material = mat('#94a3b8');
        }
      });
      parts.gas.forEach((m, i) => {
        const seed = m.userData.seed;
        const x = Math.sin(seed * 1.7 + s.t * 0.9) * 2.2 + Math.sin(seed * 3.1) * 0.8;
        const y = Math.sin(seed * 2.3 + s.t * 1.1) * 1.4;
        const z = Math.cos(seed * 1.3 + s.t * 0.8) * 1.5;
        m.position.set(x, y, z);
        m.scale.setScalar(0.065 * (1 - anim.ionic * 0.9));
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const ionic = flg(s, 'compare', false);
      const broken = ionic && (anim.strain || 0) > 0.45;
      otxt(ctx, ionic ? '对比：离子晶体（无自由电子）' : '金属晶体：阳离子 + 自由电子气', 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 128 : 186), 14, narrow ? 116 : 174, 24, broken ? '✕ 同号排斥 → 断裂' : (ionic ? '离子晶体：脆' : '✓ 电子气重新粘合 → 不断裂'), broken ? 'rgba(239,68,68,0.22)' : (ionic ? 'rgba(148,163,184,0.22)' : 'rgba(34,197,94,0.18)'), broken ? '#fca5a5' : (ionic ? '#cbd5e1' : '#86efac'));
      otxt(ctx, ionic ? '滑移后同号离子相邻，强烈排斥而碎裂' : '金属键无方向性、无饱和性，可塑性变形', 14, H - 16, 11, 'rgba(203,213,225,0.9)', 'left', 600);
    },
  };

  /* 6. 金属导电与温度 */
  DEMOS['metal-conduct'] = {
    mode: '3d',
    title: '金属导电 · 自由电子与温度',
    badge: '金属晶体 · 电子气理论',
    controls: [
      { type: 'slider', key: 'temp', label: '温度', min: 0, max: 1000, value: 100, fmt: v => v + ' ℃' },
      { type: 'toggle', key: 'field', label: '施加外电场', def: true },
    ],
    explain() {
      return { html: '<b>金属导电的微观图像</b>：金属晶体中充满自由运动的「电子气」，无外加电场时运动杂乱无章；加电场后电子定向迁移形成电流。<b>温度升高</b>时金属阳离子振动加剧，电子碰撞更频繁，<b>电阻增大</b>（与半导体相反）。', formula: '导电性：Ag > Cu > Al  ｜  金属：T↑ → 晶格振动↑ → 电阻↑' };
    },
    cam: { dist: 11.5, theta: 0.55, phi: 1.15, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      const atoms = [];
      const cols = 5, rows = 3, deps = 2, sp = 1.55;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let d = 0; d < deps; d++) {
        const x = (c - (cols - 1) / 2) * sp, y = (r - (rows - 1) / 2) * sp, z = (d - (deps - 1) / 2) * sp;
        const m = ball(root, '#94a3b8', 0.38, x, y, z);
        m.userData.base = [x, y, z];
        m.userData.phase = r * 7 + c * 3 + d * 5;
        atoms.push(m);
      }
      const electrons = [];
      for (let i = 0; i < 40; i++) {
        const m = ball(root, '#22d3ee', 0.08, 0, 0, 0, true);
        m.userData.seed = i;
        electrons.push(m);
      }
      return { root, atoms, electrons };
    },
    update(parts, s, dt, anim) {
      const temp = val(s, 'temp', 100), field = flg(s, 'field', true);
      const amp = temp / 1000 * 0.26;
      const vib = 6 + temp / 120;
      parts.atoms.forEach(m => {
        const b = m.userData.base, p = m.userData.phase;
        m.position.set(
          b[0] + Math.sin(s.t * vib + p) * amp,
          b[1] + Math.cos(s.t * vib * 0.9 + p * 1.3) * amp,
          b[2] + Math.sin(s.t * vib * 1.1 + p * 0.7) * amp
        );
      });
      const speed = field ? (0.6 + temp / 1000 * 0.4) : 0;
      anim.speed = approach(anim.speed || 0, speed, 4, dt);
      parts.electrons.forEach((m, i) => {
        const seed = m.userData.seed;
        const baseX = (seed * 0.61) % 1;
        const phase = (baseX + s.t * anim.speed * 0.35) % 1;
        const x = -2.8 + phase * 5.6;
        const y = Math.sin(seed * 2.7 + s.t * (field ? 2.2 : 5)) * 1.3;
        const z = Math.cos(seed * 1.9 + s.t * (field ? 1.8 : 4.5)) * 1.1;
        const fade = Math.min(1, phase / 0.1, (1 - phase) / 0.1);
        m.position.set(x, y, z);
        m.scale.setScalar(0.08 * (0.35 + 0.65 * Math.max(0, fade)));
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const temp = val(s, 'temp', 100), field = flg(s, 'field', true);
      otxt(ctx, field ? '＋ 电场方向 → 电子定向漂移' : '无外电场：电子杂乱运动', 14, 22, 11, field ? '#fca5a5' : 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 108 : 150), 14, narrow ? 96 : 138, 24, field ? '自由电子 → 导电' : '无定向电流', field ? 'rgba(34,197,94,0.18)' : 'rgba(148,163,184,0.22)', field ? '#86efac' : '#cbd5e1');
      otxt(ctx, '温度 ' + temp + ' ℃ · 阳离子振动 ' + (temp < 200 ? '小' : (temp < 600 ? '中' : '大')), 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      obar(ctx, 14, H - 22, narrow ? 120 : 170, 8, temp / 1000, '#f59e0b', 'rgba(255,255,255,0.12)');
      otxt(ctx, 'T↑ → 电阻↑', narrow ? 146 : 196, H - 18, 11, '#fcd34d', 'left', 700);
    },
  };

  /* 7. 分子晶体升华 */
  DEMOS['molecular-sublime'] = {
    mode: '3d',
    title: '分子晶体 · 升华只克服分子间作用力',
    badge: '分子晶体 · 范德华力',
    controls: [
      { type: 'slider', key: 'heat', label: '加热温度', min: 0, max: 100, value: 20, fmt: v => v + '%' },
    ],
    explain(s) {
      const f = s.opts.focus;
      if (f === 'ice') return { html: '<b>冰熔化只破坏部分氢键</b>：H₂O 分子本身完好，O—H 共价键并不断裂，只是分子间氢键部分被打开、排列变松散（但密度反而增大）。', formula: '冰(s) → H₂O(l)：破坏分子间氢键，不破坏 O—H 键' };
      return { html: '<b>分子晶体受热易熔化或升华</b>：干冰 -78.5 ℃ 直接升华、碘加热变紫色蒸气，都只是把分子彼此拉开，<b>克服的是分子间作用力（范德华力 / 氢键）</b>，分子内的共价键毫发无损。这就是分子晶体熔沸点低、硬度小的根本原因。', formula: '干冰：CO₂(s) → CO₂(g)  ｜  碘：I₂(s) → I₂(g)（I—I 键不断裂）' };
    },
    cam: { dist: 12, theta: 0.55, phi: 1.12, target: [0, 0.2, 0] },
    build(s) {
      const f = s.opts.focus;
      const type = f === 'ice' ? 'H2O' : (f === 'solubility' ? 'I2' : 'CO2');
      const root = new T.Group();
      const mols = [];
      const cols = 3, rows = 2, deps = 2, sp = 2.0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let d = 0; d < deps; d++) {
        const g = new T.Group();
        if (type === 'CO2') {
          ball(g, '#ef4444', 0.24, -0.55, 0, 0);
          ball(g, '#475569', 0.21, 0, 0, 0);
          ball(g, '#ef4444', 0.24, 0.55, 0, 0);
          bond(g, V(-0.36, 0, 0), V(-0.14, 0, 0), '#94a3b8', 0.07);
          bond(g, V(0.14, 0, 0), V(0.36, 0, 0), '#94a3b8', 0.07);
        } else if (type === 'I2') {
          ball(g, '#a855f7', 0.34, -0.34, 0, 0);
          ball(g, '#a855f7', 0.34, 0.34, 0, 0);
          bond(g, V(-0.12, 0, 0), V(0.12, 0, 0), '#7e22ce', 0.1);
        } else {
          ball(g, '#ef4444', 0.24, 0, 0.14, 0);
          ball(g, '#e2e8f0', 0.15, -0.38, -0.1, 0);
          ball(g, '#e2e8f0', 0.15, 0.38, -0.1, 0);
          bond(g, V(0, 0.06, 0), V(-0.3, -0.08, 0), '#94a3b8', 0.065);
          bond(g, V(0, 0.06, 0), V(0.3, -0.08, 0), '#94a3b8', 0.065);
        }
        const x = (c - (cols - 1) / 2) * sp, y = (r - (rows - 1) / 2) * sp * 0.75, z = (d - (deps - 1) / 2) * sp;
        g.position.set(x, y, z);
        g.userData.base = [x, y, z];
        g.userData.idx = r * 6 + c * 2 + d;
        g.userData.rot = Math.sin(r * 3 + c * 5 + d * 7);
        root.add(g);
        mols.push(g);
      }
      return { root, mols };
    },
    update(parts, s, dt, anim) {
      const heat = val(s, 'heat', 20) / 100;
      anim.heat = approach(anim.heat || 0, heat, 5, dt);
      parts.mols.forEach(m => {
        const b = m.userData.base, idx = m.userData.idx;
        const fly = Math.max(0, anim.heat - 0.25 - idx * 0.035) * 6.5;
        const wob = Math.sin(s.t * 2 + idx) * 0.06;
        m.position.set(
          b[0] + Math.sin(idx * 1.7 + s.t * 0.8) * fly * 0.25 + wob,
          b[1] + fly + wob,
          b[2] + Math.cos(idx * 1.3 + s.t * 0.7) * fly * 0.2
        );
        m.rotation.set(m.userData.rot * fly * 0.35, s.t * 0.2 + idx, m.userData.rot * fly * 0.25);
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const heat = val(s, 'heat', 20);
      const f = s.opts.focus;
      const name = f === 'ice' ? '冰 H₂O' : (f === 'solubility' ? '碘 I₂' : '干冰 CO₂');
      otxt(ctx, name + ' 分子晶体 · 分子间范德华力', 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 104 : 148), 14, narrow ? 92 : 136, 24, heat > 55 ? '升华中 ↑' : '晶格稳定', heat > 55 ? 'rgba(245,158,11,0.22)' : 'rgba(34,197,94,0.18)', heat > 55 ? '#fcd34d' : '#86efac');
      otxt(ctx, '加热 ' + Math.round(heat) + '%：分子整体脱离，分子内共价键始终不断裂', 14, H - 16, 11, 'rgba(203,213,225,0.9)', 'left', 600);
    },
  };

  /* 8. 氢键与密度反常 */
  DEMOS['hydrogen-bond'] = {
    mode: '3d',
    title: '氢键 · 冰的密度反常与沸点反常',
    badge: '分子晶体 · 氢键',
    controls: [
      { type: 'slider', key: 'temp', label: '温度 0 → 30 ℃', min: 0, max: 30, value: 0, fmt: v => v + ' ℃' },
      { type: 'toggle', key: 'boil', label: '切换：同主族氢化物沸点' },
    ],
    explain(s) {
      if (flg(s, 'boil', false) || s.opts.focus === 'bp') return { html: '<b>氢键导致沸点反常偏高</b>：H₂O 分子间每个水分子最多形成 4 个氢键，远强于同主族 H₂S 的范德华力，所以沸点 100 ℃ 远高于 H₂S 的 -60.3 ℃；HF、NH₃ 同理。', formula: '沸点：H₂O(100 ℃) ≫ H₂S(-60.3 ℃)  ｜  HF(19.5 ℃) > HCl(-85 ℃)' };
      return { html: '<b>冰为什么比水轻？</b>冰中每个 H₂O 通过 4 个氢键固定成四面体开放网络，留下较大空隙，密度仅 0.917 g/cm³；融化后部分氢键断裂，水分子填入空隙，体积缩小、密度增大到 1.00 g/cm³，所以冰浮在水面上（保护水下生物）。', formula: 'ρ(冰, 0 ℃) = 0.917 g/cm³  <  ρ(水, 4 ℃) = 1.000 g/cm³' };
    },
    use2D(s) { return flg(s, 'boil', false) || s.opts.focus === 'bp'; },
    cam: { dist: 12, theta: 0.55, phi: 1.1, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      const base = [
        [0, 0, 0],
        [1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1],
        [2, 2, 0], [2, 0, 2], [0, 2, 2], [0, 0, -2]
      ];
      const sc = 1.25;
      const O = base.map(([x, y, z], i) => {
        const ice = V(x * sc, y * sc, z * sc);
        const liq = V(x * sc * 0.74 + ((i % 3) - 1) * 0.3, y * sc * 0.74 + (((i * 7) % 3) - 1) * 0.3, z * sc * 0.74 + (((i * 5) % 3) - 1) * 0.3);
        return { ice, liq, mesh: ball(root, '#38bdf8', 0.3, ice.x, ice.y, ice.z) };
      });
      const hb = [];
      for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length; j++) {
        const d = O[i].ice.distanceTo(O[j].ice);
        if (d < 2.4) hb.push([i, j]);
      }
      const hMat = mat('#67e8f9', { transparent: true, opacity: 0.75, roughness: 0.6 });
      const hMeshes = hb.map(([i, j]) => {
        const m = new T.Mesh(gBond(), hMat);
        root.add(m);
        return { m, i, j };
      });
      const H = [];
      O.forEach((o, i) => {
        const dirs = hb.filter(([a, b]) => a === i || b === i).slice(0, 2);
        dirs.forEach(([a, b]) => {
          const other = a === i ? b : a;
          const dir = V(O[other].ice.x - o.ice.x, O[other].ice.y - o.ice.y, O[other].ice.z - o.ice.z).normalize();
          const h = ball(root, '#f1f5f9', 0.14, o.ice.x + dir.x * 0.52, o.ice.y + dir.y * 0.52, o.ice.z + dir.z * 0.52);
          H.push({ mesh: h, o: i, dir });
        });
      });
      return { root, O, hMeshes, H, hMat };
    },
    update(parts, s, dt, anim) {
      const temp = val(s, 'temp', 0);
      const target = clamp(temp / 30, 0, 1);
      anim.melt = approach(anim.melt || 0, target, 4, dt);
      const m = anim.melt;
      parts.O.forEach(o => {
        o.mesh.position.lerpVectors(o.ice, o.liq, m);
      });
      parts.hMeshes.forEach(({ m: mesh, i, j }) => {
        setBond(mesh, parts.O[i].mesh.position, parts.O[j].mesh.position, 0.055);
      });
      parts.hMat.opacity = 0.75 * (1 - m * 0.85);
      parts.H.forEach(h => {
        const o = parts.O[h.o].mesh.position;
        h.mesh.position.set(o.x + h.dir.x * 0.52, o.y + h.dir.y * 0.52, o.z + h.dir.z * 0.52);
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const temp = val(s, 'temp', 0);
      const m = anim.melt || 0;
      otxt(ctx, '冰 Ih：四面体开放氢键网络', 14, 22, 11, 'rgba(226,232,240,0.85)', 'left', 700);
      opill(ctx, W - (narrow ? 112 : 158), 14, narrow ? 100 : 146, 24, m > 0.5 ? '水：分子填入空隙' : '冰：开放网络 · 空隙大', 'rgba(56,189,248,0.18)', '#7dd3fc');
      otxt(ctx, '温度 ' + temp + ' ℃ · 熔化 ' + Math.round(m * 100) + '%：氢键部分断裂', 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      obar(ctx, 14, H - 22, narrow ? 120 : 170, 8, m, '#38bdf8', 'rgba(255,255,255,0.12)');
      otxt(ctx, 'ρ 冰 0.917 < ρ 水 1.000', narrow ? 146 : 196, H - 18, 11, '#7dd3fc', 'left', 700);
    },
    draw(ctx, W, H, s, anim) {
      /* boil 变体：2D 条形图（由 lab.js 调度调用，背景已由 bgFill 绘制） */
      const pixel = document.body.classList.contains('pixel-theme');
      const P = pixel ? {
        ink: '#f1f5f9', muted: '#94a3b8', line: '#334155', track: '#2a2a3d',
        teal: '#22d3ee', gray: '#64748b', softTeal: 'rgba(34,211,238,0.14)', card: 'rgba(34,211,238,0.06)',
      } : {
        ink: '#1e293b', muted: '#64748b', line: '#e2e8f0', track: '#e2e8f0',
        teal: '#0d9488', gray: '#94a3b8', softTeal: 'rgba(13,148,136,0.10)', card: 'rgba(13,148,136,0.055)',
      };
      const narrow = W < 520;
      const dt = s.dt || 0.016;
      const grow = anim.grow = approach(anim.grow === undefined ? 0 : anim.grow, 1, 5, dt);
      const g = Math.max(0, Math.min(1, grow));
      const rows = [
        ['H₂O', 100, 1], ['H₂S', -60.3, 0],
        ['HF', 19.5, 1], ['HCl', -85, 0],
        ['NH₃', -33.3, 1], ['PH₃', -87.7, 0],
      ];
      const x0 = narrow ? 58 : 74, x1 = W - (narrow ? 56 : 70);
      const lo = -100, hi = 112;
      const toX = v => x0 + (v - lo) / (hi - lo) * (x1 - x0);
      const top = narrow ? 44 : 46, rowH = (H - top - 14) / rows.length;
      const zx = toX(0);
      /* 0 ℃ 基准线 */
      ctx.save(); ctx.strokeStyle = P.muted; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(zx, top - 2); ctx.lineTo(zx, H - 10); ctx.stroke(); ctx.restore();
      otxt(ctx, '0 ℃', zx, top - 12, narrow ? 8.5 : 9.5, P.muted, 'center', 700);
      rows.forEach(([name, bp, hb], i) => {
        const y = top + i * rowH + rowH / 2;
        const th = Math.max(7, Math.min(13, rowH * 0.44));
        const bx = Math.min(zx, toX(bp)), bw = Math.abs(toX(bp) - zx) * g;
        if (hb) {
          ctx.save(); ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(8, y - rowH / 2 + 1, W - 16, rowH - 2, 8); else ctx.rect(8, y - rowH / 2 + 1, W - 16, rowH - 2);
          ctx.fillStyle = P.card; ctx.fill(); ctx.restore();
        }
        otxt(ctx, name, 16, y, narrow ? 10 : 12, P.ink, 'left', 800);
        /* 轨道 */
        ctx.save(); ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, y - th / 2, Math.max(2, toX(bp) >= zx ? toX(bp) - zx : zx - toX(bp)), th, th / 2); else ctx.rect(bx, y - th / 2, Math.abs(toX(bp) - zx), th);
        ctx.fillStyle = P.track; ctx.fill(); ctx.restore();
        /* 填充条 */
        if (bw > 1) {
          const grd = ctx.createLinearGradient(bx, 0, bx + bw, 0);
          const col = hb ? P.teal : P.gray;
          grd.addColorStop(0, col); grd.addColorStop(1, hb ? (pixel ? '#67e8f9' : '#2dd4bf') : col);
          ctx.save(); ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(bx, y - th / 2, bw, th, th / 2); else ctx.rect(bx, y - th / 2, bw, th);
          ctx.fillStyle = grd; ctx.fill(); ctx.restore();
        }
        /* 端点球 + 数值 */
        const ex = zx + (toX(bp) - zx) * g;
        ctx.save(); ctx.beginPath(); ctx.arc(ex, y, narrow ? 3.2 : 4, 0, Math.PI * 2);
        ctx.fillStyle = hb ? P.teal : P.gray; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = pixel ? '#15151f' : '#fff'; ctx.stroke(); ctx.restore();
        const val = bp + ' ℃';
        const fullW = Math.abs(toX(bp) - zx);
        if (narrow && fullW > 56) {
          /* 窄屏：数值写进条内，避免与左侧名称相撞 */
          if (bp >= 0) otxt(ctx, val, zx + fullW * g - 8, y, 8.5, '#fff', 'right', 800);
          else otxt(ctx, val, zx - fullW * g + 8, y, 8.5, '#fff', 'left', 800);
        } else if (bp >= 0) otxt(ctx, val, ex + (narrow ? 6 : 8), y, narrow ? 8.5 : 10, hb ? P.teal : P.muted, 'left', 700);
        else otxt(ctx, val, ex - (narrow ? 6 : 8), y, narrow ? 8.5 : 10, hb ? P.teal : P.muted, 'right', 700);
      });
      /* 右上角结论 pill（避开左上角徽标） */
      const pw = narrow ? 132 : 152;
      opill(ctx, W - pw - 14, 8, pw, 22, '氢键 → 沸点反常高', P.softTeal, P.teal);
    },
  };

  /* 9. 最密堆积 */
  DEMOS['packing'] = {
    mode: '3d',
    title: '金属堆积模型 · 空间利用率与空隙',
    badge: '金属晶体 · 堆积方式',
    controls: [
      { type: 'slider', key: 'mode', label: '切换堆积方式', min: 0, max: 3, step: 1, value: 0, fmt: v => ['简单立方 SC', '体心立方 BCC', '面心立方 FCC', '六方最密 HCP'][v] },
    ],
    explain(s) {
      const f = s.opts.focus;
      const arr = [
        '<b>简单立方（SC）</b>：只有 8 个顶点，配位数 6，空间利用率 52.4%。金属单质中只有 α-钋采取这种堆积，空隙太大。',
        '<b>体心立方（BCC）</b>：顶点 + 体心，配位数 8，空间利用率 68.0%。碱金属（Na、K）及 Fe、W 属此类。',
        '<b>面心立方最密堆积（FCC / A1）</b>：ABCABC… 三层重复，配位数 12，空间利用率 74.0%，存在四面体空隙与八面体空隙；Cu、Al、Ag 属此类。',
        '<b>六方最密堆积（HCP / A3）</b>：ABAB… 两层重复，配位数 12，空间利用率 74.0%；Mg、Zn、Ti 属此类。',
      ];
      let i = val(s, 'mode', 0);
      if (f === 'sc') i = 0; else if (f === 'fcc') i = 2; else if (f === 'hcp') i = 3;
      return { html: arr[i] + '<br>离子晶体的结构常以最密堆积为骨架：阴离子作最密堆积，阳离子填入四面体或八面体空隙。', formula: '空间利用率：SC 52.4% < BCC 68.0% < FCC / HCP 74.0%' };
    },
    cam: { dist: 10.5, theta: 0.6, phi: 1.08, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      root.scale.setScalar(1.72);
      return { root, mode: -1, balls: [] };
    },
    update(parts, s, dt, anim) {
      let mode = val(s, 'mode', 0);
      if (s.opts.focus) {
        const map = { sc: 0, fcc: 2, hcp: 3 };
        if (map[s.opts.focus] !== undefined) mode = map[s.opts.focus];
      }
      if (parts.mode !== mode) {
        while (parts.root.children.length) parts.root.remove(parts.root.children[0]);
        parts.balls = [];
        parts.mode = mode;
        anim.enter = 0;
        const add = (x, y, z, color) => {
          const m = ball(parts.root, color, 0.44, x, y, z);
          m.userData.r = 0.44;
          parts.balls.push(m);
        };
        const s3 = Math.sqrt(3);
        if (mode === 0 || mode === 1 || mode === 2) {
          for (let i = 0; i <= 1; i++) for (let j = 0; j <= 1; j++) for (let k = 0; k <= 1; k++) add(i - 0.5, j - 0.5, k - 0.5, '#94a3b8');
          if (mode === 1) add(0, 0, 0, '#38bdf8');
          if (mode === 2) {
            add(0, 0, 0.5, '#0d9488'); add(0, 0, -0.5, '#0d9488');
            add(0, 0.5, 0, '#0d9488'); add(0, -0.5, 0, '#0d9488');
            add(0.5, 0, 0, '#0d9488'); add(-0.5, 0, 0, '#0d9488');
          }
        } else {
          const ring = (y, off, color) => {
            add(off, y, 0, color);
            for (let k = 0; k < 6; k++) {
              const a = k * Math.PI / 3;
              add(off + Math.cos(a), y, Math.sin(a), color);
            }
          };
          ring(-0.408, 0, '#94a3b8');
          [0, 120, 240].forEach(deg => {
            const a = deg * Math.PI / 180;
            add(Math.cos(a) * 0.577, 0.408, Math.sin(a) * 0.577, '#7c3aed');
          });
          ring(1.224, 0, '#94a3b8');
        }
      }
      const e = anim.enter === undefined ? 1 : anim.enter;
      const sc = 0.02 + 0.98 * Math.max(0, easeOutBack(e));
      parts.balls.forEach(b => b.scale.setScalar(b.userData.r * sc));
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      let mode = val(s, 'mode', 0);
      if (s.opts.focus) { const map = { sc: 0, fcc: 2, hcp: 3 }; if (map[s.opts.focus] !== undefined) mode = map[s.opts.focus]; }
      const data = [
        ['简单立方 SC', '52.4%', 0.524, '6', 'Po', '#94a3b8'],
        ['体心立方 BCC', '68.0%', 0.680, '8', 'Fe / W / Na', '#38bdf8'],
        ['面心立方 FCC', '74.0%', 0.740, '12', 'Cu / Al / Ag', '#2dd4bf'],
        ['六方最密 HCP', '74.0%', 0.740, '12', 'Mg / Zn / Ti', '#a78bfa'],
      ][mode];
      otxt(ctx, data[0] + ' · 配位数 ' + data[3], 14, 22, 11, 'rgba(226,232,240,0.88)', 'left', 700);
      otxt(ctx, '空间利用率 ' + data[1], 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      obar(ctx, 14, H - 22, narrow ? 120 : 170, 8, data[2], data[5], 'rgba(255,255,255,0.12)');
      otxt(ctx, '代表：' + data[4], narrow ? 146 : 196, H - 18, 11, 'rgba(148,163,184,0.95)', 'left', 600);
    },
  };

  /* 10. 钙钛矿与铁电性 */
  DEMOS['perovskite'] = {
    mode: '3d',
    title: '钙钛矿与铁电性 · 中心离子偏移',
    badge: '离子晶体 · 铁电 / 压电',
    controls: [
      { type: 'slider', key: 'field', label: '外电场 / 压力方向', min: -100, max: 100, step: 5, value: 40, fmt: v => (v > 0 ? '+' : '') + v + '%' },
    ],
    explain(s) {
      if (s.opts.focus === 'piezo') return { html: '<b>压电效应</b>：对 BaTiO₃ 或石英晶体施加压力，晶格畸变使正负电荷重心进一步分离，晶体两端出现异号电荷（正压电效应）；反过来加电压则晶体发生形变（逆压电效应）。用于石英钟、超声探头与压电点火器。', formula: '机械能 ⇄ 电能（晶体必须无对称中心）' };
      return { html: '<b>钙钛矿 ABX₃ 与铁电性</b>：BaTiO₃ 中 Ti⁴⁺ 半径小、电荷高，在 TiO₆ 八面体内偏离几何中心，正负电荷重心不重合，产生<b>自发极化</b>；外加电场可使极化方向翻转，即铁电性。这种结构还可容纳多种离子，衍生出光伏钙钛矿材料。', formula: 'Ba²⁺(顶点) + Ti⁴⁺(体心) + O²⁻(面心) → BaTiO₃' };
    },
    cam: { dist: 12, theta: 0.62, phi: 1.1, target: [0, 0, 0] },
    build(s) {
      const root = new T.Group();
      const a = 1.85;
      const d = a * 2;
      /* 顶点 Ba */
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
        ball(root, '#60a5fa', 0.44, (i - 0.5) * d, (j - 0.5) * d, (k - 0.5) * d);
      }
      /* 面心 O */
      const Opos = [
        [a, 0, 0], [-a, 0, 0], [0, a, 0], [0, -a, 0], [0, 0, a], [0, 0, -a]
      ];
      Opos.forEach(p => ball(root, '#ef4444', 0.28, p[0], p[1], p[2]));
      /* 八面体棱 */
      const edges = [[0, 2], [2, 1], [1, 3], [3, 0], [0, 4], [4, 1], [1, 5], [5, 0], [2, 4], [4, 3], [3, 5], [5, 2]];
      edges.forEach(([i, j]) => {
        bond(root, V(Opos[i][0], Opos[i][1], Opos[i][2]), V(Opos[j][0], Opos[j][1], Opos[j][2]), '#94a3b8', 0.05);
      });
      const ti = ball(root, '#f59e0b', 0.4, 0, 0, 0);
      const arrowMat = glowMat('#22d3ee');
      const arrow = new T.Mesh(gBond(), arrowMat);
      root.add(arrow);
      return { root, ti, arrow, a };
    },
    update(parts, s, dt, anim) {
      const f = val(s, 'field', 40) / 100;
      const piezo = s.opts.focus === 'piezo';
      anim.field = approach(anim.field || 0, f, 5, dt);
      parts.ti.position.x = anim.field * 0.42;
      parts.ti.position.z = anim.field * 0.18;
      if (piezo) {
        const p = Math.abs(anim.field);
        parts.root.scale.set(1 + p * 0.04, 1 - p * 0.05, 1 + p * 0.04);
      } else {
        parts.root.scale.set(1, 1, 1);
      }
      const len = Math.abs(anim.field) * 1.1 + 0.001;
      const x0 = parts.ti.position.x, z0 = parts.ti.position.z;
      setBond(parts.arrow, V(x0, -1.6, z0), V(x0 + anim.field * 1.1, -1.6, z0), 0.045);
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      const piezo = s.opts.focus === 'piezo';
      const f = anim.field || 0;
      otxt(ctx, piezo ? 'BaTiO₃ 压电效应 · 加压产生极化' : 'BaTiO₃ 钙钛矿 · Ti⁴⁺ 偏离八面体中心', 14, 22, 11, 'rgba(226,232,240,0.88)', 'left', 700);
      opill(ctx, W - (narrow ? 110 : 156), 14, narrow ? 98 : 144, 24, Math.abs(f) > 0.08 ? '正负电荷重心分离' : '对称中心 · 无极化', Math.abs(f) > 0.08 ? 'rgba(245,158,11,0.22)' : 'rgba(148,163,184,0.22)', Math.abs(f) > 0.08 ? '#fcd34d' : '#cbd5e1');
      otxt(ctx, (piezo ? '施加压力' : '外电场') + ' ' + Math.round(f * 100) + '% → Ti⁴⁺ 偏移 ' + Math.round(Math.abs(f) * 100) + '%', 14, H - 16, 11, 'rgba(203,213,225,0.9)', 'left', 600);
    },
  };

  /* 11. 同素异形体：石墨 vs 金刚石 */
  DEMOS['polymorph'] = {
    mode: '3d',
    title: '同素异形体 · 石墨 vs 金刚石',
    badge: '结构决定性质 · 经典对比',
    controls: [
      { type: 'toggle', key: 'slide', label: '推动石墨层滑移', def: true },
    ],
    explain(s) {
      if (s.opts.focus === 'c60') return { html: '<b>C₆₀ 是分子晶体，不是共价晶体！</b>判断晶体类型看的是「微粒间作用力」而非元素种类：C₆₀ 以独立足球烯分子存在，分子间是范德华力（约 600 ℃ 升华）；石墨是混合型晶体、金刚石是共价晶体。', formula: '同由碳元素组成：金刚石（共价）｜ 石墨（混合）｜ C₆₀（分子）' };
      return { html: '<b>同为碳原子，性质截然不同——结构决定性质</b>：<br>石墨 sp² 层状，层内 C—C 键长 142 pm（比金刚石 154 pm 更短、键能更大），层间仅范德华力 → 质软易滑、沿层导电、熔点约 3652~3850 ℃。<br>金刚石 sp³ 三维网状 → 天然最硬、不导电、熔点 > 3550 ℃。<br><b>易错</b>：石墨熔点反而高于金刚石，因为熔化要破坏层内更强的共价键。', formula: 'sp² 层状（石墨） vs sp³ 三维网（金刚石）' };
    },
    cam: { dist: 18, theta: 0.45, phi: 1.1, target: [0, 0, 0] },
    build(s) {
      const root = new T.Group();
      const isC60 = s.opts.focus === 'c60';
      const parts = { root };
      if (isC60) {
        const g = new T.Group();
        const geo = new T.IcosahedronGeometry(1.5, 1);
        const pos = geo.attributes.position;
        const seen = new Set(), pts = [];
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const key = x.toFixed(2) + ',' + y.toFixed(2) + ',' + z.toFixed(2);
          if (seen.has(key)) continue;
          seen.add(key); pts.push([x, y, z]);
        }
        pts.forEach(p => ball(g, '#475569', 0.18, p[0], p[1], p[2]));
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]);
          if (d < 0.95) bond(g, V(pts[i][0], pts[i][1], pts[i][2]), V(pts[j][0], pts[j][1], pts[j][2]), '#94a3b8', 0.06);
        }
        root.add(g);
        parts.c60 = g;
        return parts;
      }
      const left = new T.Group();
      left.position.x = -3.3;
      const layers = [];
      for (let i = 0; i < 3; i++) {
        const g = honeycombGroup(left, { cols: 2, rows: 1, scale: 0.68, colorA: '#64748b', colorB: '#64748b', bondColor: '#94a3b8' });
        g.position.y = (i - 1) * 1.5;
        layers.push(g);
      }
      root.add(left);
      const right = new T.Group();
      right.position.x = 3.3;
      right.scale.setScalar(0.82);
      const d = diamondPts(3.4);
      d.pts.forEach(p => ball(right, '#475569', 0.24, p[0], p[1], p[2]));
      d.bonds.forEach(([i, j]) => bond(right, V(d.pts[i][0], d.pts[i][1], d.pts[i][2]), V(d.pts[j][0], d.pts[j][1], d.pts[j][2]), '#94a3b8', 0.07));
      root.add(right);
      parts.layers = layers;
      return parts;
    },
    update(parts, s, dt, anim) {
      if (parts.c60) { parts.c60.rotation.y = s.t * 0.35; return; }
      const on = flg(s, 'slide', true);
      const auto = on && s.playing ? Math.sin(s.t * 1.2) * 0.5 : 0;
      anim.slide = approach(anim.slide || 0, auto, 4, dt);
      parts.layers[0].position.x = anim.slide * 1.1;
      parts.layers[1].position.x = anim.slide * 0.55;
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      if (s.opts.focus === 'c60') {
        otxt(ctx, 'C₆₀ 足球烯分子 · 分子间只有范德华力', 14, 22, 11, 'rgba(226,232,240,0.88)', 'left', 700);
        opill(ctx, W - (narrow ? 116 : 156), 14, narrow ? 104 : 144, 24, '分子晶体 ✓', 'rgba(245,158,11,0.2)', '#fcd34d');
        otxt(ctx, '分子内共价键强，但分子间作用力弱 → 约 600 ℃ 升华', 14, H - 16, 11, 'rgba(203,213,225,0.9)', 'left', 600);
        return;
      }
      otxt(ctx, '石墨（sp² · 混合型）', narrow ? 14 : W * 0.25, 22, 11, '#5eead4', narrow ? 'left' : 'center', 700);
      otxt(ctx, '金刚石（sp³ · 共价晶体）', narrow ? W - 14 : W * 0.75, 22, 11, '#c4b5fd', narrow ? 'right' : 'center', 700);
      otxt(ctx, '层内 142 pm · 软 / 易滑 / 沿层导电', 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      otxt(ctx, '三维共价网 · 最硬 / 不导电 / >3550 ℃', narrow ? 14 : W * 0.52, narrow ? H - 16 : H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
    },
  };

  /* 12. SiO₂ 与 CO₂ */
  DEMOS['network-vs-molecular'] = {
    mode: '3d',
    title: 'SiO₂ 与 CO₂ · 化学式相似，性质天差地别',
    badge: '高频易错 · 晶体类型',
    controls: [
      { type: 'slider', key: 'temp', label: '加热温度', min: 0, max: 100, value: 10, fmt: v => v + '%' },
    ],
    explain() {
      return { html: '<b>为什么 CO₂ 是气体而 SiO₂ 是坚硬石英？</b><br>C 半径小，能与 O 形成稳定 C=O 双键，得到独立的 CO₂ 分子，分子间只有微弱范德华力（-78.5 ℃ 升华）。<br>Si 半径大，难形成稳定 Si=O 双键，改为 4 个 Si—O 单键并桥连成三维共价网（1713 ℃ 熔化），晶体中<b>不存在 SiO₂ 分子</b>。', formula: 'CO₂：分子晶体，升华 -78.5 ℃  ｜  SiO₂：共价晶体，熔点 1713 ℃' };
    },
    cam: { dist: 17, theta: 0.45, phi: 1.1, target: [0, 0, 0] },
    build() {
      const root = new T.Group();
      /* 左：SiO₂ 四面体网 */
      const left = new T.Group();
      left.position.x = -3.2;
      left.scale.setScalar(0.86);
      const a = 3.0;
      const d = diamondPts(a);
      const si = d.pts;
      const bonds = d.bonds;
      si.forEach(p => ball(left, '#f59e0b', 0.24, p[0], p[1], p[2]));
      const oPts = [];
      bonds.forEach(([i, j]) => {
        const mx = (si[i][0] + si[j][0]) / 2, my = (si[i][1] + si[j][1]) / 2, mz = (si[i][2] + si[j][2]) / 2;
        oPts.push([mx, my, mz]);
        bond(left, V(si[i][0], si[i][1], si[i][2]), V(mx, my, mz), '#fb7185', 0.06);
        bond(left, V(mx, my, mz), V(si[j][0], si[j][1], si[j][2]), '#fb7185', 0.06);
      });
      oPts.forEach(p => ball(left, '#ef4444', 0.17, p[0], p[1], p[2]));
      root.add(left);
      /* 右：CO₂ 分子晶格 */
      const right = new T.Group();
      right.position.x = 3.2;
      const mols = [];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) for (let k = 0; k < 2; k++) {
        const g = new T.Group();
        ball(g, '#ef4444', 0.22, -0.5, 0, 0);
        ball(g, '#475569', 0.19, 0, 0, 0);
        ball(g, '#ef4444', 0.22, 0.5, 0, 0);
        bond(g, V(-0.34, 0, 0), V(-0.12, 0, 0), '#94a3b8', 0.065);
        bond(g, V(0.12, 0, 0), V(0.34, 0, 0), '#94a3b8', 0.065);
        const x = (c - 0.5) * 1.7, y = (r - 0.5) * 1.4, z = (k - 0.5) * 1.7;
        g.position.set(x, y, z);
        g.userData.base = [x, y, z];
        g.userData.idx = r * 4 + c * 2 + k;
        right.add(g);
        mols.push(g);
      }
      root.add(right);
      return { root, left, right, mols };
    },
    update(parts, s, dt, anim) {
      const heat = val(s, 'temp', 10) / 100;
      anim.heat = approach(anim.heat || 0, heat, 5, dt);
      const h = anim.heat;
      parts.left.rotation.y = Math.sin(s.t * 0.5) * 0.08;
      parts.mols.forEach(m => {
        const b = m.userData.base, idx = m.userData.idx;
        const fly = Math.max(0, h - 0.2 - idx * 0.05) * 5.5;
        m.position.set(b[0] + Math.sin(idx * 1.3 + s.t) * fly * 0.3, b[1] + fly, b[2] + Math.cos(idx * 1.7 + s.t) * fly * 0.2);
        m.rotation.y = s.t * 0.4 + idx;
      });
    },
    overlay(ctx, W, H, s, anim) {
      const narrow = W < 500;
      otxt(ctx, 'SiO₂ 共价晶体', narrow ? 14 : W * 0.25, 22, 11, '#fcd34d', narrow ? 'left' : 'center', 700);
      otxt(ctx, 'CO₂ 分子晶体', narrow ? W - 14 : W * 0.75, 22, 11, '#fdba74', narrow ? 'right' : 'center', 700);
      otxt(ctx, '四面体共顶三维网 · 熔点 1713 ℃', 14, H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      otxt(ctx, '独立分子 · 常压 -78.5 ℃ 升华', narrow ? 14 : W * 0.52, narrow ? H - 16 : H - 34, 11, 'rgba(203,213,225,0.9)', 'left', 600);
      otxt(ctx, '化学式相似 ≠ 晶体类型相同', 14, H - 15, 11, 'rgba(148,163,184,0.9)', 'left', 600);
    },
  };

  /* ============================================================
     引擎
     ============================================================ */
  let renderer = null, scene = null, camera = null, root = null, current = null, parts = null, camCfg = null;
  let W = 0, H = 0, canvasEl = null;

  function init(canvas) {
    if (renderer || !T) return;
    canvasEl = canvas;
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(40, 1, 0.1, 300);
    root = new T.Group();
    scene.add(root);
    scene.add(new T.HemisphereLight(0xffffff, 0x475569, 1.0));
    const d1 = new T.DirectionalLight(0xffffff, 0.95); d1.position.set(7, 12, 9); scene.add(d1);
    const d2 = new T.DirectionalLight(0x93c5fd, 0.45); d2.position.set(-8, -5, -7); scene.add(d2);
    const d3 = new T.DirectionalLight(0xfde68a, 0.3); d3.position.set(0, -8, 6); scene.add(d3);
  }

  function setScene(def, state) {
    if (!renderer || !def) return;
    current = def;
    while (root.children.length) root.remove(root.children[0]);
    parts = def.build(state);
    root.add(parts.root);
    camCfg = Object.assign({ dist: 12, theta: 0.55, phi: 1.1, target: [0, 0, 0] }, def.cam || {});
  }

  function render(dt, state, w, h) {
    if (!renderer || !current) return;
    if (w !== W || h !== H) {
      W = w; H = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const anim = state.anim || (state.anim = {});
    if (current.update) current.update(parts, state, dt, anim);
    const aspect = w / h;
    const fit = Math.max(1, 2.3 / aspect);
    const enter = anim.enter === undefined ? 1 : anim.enter;
    const dist = camCfg.dist * fit * (1.18 - 0.18 * enter);
    const th = camCfg.theta + Math.sin(state.t * 0.35) * 0.1;
    const ph = camCfg.phi;
    const tg = camCfg.target;
    camera.position.set(
      tg[0] + dist * Math.sin(ph) * Math.sin(th),
      tg[1] + dist * Math.cos(ph),
      tg[2] + dist * Math.sin(ph) * Math.cos(th)
    );
    camera.lookAt(tg[0], tg[1], tg[2]);
    renderer.render(scene, camera);
  }

  function clearScene() {
    if (!root) return;
    while (root.children.length) root.remove(root.children[0]);
    current = null; parts = null;
  }

  window.CrystalLab3D = {
    ready: true,
    init, setScene, render, clearScene,
    DEMOS,
    ui: { otxt, opill, obar, oarrow },
  };
})();
