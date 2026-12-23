'use strict';

/* ============================================================
   晶胞性质手册 + 互动演示工具台
   统一动效系统：缓动补间 / 入场过渡 / 3D 微场景 + 2D 信息图调度
   ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  const DATA = window.CrystalProps ? window.CrystalProps.propertyData : {};
  const APP = window.CrystalApp;
  const canvas = $('lab-canvas');
  const ctx = canvas.getContext('2d');
  const canvas3d = $('lab-canvas-3d');

  let W = 720, H = 330, dpr = 1;
  let raf = 0, lastTs = 0;
  let propStructId = null;
  let labDemoId = null;
  let labOpts = {};
  let current3DId = null;
  let labChips = [];
  let state = { playing: true, t: 0, speed: 1, values: {}, flags: {}, anim: {}, dt: 0.016 };

  const val = (k, def) => state.values[k] !== undefined ? state.values[k] : (def || 0);
  const flg = (k, def) => state.flags[k] !== undefined ? !!state.flags[k] : !!def;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
  const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const tri = (t, period) => {
    const x = ((t % period) + period) % period / period;
    return x < 0.5 ? x * 4 - 1 : 3 - x * 4;
  };
  const isPixel = () => document.body.classList.contains('pixel-theme');

  /* ---------- 调色板 ---------- */
  function pal() {
    if (isPixel()) return {
      ink: '#f1f5f9', ink2: '#cbd5e1', muted: '#94a3b8', faint: '#64748b',
      line: '#334155', card: '#1e1e2b', cardBorder: '#34344a', track: '#2a2a3d',
      brand: '#22d3ee', blue: '#60a5fa', cyan: '#22d3ee', red: '#fb7185', amber: '#fbbf24',
      purple: '#a78bfa', green: '#4ade80', white: '#fff', bg0: '#15151f', bg1: '#1e1e2b',
      softBlue: 'rgba(96,165,250,0.16)', softGreen: 'rgba(74,222,128,0.16)', softRed: 'rgba(251,113,133,0.16)',
      softAmber: 'rgba(251,191,36,0.16)', softPurple: 'rgba(167,139,250,0.16)',
    };
    return {
      ink: '#1e293b', ink2: '#334155', muted: '#64748b', faint: '#94a3b8',
      line: '#e2e8f0', card: '#ffffff', cardBorder: '#e2e8f0', track: '#e2e8f0',
      brand: '#0d9488', blue: '#2563eb', cyan: '#0891b2', red: '#e11d48', amber: '#d97706',
      purple: '#7c3aed', green: '#16a34a', white: '#fff', bg0: '#f8fafc', bg1: '#eef2ff',
      softBlue: '#eff6ff', softGreen: '#f0fdf4', softRed: '#fff1f2',
      softAmber: '#fffbeb', softPurple: '#f5f3ff',
    };
  }

  /* ---------- 颜色工具 ---------- */
  function shade(hex, amt) {
    if (hex[0] !== '#') return hex;
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (amt > 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }

  /* ---------- 2D 绘图原语 ---------- */
  function rr(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }
  function txt(c, s, x, y, size, color, align, weight) {
    c.save();
    c.fillStyle = color || '#1e293b';
    c.font = (weight || 600) + ' ' + (size || 11) + 'px -apple-system, "Microsoft YaHei", sans-serif';
    c.textAlign = align || 'left';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
    c.restore();
  }
  function line(c, x1, y1, x2, y2, color, width, dash) {
    c.save();
    c.strokeStyle = color || '#cbd5e1';
    c.lineWidth = width || 1.5;
    c.lineCap = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.restore();
  }
  function arrow(c, x1, y1, x2, y2, color, width, head) {
    line(c, x1, y1, x2, y2, color, width || 2);
    const a = Math.atan2(y2 - y1, x2 - x1), h = head || 6;
    c.save();
    c.fillStyle = color;
    c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
    c.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45));
    c.closePath(); c.fill();
    c.restore();
  }
  function card(c, x, y, w, h, r, fill, stroke, shadow) {
    c.save();
    if (shadow !== false) { c.shadowColor = 'rgba(15,23,42,0.10)'; c.shadowBlur = 12; c.shadowOffsetY = 3; }
    rr(c, x, y, w, h, r || 10);
    c.fillStyle = fill || '#fff'; c.fill();
    c.restore();
    if (stroke) {
      c.save(); rr(c, x, y, w, h, r || 10);
      c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); c.restore();
    }
  }
  function pill(c, x, y, w, h, text, bg, fg) {
    c.save(); rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); c.restore();
    txt(c, text, x + w / 2, y + h / 2 + 0.5, 10, fg, 'center', 700);
  }
  function bar(c, x, y, w, h, ratio, color, bg) {
    c.save(); rr(c, x, y, w, h, h / 2); c.fillStyle = bg || '#e2e8f0'; c.fill(); c.restore();
    const fw = Math.max(0, Math.min(1, ratio)) * w;
    if (fw > 1.5) {
      const g = c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, shade(color, 0.3)); g.addColorStop(1, color);
      c.save(); rr(c, x, y, fw, h, h / 2); c.fillStyle = g; c.fill(); c.restore();
    }
  }
  function sball(c, x, y, r, color, stroke, label, labelColor) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
    g.addColorStop(0, shade(color, 0.5));
    g.addColorStop(0.55, color);
    g.addColorStop(1, shade(color, -0.28));
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = g; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.4; c.stroke(); }
    c.restore();
    if (label) {
      c.save();
      c.fillStyle = labelColor || '#fff';
      c.font = '800 ' + Math.max(7, Math.min(11, r * 0.92)) + 'px -apple-system, "Microsoft YaHei", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(label, x, y + 0.5);
      c.restore();
    }
  }
  function bgFill(c, w, h, P) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, P.bg0); g.addColorStop(1, P.bg1);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.save();
    c.fillStyle = isPixel() ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.045)';
    for (let y = 16; y < h; y += 24) for (let x = 16; x < w; x += 24) {
      c.beginPath(); c.arc(x, y, 1, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function bulb(c, cx, cy, r, on) {
    const a = clamp(on, 0, 1);
    if (a > 0.02) {
      const g = c.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.8);
      g.addColorStop(0, 'rgba(250,204,21,' + (0.5 * a) + ')');
      g.addColorStop(1, 'rgba(250,204,21,0)');
      c.save(); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 2.8, 0, Math.PI * 2); c.fill(); c.restore();
    }
    sball(c, cx, cy, r, a > 0.5 ? '#facc15' : '#cbd5e1', a > 0.5 ? '#eab308' : '#94a3b8');
    c.save();
    c.fillStyle = '#64748b';
    rr(c, cx - r * 0.42, cy + r * 0.82, r * 0.84, r * 0.5, 2); c.fill();
    c.restore();
  }

  /* ============================================================
     2D 信息图演示（8 个）
     ============================================================ */
  const DEMOS2D = {};

  /* 1. 离子晶体熔融 / 溶液导电 */
  DEMOS2D['ionic-conduct'] = {
    mode: '2d',
    title: '离子晶体 · 固态绝缘、熔融导电',
    badge: '离子晶体 · 自由离子',
    controls: [
      { type: 'slider', key: 'temp', label: '温度（NaCl 熔点 801 ℃）', min: 20, max: 1000, value: 200, fmt: v => v + ' ℃' },
      { type: 'toggle', key: 'water', label: '改为溶于水' },
    ],
    explain(s) {
      if (flg('water', false)) return { html: '<b>溶于水也导电</b>：极性水分子包围并拉出晶体表面的 Na⁺、Cl⁻，形成可自由移动的水合离子，接通电源后定向迁移形成电流。', formula: 'NaCl(s) → Na⁺(aq) + Cl⁻(aq)  ⇒  能导电' };
      return { html: '<b>固态不导电，熔融才导电</b>：固态时 Na⁺、Cl⁻ 被离子键固定在晶格结点，只能小幅振动；加热超过熔点 801 ℃ 后离子键被克服，产生自由移动的离子，通电即可导电。', formula: '固态：无自由移动离子（绝缘）  ｜  熔融：Na⁺、Cl⁻ 自由迁移（导电）' };
    },
    draw(c, w, h, s, anim) {
      const P = pal(); const narrow = w < 520; const dt = s.dt || 0.016;
      const temp = val('temp', 200), water = flg('water', false);
      const molten = water || temp >= 801;
      anim.molten = approach(anim.molten === undefined ? 0 : anim.molten, molten ? 1 : 0, 5, dt);
      anim.tempS = approach(anim.tempS === undefined ? temp : anim.tempS, temp, 8, dt);
      const m = anim.molten;
      const cw = narrow ? w - 32 : Math.max(280, Math.min(430, w * 0.52));
      const x0 = 16, y0 = 38, ch = h - (narrow ? 82 : 56);
      card(c, x0, y0, cw, ch, 14, water ? '#e0f2fe' : (isPixel() ? '#1b1b2a' : '#f8fafc'), P.line);
      /* 电极 */
      c.save(); c.fillStyle = '#64748b';
      rr(c, x0 + 9, y0 + 18, 6, ch - 36, 3); c.fill();
      rr(c, x0 + cw - 15, y0 + 18, 6, ch - 36, 3); c.fill();
      c.restore();
      txt(c, '＋', x0 + 12, y0 + 9, 10, P.red, 'center', 800);
      txt(c, '－', x0 + cw - 12, y0 + 9, 10, P.blue, 'center', 800);
      /* 离子 */
      const cols = narrow ? 5 : 6, rows = 4;
      const ix0 = x0 + 32, ix1 = x0 + cw - 32, iy0 = y0 + 22, iy1 = y0 + ch - 22;
      for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
        const bx = ix0 + cc * (ix1 - ix0) / (cols - 1);
        const by = iy0 + r * (iy1 - iy0) / (rows - 1);
        const phase = r * 7 + cc * 3;
        const isPos = (r + cc) % 2 === 0;
        const amp = m * (narrow ? 12 : 17);
        const x = bx + tri(s.t * 0.55 + phase * 0.31, 1) * amp;
        const y = by + tri(s.t * 0.42 + phase * 0.57, 1) * amp * 0.45 + (1 - m) * Math.sin(s.t * 8 + phase) * Math.min(2.4, temp / 380);
        sball(c, x, y, narrow ? (isPos ? 8 : 10) : (isPos ? 11 : 13), isPos ? P.red : P.blue, null, isPos ? '+' : '−', '#fff');
      }
      /* 水合分子点缀 */
      if (water) {
        for (let k = 0; k < 9; k++) {
          const wx = x0 + 30 + ((k * 53) % Math.max(40, cw - 60));
          const wy = y0 + 26 + ((k * 37) % Math.max(40, ch - 52));
          c.save(); c.globalAlpha = 0.45; sball(c, wx, wy, 4, '#94a3b8'); c.restore();
        }
      }
      /* 右侧面板 */
      const px = x0 + cw + 12, pw = w - px - 16;
      if (pw > 130) {
        card(c, px, y0, pw, ch, 14, P.card, P.cardBorder);
        const cx = px + pw / 2, cy = y0 + 42;
        bulb(c, cx, cy, narrow ? 15 : 19, m);
        txt(c, molten ? (water ? '水合离子自由移动' : '熔融：离子自由移动') : '固态：离子被固定', cx, cy + 42, narrow ? 10 : 11, m > 0.5 ? P.green : P.muted, 'center', 700);
        const by = y0 + ch - 40, bw = pw - 28;
        txt(c, '温度 ' + Math.round(anim.tempS) + ' ℃', px + 14, by - 12, narrow ? 10 : 11, P.ink, 'left', 700);
        bar(c, px + 14, by, bw, 8, (anim.tempS - 20) / 980, P.red, P.track);
        const markX = px + 14 + (801 - 20) / 980 * bw;
        line(c, markX, by - 4, markX, by + 12, P.red, 1.5);
        txt(c, '801 ℃', markX, by + 18, 9, P.red, 'center', 700);
      } else {
        pill(c, x0, h - 30, 150, 22, molten ? (water ? '水合离子 → 导电' : '熔融离子 → 导电') : '固态：离子被固定', m > 0.5 ? P.softGreen : P.softBlue, m > 0.5 ? P.green : P.muted);
        const bw = w - 190;
        if (bw > 50) {
          bar(c, 174, h - 22, bw - 48, 7, (anim.tempS - 20) / 980, P.red, P.track);
          txt(c, Math.round(anim.tempS) + ' ℃', w - 14, h - 18, 10, P.red, 'right', 700);
        }
      }
    },
  };

  /* 2. 晶格能与熔点 */
  DEMOS2D['lattice-energy'] = {
    mode: '2d',
    title: '离子键强弱 · 晶格能与熔点',
    badge: '离子晶体 · 比较规律',
    controls: [
      { type: 'slider', key: 'z', label: '离子电荷 |Z⁺| = |Z⁻|', min: 1, max: 2, step: 1, value: 1, fmt: v => '±' + v },
      { type: 'slider', key: 'r', label: '核间距 r⁺ + r⁻', min: 200, max: 340, step: 10, value: 280, fmt: v => v + ' pm' },
    ],
    explain() {
      return { html: '<b>离子晶体熔沸点由离子键强弱（晶格能）决定</b>：离子所带电荷越多、半径越小，静电作用越强，晶格能 U 越大，熔点越高。因此 MgO（±2、210 pm，2852 ℃）远高于 NaCl（±1、279 pm，801 ℃），也高于 CsCl（±1、294 pm，645 ℃）。', formula: '晶格能 U ∝ (Z⁺ × Z⁻) / (r⁺ + r⁻)' };
    },
    draw(c, w, h, s, anim) {
      const P = pal(); const narrow = w < 520; const dt = s.dt || 0.016;
      const z = val('z', 1), r = val('r', 280);
      anim.z = approach(anim.z === undefined ? z : anim.z, z, 8, dt);
      anim.r = approach(anim.r === undefined ? r : anim.r, r, 8, dt);
      /* 公式卡片放右上角，避开左上角徽标 */
      const fcw = narrow ? 168 : 224;
      card(c, w - 16 - fcw, 12, fcw, 32, 9, P.card, P.cardBorder);
      txt(c, 'U ∝ Z⁺Z⁻ / (r⁺ + r⁻)', w - 16 - fcw / 2, 28, narrow ? 12 : 13, P.brand, 'center', 800);
      const items = [
        { name: 'NaCl', z: 1, r: 279, mp: 801, u: 785, color: P.blue },
        { name: 'CsCl', z: 1, r: 294, mp: 645, u: 657, color: P.cyan },
        { name: 'MgO', z: 2, r: 210, mp: 2852, u: 3791, color: P.red },
      ];
      const bx = narrow ? 62 : 88, bw = narrow ? w - bx - 76 : Math.min(350, w - bx - 110);
      items.forEach((it, i) => {
        const y = 64 + i * (narrow ? 40 : 50);
        txt(c, it.name, 18, y + 10, narrow ? 11 : 13, P.ink, 'left', 800);
        bar(c, bx, y, bw, narrow ? 16 : 20, it.mp / 3000, it.color, P.track);
        txt(c, it.mp + ' ℃', bx + bw + 8, y + (narrow ? 8 : 10), narrow ? 10 : 11, it.color, 'left', 800);
        if (!narrow) txt(c, 'Z=±' + it.z + ' · r=' + it.r + ' pm · U≈' + it.u + ' kJ/mol', bx, y + 34, 10, P.muted, 'left', 600);
      });
      const ry = h - (narrow ? 46 : 60);
      card(c, 16, ry, w - 32, narrow ? 36 : 48, 12, isPixel() ? '#1b2b2a' : '#f0fdfa', isPixel() ? '#22d3ee' : '#99f6e4');
      const zz = Math.round(anim.z), rr2 = Math.round(anim.r / 10) * 10;
      const u = Math.round(zz * zz * 280 / rr2 * 100);
      const mp = Math.round(zz * zz * 280 / rr2 * 801);
      txt(c, 'Z=±' + zz + '，r=' + rr2 + ' pm → 相对晶格能 ' + u + '，熔点约 ' + mp + ' ℃', 30, ry + (narrow ? 18 : 24), narrow ? 10.5 : 12, P.brand, 'left', 800);
    },
  };

  /* 3. 配位数 */
  DEMOS2D['coordination'] = {
    mode: '2d',
    title: '晶胞配位数 · 最近邻分析',
    badge: '结构解析 · 配位数',
    controls: [
      { type: 'slider', key: 'which', label: '切换典型结构', min: 0, max: 4, step: 1, value: 0, fmt: v => ['NaCl 6:6', 'CsCl 8:8', 'ZnS 4:4', 'CaF₂ 8:4', '钙钛矿 12:6:6'][v] },
    ],
    explain(s) {
      let i = val('which', 0);
      if (s && s.opts && s.opts.focus) {
        const map = { nacl: 0, cscl: 1, zns: 2, caf2: 3, perovskite: 4 };
        if (map[s.opts.focus] !== undefined) i = map[s.opts.focus];
      }
      const arr = [
        '<b>NaCl（6:6）</b>：r⁺/r⁻ ≈ 0.525，Na⁺ 被 6 个 Cl⁻ 八面体包围，Cl⁻ 同样被 6 个 Na⁺ 包围。',
        '<b>CsCl（8:8）</b>：r⁺/r⁻ ≈ 0.934，Cs⁺ 较大，可同时接触 8 个顶点 Cl⁻，形成立方体配位。注意它不是体心立方金属！',
        '<b>ZnS 闪锌矿（4:4）</b>：Zn²⁺ 占一半四面体空隙，每个 Zn 被 4 个 S 四面体包围，与金刚石拓扑相同。',
        '<b>CaF₂ 萤石（8:4）</b>：Ca²⁺ 面心立方，F⁻ 占全部四面体空隙；Ca²⁺ 配位 8，F⁻ 配位 4，比值 2:1 对应 CaF₂。',
        '<b>钙钛矿 ABX₃（12:6:6）</b>：A 位离子 12 配位，B 位离子被 6 个 X 八面体配位，X 同时邻接 2 个 B 与 4 个 A。',
      ];
      return { html: arr[i] + '<br>配位数主要由<b>正负离子半径比 r⁺/r⁻</b>决定：半径比越大，能容纳的邻居越多。', formula: 'r⁺/r⁻：0.225~0.414 → 4  ｜  0.414~0.732 → 6  ｜  0.732~1.0 → 8' };
    },
    draw(c, w, h, s) {
      const P = pal(); const narrow = w < 520;
      let which = val('which', 0);
      if (s.opts.focus) {
        const map = { nacl: 0, cscl: 1, zns: 2, caf2: 3, perovskite: 4 };
        if (map[s.opts.focus] !== undefined) which = map[s.opts.focus];
      }
      const cfg = [
        { name: 'NaCl', ratio: '6 : 6', sub: 'Na⁺ 八面体配位', cc: P.red, nc: P.blue, cl: 'Na⁺', nl: 'Cl⁻', pts: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] },
        { name: 'CsCl', ratio: '8 : 8', sub: 'Cs⁺ 立方体配位', cc: P.red, nc: P.blue, cl: 'Cs⁺', nl: 'Cl⁻', pts: [[.8, .8, .8], [.8, .8, -.8], [.8, -.8, .8], [.8, -.8, -.8], [-.8, .8, .8], [-.8, .8, -.8], [-.8, -.8, .8], [-.8, -.8, -.8]] },
        { name: 'ZnS', ratio: '4 : 4', sub: 'Zn²⁺ 四面体配位', cc: P.red, nc: P.blue, cl: 'Zn²⁺', nl: 'S²⁻', pts: [[.62, .62, .62], [.62, -.62, -.62], [-.62, .62, -.62], [-.62, -.62, .62]] },
        { name: 'CaF₂', ratio: '8 : 4', sub: 'Ca²⁺ : F⁻', cc: P.red, nc: P.blue, cl: 'Ca²⁺', nl: 'F⁻', pts: [[.72, .72, .72], [.72, .72, -.72], [.72, -.72, .72], [.72, -.72, -.72], [-.72, .72, .72], [-.72, .72, -.72], [-.72, -.72, .72], [-.72, -.72, -.72]] },
        {
          name: '钙钛矿', ratio: '12 : 6 : 6', sub: 'A : B : X', cc: '#f59e0b', nc: P.red, cl: 'B', nl: 'X',
          pts: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
          extra: [[.82, .82, 0], [.82, -.82, 0], [-.82, .82, 0], [-.82, -.82, 0], [.82, 0, .82], [.82, 0, -.82], [-.82, 0, .82], [-.82, 0, -.82], [0, .82, .82], [0, .82, -.82], [0, -.82, .82], [0, -.82, -.82]],
        },
      ][which];
      const sc = narrow ? 42 : 54;
      const cx = narrow ? w * 0.34 : w * 0.31, cy = h * 0.52;
      const ay = 0.62 + Math.sin(s.t * 0.3) * 0.15, ax = 0.4;
      const pr = p => {
        const x0 = p[0] * Math.cos(ay) + p[2] * Math.sin(ay);
        const z0 = -p[0] * Math.sin(ay) + p[2] * Math.cos(ay);
        const y0 = p[1] * Math.cos(ax) - z0 * Math.sin(ax);
        const zz = p[1] * Math.sin(ax) + z0 * Math.cos(ax);
        return [cx + x0 * sc, cy + y0 * sc, zz];
      };
      const cen = pr([0, 0, 0]);
      cfg.pts.forEach(p => {
        const q = pr(p);
        line(c, cen[0], cen[1], q[0], q[1], q[2] < 0 ? 'rgba(100,116,139,0.3)' : 'rgba(100,116,139,0.55)', 1.4, q[2] < 0 ? [3, 3] : null);
      });
      const items = [];
      cfg.pts.forEach(p => { const q = pr(p); items.push({ q, color: cfg.nc, label: cfg.nl, r: 13 }); });
      if (cfg.extra) cfg.extra.forEach(p => { const q = pr(p); items.push({ q, color: P.blue, label: 'A', r: 8 }); });
      items.push({ q: cen, color: cfg.cc, label: cfg.cl, r: 17, center: true });
      items.sort((a, b) => a.q[2] - b.q[2]);
      items.forEach(it => {
        const k = 0.84 + 0.16 * (it.q[2] + 1.2) / 2.4;
        sball(c, it.q[0], it.q[1], Math.max(6, it.r * (narrow ? 0.8 : 1) * k), it.color, null, it.label, '#fff');
      });
      if (narrow) {
        const cw = 124;
        card(c, w - cw - 10, 38, cw, 72, 10, P.card, P.cardBorder);
        txt(c, cfg.name, w - cw, 55, 13, P.ink, 'left', 800);
        txt(c, cfg.ratio, w - cw, 77, 13, P.brand, 'left', 800);
        txt(c, cfg.sub, w - cw, 96, 8.5, P.muted, 'left', 600);
      } else {
        card(c, w - 246, 54, 220, 132, 14, P.card, P.cardBorder);
        txt(c, cfg.name, w - 226, 82, 17, P.ink, 'left', 800);
        txt(c, '配位数 ' + cfg.ratio, w - 226, 116, 15, P.brand, 'left', 800);
        txt(c, cfg.sub, w - 226, 148, 11, P.muted, 'left', 600);
        pill(c, w - 226, 162, 180, 24, '半径比决定配位数', P.softBlue, P.blue);
      }
    },
  };

  /* 4. 晶胞均摊法 */
  DEMOS2D['unit-cell-count'] = {
    mode: '2d',
    title: '晶胞均摊法 · 原子归属计算',
    badge: '必考计算 · 分摊规则',
    controls: [
      { type: 'slider', key: 'site', label: '选择原子位置', min: 0, max: 3, step: 1, value: 0, fmt: v => ['顶点 1/8', '棱心 1/4', '面心 1/2', '体心 1'][v] },
    ],
    explain() {
      return { html: '<b>均摊法口诀：顶点八分之一，棱上四分之一，面上二分之一，体心整个算。</b><br>例：NaCl 中 Cl⁻ = 8×1/8 + 6×1/2 = 4，Na⁺ = 12×1/4 + 1 = 4 → NaCl；CaTiO₃ 中 Ca = 8×1/8 = 1，Ti = 1，O = 6×1/2 = 3 → CaTiO₃。', formula: '顶点 ×1/8 ｜ 棱心 ×1/4 ｜ 面心 ×1/2 ｜ 体心 ×1' };
    },
    draw(c, w, h, s) {
      const P = pal(); const narrow = w < 520;
      const site = val('site', 0);
      const sz = narrow ? 96 : 128;
      const ox = narrow ? w * 0.28 : w * 0.25, cy = h * 0.52;
      const iso = (x, y, z) => [(x - z) * 0.866 * sz + ox, (x + z) * 0.5 * sz - y * sz + cy];
      const pts = [];
      for (let i = 0; i < 8; i++) pts.push(iso(i & 1, (i >> 1) & 1, (i >> 2) & 1));
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        const d = i ^ j;
        if (d === 1 || d === 2 || d === 4) {
          line(c, pts[i][0], pts[i][1], pts[j][0], pts[j][1], P.faint, 1.6);
        }
      }
      pts.forEach(p => { c.save(); c.beginPath(); c.arc(p[0], p[1], 3.2, 0, Math.PI * 2); c.fillStyle = P.faint; c.fill(); c.restore(); });
      /* 高亮位置 */
      const coords = [[0, 0, 0], [0.5, 0, 0], [0.5, 0.5, 0], [0.5, 0.5, 0.5]][site];
      const hp = iso(coords[0], coords[1], coords[2]);
      const pulse = 15 + Math.sin(s.t * 3) * 2.5;
      c.save();
      c.strokeStyle = P.brand; c.lineWidth = 1.6; c.globalAlpha = 0.55;
      c.beginPath(); c.arc(hp[0], hp[1], pulse, 0, Math.PI * 2); c.stroke();
      c.restore();
      sball(c, hp[0], hp[1], narrow ? 9 : 11, P.brand, null);
      /* 右侧卡片 */
      const info = [
        ['× 1/8', '被 8 个晶胞共用', 0.125],
        ['× 1/4', '被 4 个晶胞共用', 0.25],
        ['× 1/2', '被 2 个晶胞共用', 0.5],
        ['× 1', '完全属于本晶胞', 1],
      ][site];
      const px = narrow ? w * 0.54 : w * 0.55, pw = w - px - 16;
      const py = narrow ? 40 : 54, ph = narrow ? 104 : 132;
      card(c, px, py, pw, ph, 14, P.card, P.cardBorder);
      txt(c, '该位置贡献', px + 14, py + (narrow ? 18 : 22), narrow ? 9.5 : 11, P.muted, 'left', 600);
      txt(c, info[0], px + 14, py + (narrow ? 46 : 56), narrow ? 26 : 34, P.brand, 'left', 900);
      txt(c, info[1], px + 14, py + (narrow ? 72 : 90), narrow ? 9.5 : 11, P.ink, 'left', 600);
      bar(c, px + 14, py + ph - (narrow ? 20 : 24), pw - 28, narrow ? 7 : 9, info[2], P.brand, P.track);
      txt(c, '占本晶胞 ' + Math.round(info[2] * 100) + '%', px + pw - 14, py + (narrow ? 18 : 22), narrow ? 8.5 : 10, P.muted, 'right', 600);
      if (!narrow) pill(c, px, py + ph + 12, pw, 26, '拖动滑块切换 4 种位置', P.softBlue, P.blue);
    },
  };

  /* 5. 金属熔点差异 */
  DEMOS2D['metal-mp'] = {
    mode: '2d',
    title: '金属熔点差异 · 金属键强弱',
    badge: '金属晶体 · 规律与特例',
    controls: [
      { type: 'slider', key: 'temp', label: '环境温度', min: -50, max: 3500, step: 50, value: 25, fmt: v => v + ' ℃' },
    ],
    explain() {
      return { html: '<b>金属键越强，熔点越高</b>：金属阳离子半径越小、价电子数越多，金属键越强。<br>同周期 Na &lt; Mg &lt; Al；同主族 Li &gt; Na &gt; K；钨 W 有 6 个价电子且半径较小，熔点 3422 ℃ 为金属之最；汞 Hg 仅 -38.9 ℃，常温液态。<br><b>合金熔点通常低于各组分金属</b>（如钢低于纯铁）。', formula: '金属键强度 ∝ 价电子数 / 阳离子半径' };
    },
    draw(c, w, h, s, anim) {
      const P = pal(); const narrow = w < 520; const dt = s.dt || 0.016;
      const temp = val('temp', 25);
      anim.temp = approach(anim.temp === undefined ? temp : anim.temp, temp, 6, dt);
      const items = [['Hg', -38.9, '#94a3b8'], ['Na', 98, '#a78bfa'], ['K', 63.5, '#c084fc'], ['Li', 180, '#f472b6'], ['Al', 660, '#60a5fa'], ['Mg', 650, '#38bdf8'], ['Cu', 1085, '#f59e0b'], ['Fe', 1538, '#fb923c'], ['W', 3422, '#e11d48']];
      const x0 = narrow ? 54 : 70, rw = w - x0 - (narrow ? 56 : 70), y0 = narrow ? 52 : 58;
      line(c, x0, y0, x0 + rw, y0, P.faint, 1);
      [-100, 0, 500, 1000, 1500, 2000, 2500, 3000, 3500].forEach(v => {
        const x = x0 + (v + 100) / 3600 * rw;
        line(c, x, y0 - 3, x, y0 + 3, P.faint, 1);
        txt(c, String(v), x, y0 - 12, 8, P.muted, 'center', 600);
      });
      const rowH = (h - y0 - 26) / items.length;
      items.forEach(([name, mp, color], i) => {
        const y = y0 + 10 + i * rowH + rowH / 2;
        const x = x0 + (mp + 100) / 3600 * rw;
        const liquid = anim.temp >= mp;
        txt(c, name, 16, y, narrow ? 9 : 11, P.ink, 'left', 800);
        const th = Math.max(4, Math.min(9, rowH * 0.32));
        line(c, x0, y, x, y, liquid ? shade(color, 0.4) : color, th);
        sball(c, x, y, narrow ? 4 : 5, liquid ? P.blue : color, '#fff');
        txt(c, mp + '℃', x + (narrow ? 7 : 9), y, narrow ? 8 : 10, liquid ? P.blue : P.muted, 'left', 700);
      });
      const tx = x0 + (anim.temp + 100) / 3600 * rw;
      line(c, tx, y0 - 4, tx, h - 24, P.red, 2, [4, 3]);
      if (narrow) pill(c, w - 76, 6, 68, 18, Math.round(anim.temp) + ' ℃', P.softRed, P.red);
      else pill(c, clamp(tx - 34, 4, w - 72), h - 22, 68, 18, Math.round(anim.temp) + ' ℃', P.softRed, P.red);
    },
  };

  /* 6. 熔沸点总规律 */
  DEMOS2D['mp-compare'] = {
    mode: '2d',
    title: '熔沸点总规律 · 温度尺对比',
    badge: '规律总结 · 熔化克服的作用力',
    controls: [
      { type: 'slider', key: 'temp', label: '拖动温度游标', min: -100, max: 4000, step: 10, value: 25, fmt: v => v + ' ℃' },
    ],
    explain() {
      return { html: '<b>不同类型晶体一般规律</b>：共价晶体（断共价键）＞ 离子晶体（断离子键）＞ 分子晶体（克服范德华力 / 氢键）；金属晶体差别极大（W 3422 ℃，Hg -38.9 ℃）。<br><b>注意反例</b>：MgO(2852 ℃) &gt; SiO₂(1713 ℃)；W(3422 ℃) &gt; 晶体硅(1414 ℃)，不能机械套用排序。', formula: '熔化时克服的作用力决定熔点高低，必须指明「克服什么力」' };
    },
    draw(c, w, h, s, anim) {
      const P = pal(); const narrow = w < 520; const dt = s.dt || 0.016;
      const temp = val('temp', 25);
      anim.temp = approach(anim.temp === undefined ? temp : anim.temp, temp, 6, dt);
      const data = [
        ['干冰 CO₂', -78.5, 'mol'], ['冰 H₂O', 0, 'mol'], ['白磷 P₄', 44.1, 'mol'],
        ['钠 Na', 98, 'met'], ['氯化钠 NaCl', 801, 'ion'], ['晶体硅 Si', 1414, 'cov'],
        ['二氧化硅 SiO₂', 1713, 'cov'], ['氧化镁 MgO', 2852, 'ion'], ['钨 W', 3422, 'met'], ['金刚石 C', 3550, 'cov'],
      ];
      const col = { mol: P.amber, ion: P.blue, cov: P.purple, met: P.cyan };
      const x0 = narrow ? 96 : 132, rw = w - x0 - (narrow ? 56 : 76), y0 = narrow ? 54 : 58;
      const toX = v => x0 + (Math.log10(Math.max(10, v + 150)) - Math.log10(50)) / (Math.log10(4150) - Math.log10(50)) * rw;
      (narrow ? [-100, 0, 500, 4000] : [-100, 0, 100, 500, 1000, 2000, 4000]).forEach(v => {
        const x = toX(v);
        line(c, x, y0 - 4, x, h - 26, P.line, 1);
        txt(c, v + '℃', x, y0 - 14, 8, P.muted, 'center', 600);
      });
      /* 图例放到右上角，避开左上角的徽标 */
      const legend = [['共价', 'cov'], ['离子', 'ion'], ['分子', 'mol'], ['金属', 'met']];
      const legItem = narrow ? 40 : 46, legW = legend.length * legItem - 10;
      let lx = w - 16 - legW;
      legend.forEach(([lab, k]) => {
        c.save(); c.beginPath(); c.arc(lx + 4, 22, 4, 0, Math.PI * 2); c.fillStyle = col[k]; c.fill(); c.restore();
        txt(c, lab, lx + 12, 22, narrow ? 8.5 : 9.5, P.muted, 'left', 700);
        lx += legItem;
      });
      const rowH = (h - y0 - 26) / data.length;
      data.forEach(([name, mp, k], i) => {
        const y = y0 + i * rowH + rowH / 2;
        const x = toX(mp);
        const solid = anim.temp < mp;
        txt(c, name, 14, y, narrow ? 9 : 11, P.ink, 'left', 700);
        const th = Math.max(3, Math.min(8, rowH * 0.3));
        line(c, x0, y, x, y, solid ? col[k] : P.faint, th);
        sball(c, x, y, narrow ? 3.4 : 4.4, solid ? col[k] : P.faint, '#fff');
        txt(c, mp + '℃', x + 8, y, narrow ? 8 : 9.5, solid ? col[k] : P.muted, 'left', 700);
      });
      const tx = toX(anim.temp);
      line(c, tx, y0 - 6, tx, h - 20, P.red, 2, [4, 3]);
      pill(c, clamp(tx - 34, 4, w - 72), h - 20, 68, 18, Math.round(anim.temp) + ' ℃', P.softRed, P.red);
    },
  };

  /* 7. 半导体 */
  DEMOS2D['semiconductor'] = {
    mode: '2d',
    title: '晶体硅半导体 · 升温/光照导电增强',
    badge: '共价晶体 · 能带与载流子',
    controls: [
      { type: 'slider', key: 'energy', label: '温度 / 光照强度', min: 0, max: 100, value: 25, fmt: v => v + '%' },
    ],
    explain(s) {
      if (s.opts.focus === 'mos2') return { html: '<b>二硫化钼的层数效应</b>：体相 MoS₂ 是间接带隙半导体，剥成单层后变为直接带隙，能高效发光，是二维半导体器件的明星材料。温度升高或光照激发产生电子-空穴对，导电性增强。', formula: '体相 MoS₂（间接带隙）→ 单层 MoS₂（直接带隙）' };
      return { html: '<b>半导体为什么「升温更导电」？</b>晶体硅的价带与导带之间只有 1.12 eV 的禁带。温度升高或光照时，部分价电子获得能量跃迁到导带成为自由电子，并在价带留下<b>空穴</b>，二者都能导电；载流子越多，导电性越强——与金属（升温电阻增大）恰好相反。', formula: 'Si 禁带 Eg = 1.12 eV  ｜  T↑ / 光照↑ → 电子-空穴对↑ → 导电性↑' };
    },
    draw(c, w, h, s, anim) {
      const P = pal(); const narrow = w < 520; const dt = s.dt || 0.016;
      const e = val('energy', 25) / 100;
      anim.e = approach(anim.e === undefined ? e : anim.e, e, 5, dt);
      const ee = anim.e;
      const bx = 16, bw = narrow ? w * 0.6 : Math.min(420, w * 0.5);
      const condY = narrow ? 44 : 54, valY = h - (narrow ? 74 : 92);
      const bh = narrow ? 26 : 34;
      card(c, bx, condY, bw, bh, 8, P.softBlue, 'rgba(96,165,250,0.5)');
      txt(c, '导带（自由电子）', bx + 10, condY + bh / 2, narrow ? 8.5 : 11, P.blue, 'left', 800);
      card(c, bx, valY, bw, bh, 8, P.softPurple, 'rgba(129,140,248,0.5)');
      txt(c, '价带（成键电子）', bx + 10, valY + bh / 2, narrow ? 8.5 : 11, P.purple, 'left', 800);
      const gapY = (condY + bh + valY) / 2;
      txt(c, '禁带 Eg = 1.12 eV', bx + bw / 2, gapY, narrow ? 10 : 12, P.brand, 'center', 800);
      line(c, bx + bw * 0.16, gapY - 11, bx + bw * 0.16, gapY + 11, P.brand, 1.4, [3, 3]);
      line(c, bx + bw * 0.84, gapY - 11, bx + bw * 0.84, gapY + 11, P.brand, 1.4, [3, 3]);
      /* 电子只在标签右侧的通道里排布，避免压住文字 */
      const n = narrow ? 9 : 12;
      const ex0 = bx + (narrow ? 96 : 106), ex1 = bx + bw - 14;
      for (let k = 0; k < n; k++) {
        const p = clamp(ee * n - k, 0, 1);
        const x = ex0 + k * (ex1 - ex0) / (n - 1);
        const yv = valY + bh / 2, yc = condY + bh / 2;
        const y = yv + (yc - yv) * easeInOut(p);
        if (p > 0.02) {
          c.save(); c.globalAlpha = 0.9 * p;
          c.strokeStyle = P.red; c.lineWidth = 1.5;
          c.beginPath(); c.arc(x, yv, narrow ? 4 : 5, 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        sball(c, x, y, narrow ? 4 : 5, P.cyan, null);
      }
      if (ee > 0.55) {
        txt(c, '光照 / 高温激发', bx + bw / 2, gapY + (narrow ? 18 : 22), narrow ? 9 : 10, P.amber, 'center', 700);
      }
      /* 右侧面板 */
      const px = narrow ? bx + bw + 10 : w * 0.58, pw = w - px - 16;
      const py = narrow ? 40 : 54, ph = h - (narrow ? 70 : 76);
      card(c, px, py, pw, ph, 12, P.card, P.cardBorder);
      txt(c, '载流子数量', px + 12, py + (narrow ? 18 : 22), narrow ? 9 : 11, P.muted, 'left', 600);
      bar(c, px + 12, py + (narrow ? 28 : 34), pw - 24, narrow ? 8 : 11, ee, P.cyan, P.track);
      txt(c, '导电能力', px + 12, py + (narrow ? 50 : 64), narrow ? 9 : 11, P.muted, 'left', 600);
      bar(c, px + 12, py + (narrow ? 60 : 76), pw - 24, narrow ? 8 : 11, 0.04 + ee * 0.92, P.brand, P.track);
      /* 面板中部图例：电子 / 空穴 */
      if (!narrow) {
        const ly = py + ph * 0.46;
        sball(c, px + 24, ly, 5.5, P.cyan, null);
        txt(c, '自由电子 e⁻（跃迁到导带）', px + 38, ly, 10.5, P.ink2, 'left', 600);
        c.save(); c.strokeStyle = P.red; c.lineWidth = 1.6;
        c.beginPath(); c.arc(px + 24, ly + 26, 5.5, 0, Math.PI * 2); c.stroke(); c.restore();
        txt(c, '空穴 h⁺（价带留下的空位）', px + 38, ly + 26, 10.5, P.ink2, 'left', 600);
      }
      pill(c, px + 12, py + ph - (narrow ? 30 : 36), pw - 24, narrow ? 20 : 24, 'T↑ → 导电性↑', P.softGreen, P.green);
    },
  };

  /* 8. 铁磁性 */
  DEMOS2D['magnetic'] = {
    mode: '2d',
    title: '铁的铁磁性 · 磁畴与居里温度',
    badge: '金属晶体 · 特殊磁性',
    controls: [
      { type: 'slider', key: 'field', label: '外磁场强度', min: 0, max: 100, value: 20, fmt: v => v + '%' },
      { type: 'toggle', key: 'curie', label: '加热超过居里温度 770 ℃' },
    ],
    explain() {
      return { html: '<b>α-Fe 为什么有铁磁性？</b>铁原子未成对电子产生磁矩，相邻原子自发平行排列形成「磁畴」。无外磁场时各磁畴方向杂乱、相互抵消；加外磁场后磁畴转向合并，宏观显强磁性。<b>加热超过居里温度（铁 770 ℃）</b>后热运动打乱磁矩排布，铁磁性消失变为顺磁性。', formula: '磁畴取向一致 → 强磁性  ｜  T > 770 ℃ → 磁畴瓦解' };
    },
    draw(c, w, h, s, anim) {
      const P = pal(); const narrow = w < 520; const dt = s.dt || 0.016;
      const f = val('field', 20) / 100, curie = flg('curie', false);
      anim.align = approach(anim.align === undefined ? 0 : anim.align, curie ? 0 : f, 4, dt);
      anim.curie = approach(anim.curie === undefined ? 0 : anim.curie, curie ? 1 : 0, 4, dt);
      const align = anim.align * (1 - anim.curie);
      const cur = anim.curie > 0.5;
      const cols = 4, rows = 2;
      const cw = narrow ? 54 : 84, ch = narrow ? 44 : 62, gapx = narrow ? 8 : 12, gapy = narrow ? 8 : 12;
      const totalW = cols * cw + (cols - 1) * gapx;
      const ox = narrow ? (w - totalW) / 2 : 26, gy = narrow ? 42 : 54;
      for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
        const x = ox + cc * (cw + gapx), y = gy + r * (ch + gapy);
        card(c, x, y, cw, ch, 8, cur ? P.softRed : (align > 0.5 ? P.softBlue : P.card), cur ? 'rgba(239,68,68,0.35)' : P.cardBorder, false);
        const seed = r * 4 + cc;
        for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
          const mx = x + cw * (0.22 + a * 0.28), my = y + ch * (0.3 + b * 0.4);
          const base = ((seed * 7 + a * 3 + b * 5) % 7) * 0.9;
          let ang;
          if (cur) ang = base + Math.sin(s.t * 6 + seed + a + b) * 1.4;
          else ang = base * (1 - align) + Math.sin(s.t * 2 + seed) * 0.08 * (1 - align);
          const L = narrow ? 6 : 9;
          arrow(c, mx - Math.cos(ang) * L, my - Math.sin(ang) * L, mx + Math.cos(ang) * L, my + Math.sin(ang) * L, cur ? P.red : P.blue, 1.7, 4);
        }
      }
      /* 右侧状态（桌面） */
      if (!narrow) {
        const px = ox + totalW + 24, pw = w - px - 16, phc = rows * ch + gapy;
        card(c, px, gy, pw, phc, 14, P.card, P.cardBorder);
        txt(c, cur ? '超过居里温度' : (align > 0.5 ? '磁畴趋于同向' : '磁畴方向杂乱'), px + 16, gy + 24, 12, cur ? P.red : P.ink, 'left', 800);
        txt(c, cur ? '热运动打乱磁矩 → 铁磁性消失' : (align > 0.5 ? '外磁场使磁畴转向合并' : '各磁畴方向杂乱、相互抵消'), px + 16, gy + 46, 10, P.muted, 'left', 600);
        txt(c, '宏观磁性', px + 16, gy + 72, 10, P.muted, 'left', 600);
        bar(c, px + 16, gy + 82, pw - 32, 10, cur ? 0.02 : align, cur ? P.red : P.green, P.track);
        txt(c, '外磁场 ' + Math.round(f * 100) + '%', px + 16, gy + 108, 10, P.muted, 'left', 600);
        bar(c, px + 16, gy + 118, pw - 32, 10, cur ? 0 : f, P.blue, P.track);
      }
      /* 底部磁性条（仅窄屏，桌面端已在右侧卡片中显示） */
      if (narrow) {
        const by = h - 28;
        txt(c, '宏观磁性', 14, by, 9, P.muted, 'left', 700);
        const bx = 68, bw = w - 82;
        bar(c, bx, by - 5, bw, 9, cur ? 0.02 : align, cur ? P.red : P.green, P.track);
        txt(c, cur ? '失磁' : (align > 0.5 ? '强磁性' : '弱'), w - 12, by, 9, cur ? P.red : P.ink, 'right', 700);
      }
    },
  };

  /* ============================================================
     合并 3D 演示
     ============================================================ */
  const L3 = window.CrystalLab3D || { DEMOS: {}, ready: false };
  const DEMOS = Object.assign({}, DEMOS2D, L3.DEMOS || {});

  /* ============================================================
     引擎：调度、渲染、循环
     ============================================================ */
  function resizeCanvas() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  function render() {
    const d = DEMOS[labDemoId];
    if (!d) return;
    const anim = state.anim;
    state.opts = labOpts;
    state.narrow = W < 520;
    const is3D = d.mode === '3d' && !(d.use2D && d.use2D(state));
    const stage = document.querySelector('.lab-stage');
    if (stage) stage.classList.toggle('mode-3d', is3D);
    if (is3D) {
      if (canvas3d) {
        canvas3d.classList.remove('hidden');
        if (L3.ready) {
          if (!L3._inited) { L3.init(canvas3d); L3._inited = true; }
          if (current3DId !== labDemoId) {
            L3.setScene(d, state);
            current3DId = labDemoId;
            anim.enter = 0;
          }
          const cw = canvas3d.clientWidth || W, ch = canvas3d.clientHeight || H;
          L3.render(state.dt || 0.016, state, cw, ch);
        }
      }
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = clamp(anim.enter === undefined ? 0 : anim.enter, 0, 1);
      try { if (d.overlay) d.overlay(ctx, W, H, state, anim); } catch (e) {}
      ctx.restore();
    } else {
      if (canvas3d) canvas3d.classList.add('hidden');
      current3DId = null;
      const P = pal();
      bgFill(ctx, W, H, P);
      ctx.save();
      ctx.globalAlpha = clamp(anim.enter === undefined ? 0 : anim.enter, 0, 1);
      try { d.draw(ctx, W, H, state, anim); } catch (e) { txt(ctx, '动画渲染出错：' + e.message, 20, H / 2, 13, P.red); }
      ctx.restore();
    }
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    state.dt = dt;
    if (state.playing) state.t += dt;
    const en = state.anim.enter === undefined ? 0 : state.anim.enter;
    state.anim.enter = approach(en, 1, 6, dt);
    render();
    raf = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!raf) { lastTs = 0; raf = requestAnimationFrame(tick); }
  }
  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  /* ============================================================
     工具台 UI 与联动
     ============================================================ */
  function renderControls() {
    const d = DEMOS[labDemoId];
    const box = $('lab-controls');
    let html = '<button type="button" class="btn primary" id="lab-play">' + (state.playing ? '⏸ 暂停' : '▶ 播放') + '</button>';
    html += '<button type="button" class="btn" id="lab-reset">↺ 重置</button>';
    (d.controls || []).forEach(ctrl => {
      if (ctrl.type === 'slider') {
        const v = state.values[ctrl.key] !== undefined ? state.values[ctrl.key] : ctrl.value;
        const fmt = ctrl.fmt ? ctrl.fmt(v) : v;
        html += '<label class="lab-slider">' + ctrl.label +
          '<input type="range" data-key="' + ctrl.key + '" min="' + (ctrl.min !== undefined ? ctrl.min : 0) +
          '" max="' + (ctrl.max !== undefined ? ctrl.max : 100) +
          '" step="' + (ctrl.step !== undefined ? ctrl.step : 1) + '" value="' + v + '">' +
          '<span class="lab-slider-val" data-val="' + ctrl.key + '">' + fmt + '</span></label>';
      } else if (ctrl.type === 'toggle') {
        const on = state.flags[ctrl.key] !== undefined ? state.flags[ctrl.key] : !!ctrl.def;
        html += '<label class="lab-switch"><input type="checkbox" data-flag="' + ctrl.key + '"' + (on ? ' checked' : '') + '>' + ctrl.label + '</label>';
      }
    });
    box.innerHTML = html;
    $('lab-play').addEventListener('click', () => {
      state.playing = !state.playing;
      $('lab-play').textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
      render();
    });
    $('lab-reset').addEventListener('click', () => {
      state.t = 0; state.values = {}; state.flags = {};
      state.anim = { enter: 0 };
      renderControls(); render();
    });
    box.querySelectorAll('input[type=range]').forEach(inp => {
      inp.addEventListener('input', () => {
        const ctrl = (d.controls || []).find(x => x.key === inp.dataset.key);
        const v = parseFloat(inp.value);
        state.values[inp.dataset.key] = v;
        const out = box.querySelector('[data-val="' + inp.dataset.key + '"]');
        if (out) out.textContent = ctrl && ctrl.fmt ? ctrl.fmt(v) : v;
        render();
      });
    });
    box.querySelectorAll('input[type=checkbox]').forEach(inp => {
      inp.addEventListener('change', () => {
        state.flags[inp.dataset.flag] = inp.checked;
        render();
      });
    });
  }

  function renderExplain() {
    const d = DEMOS[labDemoId];
    const info = d.explain ? d.explain({ opts: labOpts, values: state.values, flags: state.flags }) : { html: '', formula: '' };
    $('lab-explain').innerHTML = info.html + (info.formula ? '<span class="lab-formula">' + info.formula + '</span>' : '');
    $('lab-subtitle').textContent = d.title;
    $('lab-badge').textContent = d.badge || '互动演示';
  }

  function renderDemoChips() {
    const box = $('lab-demos');
    box.innerHTML = '<div class="lab-demos-title">相关演示（点击切换）</div>' +
      labChips.map(([id, label]) =>
        '<button type="button" class="lab-demo-chip' + (id === labDemoId ? ' active' : '') + '" data-demo="' + id + '">' + label + '</button>'
      ).join('');
    box.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => {
      openLab(b.dataset.demo, {}, false);
    }));
  }

  function openLab(demoId, opts, hideProp) {
    if (!DEMOS[demoId]) demoId = 'graphite-slide';
    labDemoId = demoId;
    labOpts = opts || {};
    state.values = {}; state.flags = {}; state.t = 0; state.playing = true;
    state.anim = { enter: 0 }; state.dt = 0.016;
    /* 从性质手册带 opts 跳转时，把对应控件的初始值同步过来 */
    if (demoId === 'hydrogen-bond' && labOpts.focus === 'bp') state.flags.boil = true;
    if (demoId === 'coordination' && labOpts.focus) {
      const m = { nacl: 0, cscl: 1, zns: 2, caf2: 3, perovskite: 4 };
      if (m[labOpts.focus] !== undefined) state.values.which = m[labOpts.focus];
    }
    if (demoId === 'packing' && labOpts.focus) {
      const m = { sc: 0, bcc: 1, fcc: 2, hcp: 3 };
      if (m[labOpts.focus] !== undefined) state.values.mode = m[labOpts.focus];
    }
    current3DId = null;
    if (hideProp !== false) $('prop-modal').classList.add('hidden');
    $('lab-modal').classList.remove('hidden');
    renderControls();
    renderExplain();
    renderDemoChips();
    resizeCanvas();
    startLoop();
  }
  function closeLab() {
    $('lab-modal').classList.add('hidden');
    stopLoop();
    if (L3.ready && L3.clearScene) L3.clearScene();
    current3DId = null;
  }

  function buildDemoChips(structId) {
    const p = DATA[structId];
    const list = [];
    if (p && p.features) p.features.forEach(f => {
      if (!list.some(x => x[0] === f.demo)) list.push([f.demo, f.title]);
    });
    ['graphite-slide', 'ionic-brittle', 'metal-ductile', 'molecular-sublime', 'mp-compare', 'coordination', 'unit-cell-count', 'hydrogen-bond'].forEach(id => {
      if (!list.some(x => x[0] === id) && DEMOS[id]) list.push([id, DEMOS[id].title]);
    });
    return list.slice(0, 9);
  }

  function openPropertyModal(id) {
    const struct = APP && APP.STRUCTURES ? APP.STRUCTURES.find(s => s.id === id) : null;
    const p = DATA[id];
    if (!struct || !p) return;
    propStructId = id;
    $('prop-name').textContent = struct.name + '（' + struct.formula + '）';
    $('prop-sub').textContent = struct.desc || p.summary;
    $('prop-type-row').innerHTML =
      '<span class="prop-tag">' + p.type + '</span>' +
      '<span class="prop-tag t-mp">熔点 ' + p.mp + '</span>' +
      '<span class="prop-tag t-bp">沸点 ' + p.bp + '</span>' +
      '<span class="prop-tag t-hard">' + p.hardness + '</span>';
    $('prop-summary').textContent = p.summary;
    const fields = [
      ['构成微粒', p.particles], ['微粒间作用力', p.force],
      ['熔点', p.mp], ['沸点', p.bp],
      ['硬度', p.hardness], ['密度', p.density],
      ['导电性', p.electric], ['配位数', p.coord],
      ['熔化时克服的作用力', p.meltBreak], ['溶解性', p.dissolve],
      ['晶胞组成', p.z],
    ];
    $('prop-grid').innerHTML = fields.map(([k, v]) =>
      '<div class="prop-item' + (k.length > 7 ? ' wide' : '') + '"><div class="prop-item-k">' + k + '</div><div class="prop-item-v">' + v + '</div></div>'
    ).join('');
    $('prop-features').innerHTML = (p.features || []).map((f, i) =>
      '<button type="button" class="prop-feature" data-idx="' + i + '">' +
        '<div><div class="prop-feature-title">' + f.title +
          (f.tag ? '<span class="prop-feature-tag">' + f.tag + '</span>' : '') + '</div>' +
          '<div class="prop-feature-text">' + f.text + '</div></div>' +
        '<span class="prop-feature-go">▶ 演示</span>' +
      '</button>'
    ).join('');
    $('prop-features').querySelectorAll('.prop-feature').forEach(b => b.addEventListener('click', () => {
      const f = p.features[parseInt(b.dataset.idx, 10)];
      labChips = buildDemoChips(id);
      openLab(f.demo, f.opts || {}, true);
    }));
    $('prop-modal').classList.remove('hidden');
  }

  function closePropertyModal() { $('prop-modal').classList.add('hidden'); }

  /* ---------- 事件绑定 ---------- */
  $('btn-top-prop').addEventListener('click', () => {
    const cur = APP && APP.getCurrentStruct ? APP.getCurrentStruct() : null;
    openPropertyModal(cur ? cur.id : 'nacl');
  });
  $('prop-close').addEventListener('click', closePropertyModal);
  $('prop-load').addEventListener('click', () => {
    const s = APP && APP.STRUCTURES ? APP.STRUCTURES.find(x => x.id === propStructId) : null;
    if (s && APP) {
      APP.loadStructure(s);
      APP.highlightLibraryCard(s.id);
      APP.toast('已载入：' + s.name);
      closePropertyModal();
    }
  });
  $('lab-close').addEventListener('click', closeLab);
  $('lab-back').addEventListener('click', () => {
    closeLab();
    if (propStructId) openPropertyModal(propStructId);
  });
  $('sec-library').addEventListener('click', e => {
    const b = e.target.closest('.lib-prop-btn');
    if (b) openPropertyModal(b.dataset.prop);
  });
  $('prop-modal').addEventListener('click', e => { if (e.target === $('prop-modal')) closePropertyModal(); });
  $('lab-modal').addEventListener('click', e => { if (e.target === $('lab-modal')) closeLab(); });
  window.addEventListener('resize', () => { if (!$('lab-modal').classList.contains('hidden')) resizeCanvas(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('lab-modal').classList.contains('hidden')) closeLab();
    else if (!$('prop-modal').classList.contains('hidden')) closePropertyModal();
  });

  window.CrystalLab = { openPropertyModal, closePropertyModal, openLab, closeLab, DEMOS };
})();
