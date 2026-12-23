'use strict';

/* ============================================================
   晶胞性质手册 + Canvas 互动演示工具台
   点击性质 → 打开对应动画，可播放/暂停、调参数、做对比
   ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  const DATA = window.CrystalProps ? window.CrystalProps.propertyData : {};
  const APP = window.CrystalApp;
  const canvas = $('lab-canvas');
  const ctx = canvas.getContext('2d');

  const C = {
    ink:'#1e293b', muted:'#64748b', line:'#cbd5e1', bg:'#f8fafc',
    brand:'#0d9488', blue:'#2563eb', cyan:'#06b6d4', red:'#e11d48',
    amber:'#f59e0b', purple:'#7c3aed', green:'#16a34a', white:'#fff',
    soft:'#e2e8f0', softBlue:'#dbeafe', softRed:'#ffe4e6', softGreen:'#dcfce7',
  };
  const IE = { name:'离子晶体 · 离子键', color:C.blue };
  const COV = { name:'共价晶体 · 共价键', color:C.purple };
  const MOL = { name:'分子晶体 · 范德华力', color:C.amber };
  const MET = { name:'金属晶体 · 金属键', color:C.cyan };

  let W = 720, H = 330, dpr = 1;
  let raf = 0, lastTs = 0;
  let propStructId = null;
  let labDemoId = null;
  let labOpts = {};
  let state = { playing:true, t:0, speed:1, values:{}, flags:{} };
  let labChips = [];

  /* ---------- 绘图原语 ---------- */
  function clear(bg) {
    ctx.fillStyle = bg || C.bg;
    ctx.fillRect(0, 0, W, H);
  }
  function txt(s, x, y, size, color, align, weight) {
    ctx.fillStyle = color || C.ink;
    ctx.font = (weight || 600) + ' ' + (size || 12) + 'px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function line(x1, y1, x2, y2, color, width, dash) {
    ctx.save();
    ctx.strokeStyle = color || C.line;
    ctx.lineWidth = width || 1.5;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  function rect(x, y, w, h, fill, stroke, r) {
    ctx.save();
    if (r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
    else { ctx.beginPath(); ctx.rect(x, y, w, h); }
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore();
  }
  function circle(x, y, r, fill, stroke, label, labelColor) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
    if (label) txt(label, x, y + 0.5, Math.max(8, Math.min(13, r * 0.95)), labelColor || C.white, 'center', 800);
    ctx.restore();
  }
  function arrow(x1, y1, x2, y2, color, width, head) {
    line(x1, y1, x2, y2, color, width || 2);
    const a = Math.atan2(y2 - y1, x2 - x1), h = head || 8;
    ctx.save(); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
    ctx.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function pill(x, y, w, h, s, bg, fg) {
    rect(x, y, w, h, bg || C.softBlue, null, 6);
    txt(s, x + w / 2, y + h / 2, 11, fg || C.blue, 'center', 700);
  }
  function bar(x, y, w, h, ratio, color, bg) {
    rect(x, y, w, h, bg || C.soft, null, 4);
    rect(x, y, Math.max(0, Math.min(1, ratio)) * w, h, color, null, 4);
  }
  function hexAt(cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i - Math.PI / 6;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  /* 蜂窝碳网（层状结构通用） */
  function honeycomb(x0, y0, r, cols, rows, shiftX, colorA, colorB, bondColor) {
    const dx = r * Math.sqrt(3), dy = r * 1.5;
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const cx = x0 + shiftX + col * dx + (row % 2 ? dx / 2 : 0);
      const cy = y0 + row * dy;
      ctx.save(); hexAt(cx, cy, r * 0.94);
      ctx.strokeStyle = bondColor || '#94a3b8'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 3 * k - Math.PI / 6;
        const ax = cx + r * 0.94 * Math.cos(a), ay = cy + r * 0.94 * Math.sin(a);
        const isA = ((k + row + col) % 2 === 0);
        circle(ax, ay, r * 0.24, isA ? colorA : (colorB || colorA), null, null);
      }
    }
  }

  const val = (k, def) => state.values[k] !== undefined ? state.values[k] : (def || 0);
  const flg = (k, def) => state.flags[k] !== undefined ? state.flags[k] : !!def;

  /* ============================================================
     演示动画定义
     ============================================================ */
  const DEMOS = {

    /* 1. 石墨层间滑移 */
    'graphite-slide': {
      title:'石墨层间易滑动 · 范德华力微弱',
      badge:'混合型晶体 · 层间作用力',
      controls:[
        { type:'slider', key:'push', label:'层间推力', min:0, max:100, value:30, fmt:v=>v+'%' },
        { type:'toggle', key:'covalent', label:'假设层间是共价键' },
      ],
      explain(s) {
        const v = s.opts.variant;
        if (v === 'bn') return { html:'<b>六方氮化硼（白石墨）</b>与石墨同构：层内 B—N 是强共价键，层间却只有微弱范德华力，因此层与层可相对滑移，摩擦系数低至 0.16，是高温固体润滑剂。', formula:'层内 B—N 共价键（强） ≫ 层间范德华力（弱）' };
        if (v === 'mos2') return { html:'<b>二硫化钼</b>每一层是 S—Mo—S 三明治，层内以共价键结合；相邻三明治之间只是 S…S 范德华力，剪切阻力极小，真空高温下依然润滑。', formula:'S—Mo—S ｜ 范德华力 ｜ S—Mo—S' };
        return { html:'<b>石墨易滑动的原因</b>：同一层内碳原子以 sp² 共价键连成坚固六元网（键长 142 pm），但层间距 335 pm，只靠<b>范德华力</b>维系，强度约为共价键的 1/100。轻轻一推，层与层便相对滑移，因此石墨质软、有滑腻感，可作铅笔芯和润滑剂。', formula:'层内 C—C 共价键 ≈ 347 kJ/mol  ≫  层间范德华力 ≈ 几 kJ/mol' };
      },
      draw(c, W, H, s, t) {
        const v = s.opts.variant || 'graphite';
        const locked = flg('covalent', false);
        const push = val('push', 30) / 100;
        const auto = s.playing ? Math.sin(t * 1.1) * 16 : 0;
        const slide = locked ? 0 : push * 46 + auto;
        const narrow = !!s.narrow;
        const r = narrow ? 11 : 14, y0 = 46;
        const tagX = narrow ? 250 : 488;
        txt(v === 'bn' ? 'B / N 交替六元层' : (v === 'mos2' ? 'S—Mo—S 三明治层' : 'sp² 碳六元平面层'), 16, 20, 11, C.muted);
        const colA = v === 'bn' ? '#38bdf8' : (v === 'mos2' ? '#f59e0b' : '#334155');
        const colB = v === 'bn' ? '#f43f5e' : (v === 'mos2' ? '#64748b' : '#334155');
        const layers = [0, 1, 2];
        layers.forEach(i => {
          const ly = y0 + i * 76;
          const sx = i === 0 ? slide : (i === 1 ? slide * 0.45 : 0);
          if (v === 'mos2') {
            rect(80 + sx, ly - 16, narrow ? 150 : 380, 32, '#fef3c7', '#f59e0b', 6);
            line(80 + sx, ly, 80 + (narrow ? 150 : 380) + sx, ly, '#94a3b8', 2);
            txt('S', 92 + sx, ly - 7, 10, '#b45309'); txt('Mo', 92 + sx, ly + 8, 10, '#475569'); txt('S', 92 + sx, ly + 22, 10, '#b45309');
          } else {
            honeycomb(80, ly, r, 6, 1, sx, colA, colB, '#94a3b8');
          }
          pill(tagX, ly - 12, narrow ? 96 : 76, 24, '第 ' + (i + 1) + ' 层', '#e0f2fe', '#0369a1');
        });
        /* 层间作用力标示 */
        for (let i = 0; i < 2; i++) {
          const ly = y0 + i * 76 + 44;
          for (let k = 0; k < 5; k++) {
            const x = 120 + k * (narrow ? 32 : 82);
            if (locked) {
              line(x, ly - 16, x, ly + 16, C.red, 2.2);
              txt('✕', x + 10, ly, 12, C.red);
            } else {
              line(x, ly - 14, x, ly + 14, C.brand, 1.6, [3, 4]);
            }
          }
          txt(locked ? (narrow ? '共价键锁死' : '共价键锁死：无法滑移') : '范德华力（弱）', tagX, ly + 2, 11, locked ? C.red : C.brand);
        }
        if (!locked && slide > 12) {
          const ax = narrow ? 80 : 240;
          arrow(ax, y0 - 16, ax + slide, y0 - 16, C.brand, 2.5);
          txt('滑动 ' + Math.round(slide) + ' px', narrow ? tagX : ax + slide + 8, y0 - 16, 11, C.brand);
        }
        bar(20, H - 34, W - 40, 10, locked ? 0.02 : 0.92, locked ? C.red : C.brand);
        txt(locked ? (narrow ? '层间改为共价键 → 无法滑动' : '对比：若层间改为共价键，则整块晶体变成刚性整体，不再能滑动') : (narrow ? '层内强共价键 · 层间弱范德华力' : '层内强共价键（几乎不被破坏）  ·  层间弱范德华力（易滑动）'), 20, H - 48, 11, C.muted);
      },
    },

    /* 2. 石墨导电各向异性 */
    'graphite-conduct': {
      title:'石墨导电 · 大 π 键与各向异性',
      badge:'混合型晶体 · 离域电子',
      controls:[
        { type:'toggle', key:'voltage', label:'施加外加电压', def:true },
        { type:'slider', key:'field', label:'电压强度', min:0, max:100, value:70, fmt:v=>v+'%' },
      ],
      explain(s) {
        if (s.opts.variant === 'bn') return { html:'<b>h-BN 与石墨的关键差别</b>：B(3 个价电子) 与 N(5 个价电子) 交替排列，价电子恰好填满所有 σ 与 π 成键轨道，没有可自由移动的离域电子，因此 h-BN 是<b>绝缘体</b>（禁带约 5.9 eV），但晶格传热仍很好。', formula:'石墨：离域 π 电子 → 导电   ｜   h-BN：电子定域 → 绝缘' };
        return { html:'<b>石墨为什么能导电，却只沿层面导电？</b>每个 C 用 3 个 sp² 轨道形成 σ 键，剩余的 2p 电子在整层形成<b>离域大 π 键</b>，可在平面内自由移动；层间距达 335 pm，电子难以跨层跃迁，所以沿层面导电性强、垂直层面几乎绝缘。', formula:'沿层方向：σ + 离域 π 电子 ⇒ 良导体  ｜  层间方向：无跃迁通道 ⇒ 绝缘' };
      },
      draw(c, W, H, s, t) {
        const on = flg('voltage', true), strength = val('field', 70) / 100;
        const bn = s.opts.variant === 'bn';
        const narrow = !!s.narrow;
        const r = narrow ? 10 : 13, y0 = 56;
        const tagX = narrow ? 244 : 520;
        txt('＋ 正极', 14, 24, 12, C.red); txt('－ 负极', W - 74, 24, 12, C.blue);
        arrow(70, 24, W - 90, 24, C.red, 2);
        for (let i = 0; i < 3; i++) {
          const ly = y0 + i * 76;
          honeycomb(90, ly, r, 6, 1, 0, bn ? '#38bdf8' : '#334155', bn ? '#f43f5e' : '#334155', '#94a3b8');
          if (on && !bn) {
            for (let e = 0; e < 5; e++) {
              const ex = 96 + ((e * 78 + t * 90 * strength) % (narrow ? 145 : 410));
              circle(ex, ly + (e % 2 ? -9 : 9), 5, C.cyan, C.blue, 'e⁻', C.white);
              arrow(ex - 18, ly + (e % 2 ? -9 : 9), ex - 8, ly + (e % 2 ? -9 : 9), C.cyan, 1.5, 5);
            }
          }
          pill(tagX, ly - 12, 96, 24, bn ? '电子定域' : '沿层导电 ✓', bn ? C.soft : C.softGreen, bn ? C.muted : C.green);
        }
        for (let k = 0; k < 4; k++) {
          const x = narrow ? 105 + k * 42 : 160 + k * 95;
          line(x, y0 + 22, x, y0 + 54, C.red, 2, [4, 4]);
          txt('✕', x + 9, y0 + 38, 13, C.red);
          line(x, y0 + 98, x, y0 + 130, C.red, 2, [4, 4]);
          txt('✕', x + 9, y0 + 114, 13, C.red);
        }
        txt(bn ? (narrow ? '无自由载流子 → 绝缘' : '禁带 5.9 eV：无自由载流子，是优良绝缘体') : (narrow ? '层间电子无法跨越 ✕' : '层间：电子无法跨越 ✕（各向异性）'), tagX, y0 + 38, 11, C.red);
        txt(bn ? '导热好但绝缘' : (narrow ? '电压↑漂移↑' : '电压越大，定向漂移越快'), tagX, y0 + 114, 11, C.muted);
      },
    },

    /* 3. 三维共价网络与硬度 */
    'diamond-network': {
      title:'三维共价网 · 高硬度与高熔点',
      badge:'共价晶体 · sp³ 网状结构',
      controls:[
        { type:'slider', key:'press', label:'外加压力', min:0, max:100, value:25, fmt:v=>v+'%' },
        { type:'toggle', key:'electrons', label:'显示价电子分布' },
      ],
      explain(s) {
        if (s.opts.focus === 'insulator') return { html:'<b>金刚石为什么不导电？</b>碳的 4 个价电子全部定域在 4 个 sp³ σ 共价键中，晶体中既没有自由电子，也没有自由离子，因此不导电。', formula:'4 个价电子 → 4 个定域 σ 键 ⇒ 无自由载流子' };
        return { html:'<b>三维共价网 → 天然最硬</b>：每个原子以 sp³ 与 4 个邻居形成强共价键，向三维连成一个「巨分子」，任意方向都没有可滑移的弱结合面。受压时结构几乎不变形；熔化必须断裂大量共价键，故熔点很高。', formula:'C—C 键长 154 pm · 键角 109°28′ · 配位数 4 · 莫氏硬度 10' };
      },
      draw(c, W, H, s, t) {
        const press = val('press', 25) / 100;
        const nodes = [];
        for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
          nodes.push({ x: 110 + col * 76 + (row % 2 ? 38 : 0), y: 92 + row * 54 });
        }
        nodes.forEach((n, i) => {
          nodes.forEach((m, j) => {
            if (j <= i) return;
            const d = Math.hypot(n.x - m.x, n.y - m.y);
            if (d < 88) line(n.x, n.y, m.x, m.y, '#94a3b8', 2);
          });
        });
        nodes.forEach((n, i) => circle(n.x, n.y, 11, i % 3 === 0 ? '#475569' : '#334155', null, 'C', C.white));
        if (flg('electrons', false)) {
          nodes.forEach(n => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; circle(n.x + Math.cos(a) * 18, n.y + Math.sin(a) * 18, 3.5, C.purple); } });
        }
        const py = 22 + press * 38;
        rect(230, py - 16, 260, 18, '#334155', null, 4);
        arrow(360, py + 4, 360, py + 24 - press * 4, C.red, 3);
        txt('外加压力 ' + Math.round(press * 100) + '%', 360, py - 25, 11, C.red, 'center');
        pill(500, 100, 148, 32, '结构不变形 ✓', C.softGreen, C.green);
        txt('所有方向都是强共价键', 500, 148, 11, C.muted);
        txt('无滑移面 · 无自由电子', 500, 168, 11, C.muted);
        bar(500, 200, 148, 10, 0.98, C.purple);
        txt('硬度 莫氏 10', 500, 220, 11, C.purple);
        bar(500, 242, 148, 10, 0.92, C.brand);
        txt('熔点 > 3550 ℃', 500, 262, 11, C.brand);
      },
    },

    /* 4. 离子晶体脆性 */
    'ionic-brittle': {
      title:'离子晶体硬而脆 · 错层同号相斥',
      badge:'离子晶体 · 解理断裂',
      controls:[
        { type:'slider', key:'shear', label:'剪切位移', min:0, max:100, value:0, fmt:v=>v+'%' },
        { type:'toggle', key:'play', label:'自动加载外力', def:true },
      ],
      explain() {
        return { html:'<b>离子晶体为什么「硬而脆」？</b>离子键强，所以硬度较大、难压缩；但离子键无方向性且要求正负交替。受冲击使晶层错动后，<b>同号离子相邻</b>产生强烈静电排斥，晶体便沿解理面碎裂，不能像金属那样塑性变形。', formula:'错层前：+ − + −（吸引）  →  错层后：+ + − −（排斥 → 断裂）' };
      },
      draw(c, W, H, s, t) {
        const auto = flg('play', true) ? (Math.sin(t * 1.3) * 0.5 + 0.5) * 100 : val('shear', 0);
        const shift = auto / 100 * 52;
        const broken = shift > 28;
        const sp = 52, x0 = 100, y0 = 66;
        for (let row = 0; row < 4; row++) {
          const upper = row < 2;
          const ox = upper ? shift : 0;
          const oy = broken && upper ? -6 : 0;
          for (let col = 0; col < 7; col++) {
            const isPos = (row + col) % 2 === 0;
            const x = x0 + col * sp + ox, y = y0 + row * sp + oy;
            circle(x, y, 18, isPos ? '#fca5a5' : '#93c5fd', isPos ? C.red : C.blue, isPos ? '+' : '−', C.white);
          }
        }
        /* 剪切面 */
        line(x0 - 30, y0 + 2 * sp - 26, x0 + 7 * sp + 80, y0 + 2 * sp - 26, broken ? C.red : C.amber, 2.4, [6, 4]);
        arrow(x0 + 7 * sp + 60, y0 + 30, x0 + 7 * sp + 60 + shift, y0 + 30, C.red, 2.5);
        txt('外力 →', x0 + 7 * sp + 30, y0 + 16, 11, C.red);
        pill(510, 78, 176, 30, broken ? '✕ 同号相邻 → 碎裂' : '✓ 异号相邻 → 稳定', broken ? C.softRed : C.softGreen, broken ? C.red : C.green);
        if (broken) {
          for (let k = 0; k < 5; k++) {
            const x = x0 + k * sp + 26;
            txt('✕', x, y0 + 2 * sp - 4, 16, C.red, 'center', 900);
          }
          txt('沿解理面断裂', 510, 126, 12, C.red);
        } else {
          txt('离子层相对滑移 ' + Math.round(shift) + ' px', 510, 126, 11, C.muted);
        }
        txt('离子键强 → 硬；错层排斥 → 脆', 510, 180, 11, C.muted);
        bar(510, 210, 176, 10, broken ? 0.95 : 0.05, C.red);
        txt('排斥力', 510, 230, 11, C.red);
      },
    },

    /* 5. 离子晶体熔融/溶液导电 */
    'ionic-conduct': {
      title:'离子晶体 · 固态绝缘、熔融导电',
      badge:'离子晶体 · 自由离子',
      controls:[
        { type:'slider', key:'temp', label:'温度（NaCl 熔点 801 ℃）', min:20, max:1000, value:200, fmt:v=>v+' ℃' },
        { type:'toggle', key:'water', label:'改为溶于水' },
      ],
      explain(s) {
        if (flg('water', false)) return { html:'<b>溶于水也导电</b>：极性水分子包围并拉出晶体表面的 Na⁺、Cl⁻，形成可自由移动的水合离子，接通电源后定向迁移形成电流。', formula:'NaCl(s) → Na⁺(aq) + Cl⁻(aq)  ⇒  能导电' };
        return { html:'<b>固态不导电，熔融才导电</b>：固态时 Na⁺、Cl⁻ 被离子键固定在晶格结点，只能小幅振动；加热超过熔点 801 ℃ 后离子键被克服，产生自由移动的离子，通电即可导电。', formula:'固态：无自由移动离子（绝缘）  ｜  熔融：Na⁺、Cl⁻ 自由迁移（导电）' };
      },
      draw(c, W, H, s, t) {
        const temp = val('temp', 200), water = flg('water', false);
        const molten = water || temp >= 801;
        const vib = 1 + temp / 400;
        const amp = molten ? 46 : Math.min(9, temp / 90);
        rect(28, 46, 430, 238, molten ? '#e0f2fe' : '#f1f5f9', '#94a3b8', 10);
        if (molten) {
          ctx.save(); ctx.beginPath(); ctx.roundRect(28, 46, 430, 238, 10); ctx.clip();
          ctx.fillStyle = '#bae6fd'; ctx.fillRect(28, 240, 430, 44);
          for (let x = 28; x < 458; x += 28) {
            ctx.beginPath(); ctx.arc(x + 14, 240, 7, Math.PI, 0); ctx.strokeStyle = C.blue; ctx.lineWidth = 1.5; ctx.stroke();
          }
          ctx.restore();
        }
        for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
          const bx = 68 + col * 66, by = 84 + row * 56;
          const phase = row * 7 + col * 3;
          const dx = molten ? Math.sin(t * 1.5 + phase) * amp + (row % 2 ? 1 : -1) * t * 8 % 30 : Math.sin(t * 9 * vib + phase) * 2.2;
          const dy = molten ? Math.cos(t * 1.2 + phase * 1.7) * (amp * 0.55) : Math.cos(t * 9 * vib + phase) * 1.8;
          const x = bx + (molten ? ((dx + 30 + 560) % 400) - 20 : dx);
          const y = by + dy;
          const isPos = (row + col) % 2 === 0;
          circle(x, y, 15, isPos ? '#fca5a5' : '#93c5fd', isPos ? C.red : C.blue, isPos ? '+' : '−', C.white);
        }
        /* 电极与电流计 */
        rect(34, 60, 10, 210, '#475569', null, 2); rect(442, 60, 10, 210, '#475569', null, 2);
        txt('＋', 39, 42, 13, C.red, 'center'); txt('－', 447, 42, 13, C.blue, 'center');
        line(39, 60, 39, 24, '#475569', 2); line(447, 60, 447, 24, '#475569', 2);
        line(39, 24, 220, 24, '#475569', 2); line(260, 24, 447, 24, '#475569', 2);
        circle(240, 24, 20, molten ? '#dcfce7' : '#f1f5f9', molten ? C.green : C.muted);
        arrow(230, 30, 250, 18 - (molten ? 4 : 0), molten ? C.green : C.muted, 2);
        txt(molten ? '灯泡亮 ✓' : '灯泡灭 ✕', 240, 52, 11, molten ? C.green : C.muted, 'center');
        pill(494, 72, 198, 30, molten ? (water ? '水合离子自由移动' : '熔融：离子自由移动') : '固态：离子被固定', molten ? C.softGreen : C.soft, molten ? C.green : C.muted);
        txt('当前温度：' + temp + ' ℃', 494, 124, 12, C.ink);
        bar(494, 144, 198, 10, temp / 1000, C.red);
        line(494 + 801 / 1000 * 198, 136, 494 + 801 / 1000 * 198, 164, C.red, 2);
        txt('801 ℃ 熔点', 494 + 801 / 1000 * 198, 176, 10, C.red, 'center');
        txt('熔化破坏的是离子键，', 494, 208, 11, C.muted);
        txt('不是离子内部的共价键', 494, 226, 11, C.muted);
      },
    },

    /* 6. 晶格能与熔点 */
    'lattice-energy': {
      title:'离子键强弱 · 晶格能与熔点',
      badge:'离子晶体 · 比较规律',
      controls:[
        { type:'slider', key:'z', label:'离子电荷 |Z⁺| = |Z⁻|', min:1, max:2, step:1, value:1, fmt:v=>'±' + v },
        { type:'slider', key:'r', label:'核间距 r⁺ + r⁻', min:200, max:340, step:10, value:280, fmt:v=>v+' pm' },
      ],
      explain() {
        return { html:'<b>离子晶体熔沸点由离子键强弱（晶格能）决定</b>：离子所带电荷越多、半径越小，静电作用越强，晶格能 U 越大，熔点越高。因此 MgO（±2、210 pm，2852 ℃）远高于 NaCl（±1、279 pm，801 ℃），也高于 CsCl（±1、294 pm，645 ℃）。', formula:'晶格能 U ∝ (Z⁺ × Z⁻) / (r⁺ + r⁻)' };
      },
      draw(c, W, H, s, t) {
        const z = val('z', 1), r = val('r', 280);
        const u = Math.round(z * z * 280 / r * 100);
        const items = [
          { name:'NaCl', z:1, r:279, mp:801, u:785, color:C.blue },
          { name:'CsCl', z:1, r:294, mp:645, u:657, color:C.cyan },
          { name:'MgO',  z:2, r:210, mp:2852, u:3791, color:C.red },
        ];
        txt('U ∝ Z⁺Z⁻ / (r⁺+r⁻)', 24, 24, 14, C.brand, 'left', 800);
        items.forEach((it, i) => {
          const y = 60 + i * 66;
          txt(it.name, 24, y + 12, 13, C.ink, 'left', 800);
          bar(100, y, 300, 22, it.mp / 3000, it.color);
          txt(it.mp + ' ℃', 412, y + 11, 12, it.color, 'left', 800);
          txt('Z=±' + it.z + ' · r=' + it.r + ' pm · U≈' + it.u + ' kJ/mol', 100, y + 36, 10, C.muted);
        });
        rect(24, 260, W - 48, 54, '#f0fdfa', '#99f6e4', 8);
        txt('调节参数：', 38, 278, 11, C.muted);
        txt('Z=±' + z + '，r=' + r + ' pm  →  相对晶格能 ' + u + '，熔点约 ' + Math.round(z * z * 280 / r * 801) + ' ℃', 38, 298, 12, C.brand, 'left', 800);
      },
    },

    /* 7. 配位数 */
    'coordination': {
      title:'晶胞配位数 · 最近邻分析',
      badge:'结构解析 · 配位数',
      controls:[
        { type:'slider', key:'which', label:'切换典型结构', min:0, max:4, step:1, value:0, fmt:v=>['NaCl 6:6','CsCl 8:8','ZnS 4:4','CaF₂ 8:4','钙钛矿 12:6:6'][v] },
      ],
      explain(s) {
        const i = val('which', 0);
        const arr = [
          '<b>NaCl（6:6）</b>：r⁺/r⁻ ≈ 0.525，Na⁺ 被 6 个 Cl⁻ 八面体包围，Cl⁻ 同样被 6 个 Na⁺ 包围。',
          '<b>CsCl（8:8）</b>：r⁺/r⁻ ≈ 0.934，Cs⁺ 较大，可同时接触 8 个顶点 Cl⁻，形成立方体配位。注意它不是体心立方金属！',
          '<b>ZnS 闪锌矿（4:4）</b>：Zn²⁺ 占一半四面体空隙，每个 Zn 被 4 个 S 四面体包围，与金刚石拓扑相同。',
          '<b>CaF₂ 萤石（8:4）</b>：Ca²⁺ 面心立方，F⁻ 占全部四面体空隙；Ca²⁺ 配位 8，F⁻ 配位 4，比值 2:1 对应 CaF₂。',
          '<b>钙钛矿 ABX₃（12:6:6）</b>：A 位离子 12 配位，B 位离子被 6 个 X 八面体配位，X 同时邻接 2 个 B 与 4 个 A。',
        ];
        return { html:arr[i] + '<br>配位数主要由<b>正负离子半径比 r⁺/r⁻</b>决定：半径比越大，能容纳的邻居越多。', formula:'r⁺/r⁻：0.225~0.414 → 4  ｜  0.414~0.732 → 6  ｜  0.732~1.0 → 8' };
      },
      draw(c, W, H, s, t) {
        let which = val('which', 0);
        if (s.opts.focus) {
          const map = { nacl:0, cscl:1, zns:2, caf2:3, perovskite:4 };
          if (map[s.opts.focus] !== undefined) which = map[s.opts.focus];
        }
        const cx = 240, cy = H / 2;
        const pos = [], neg = [];
        if (which === 0) {
          const d = 56;
          pos.push([cx, cy]);
          neg.push([cx-d,cy],[cx+d,cy],[cx,cy-d],[cx,cy+d],[cx-d*0.72,cy-d*0.72],[cx+d*0.72,cy-d*0.72],[cx-d*0.72,cy+d*0.72],[cx+d*0.72,cy+d*0.72]);
          /* 简化为平面展示 6 个最近邻 */
          neg.splice(4);
          neg.push([cx-d*0.86,cy-d*0.5],[cx+d*0.86,cy+d*0.5]);
        } else if (which === 1) {
          const d = 62;
          pos.push([cx, cy]);
          [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1.35],[0,1.35],[-1.35,0],[1.35,0]].forEach(([a,b]) => neg.push([cx+a*d,cy+b*d]));
        } else if (which === 2) {
          const d = 72;
          pos.push([cx, cy]);
          [[0,-1],[0.9,0.45],[-0.9,0.45]].forEach(([a,b]) => neg.push([cx+a*d,cy+b*d]));
        } else if (which === 3) {
          const d = 62;
          pos.push([cx, cy]);
          [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1.4],[0,1.4],[-1.4,0],[1.4,0]].forEach(([a,b]) => neg.push([cx+a*d,cy+b*d]));
        } else {
          pos.push([cx, cy]);
          const d = 58;
          for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; neg.push([cx + Math.cos(a)*d, cy + Math.sin(a)*d]); }
          for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; pos.push([cx + Math.cos(a)*d*1.7, cy + Math.sin(a)*d*1.7]); }
        }
        neg.forEach(([x,y]) => line(cx, cy, x, y, 'rgba(37,99,235,0.35)', 1.5, [4,3]));
        neg.forEach(([x,y]) => circle(x,y,15,'#93c5fd',C.blue,'−',C.white));
        pos.forEach(([x,y],i) => circle(x,y,i===0?20:14,'#fca5a5',C.red,i===0?'中心':'+',C.white));
        const labels = [
          ['NaCl','6 : 6','Na⁺ 八面体配位'],
          ['CsCl','8 : 8','Cs⁺ 立方体配位'],
          ['ZnS','4 : 4','Zn²⁺ 四面体配位'],
          ['CaF₂','8 : 4','Ca²⁺ : F⁻'],
          ['钙钛矿','12 : 6 : 6','A : B : X'],
        ];
        rect(470, 56, 210, 120, '#fff', '#cbd5e1', 10);
        txt(labels[which][0], 488, 82, 16, C.ink, 'left', 800);
        txt('配位数 ' + labels[which][1], 488, 116, 15, C.brand, 'left', 800);
        txt(labels[which][2], 488, 148, 11, C.muted);
        pill(470, 196, 210, 28, '半径比决定配位数', C.softBlue, C.blue);
      },
    },

    /* 8. 晶胞均摊法 */
    'unit-cell-count': {
      title:'晶胞均摊法 · 原子归属计算',
      badge:'必考计算 · 分摊规则',
      controls:[
        { type:'slider', key:'site', label:'选择原子位置', min:0, max:3, step:1, value:0, fmt:v=>['顶点 1/8','棱心 1/4','面心 1/2','体心 1'][v] },
      ],
      explain() {
        return { html:'<b>均摊法口诀：顶点八分之一，棱上四分之一，面上二分之一，体心整个算。</b><br>例：NaCl 中 Cl⁻ = 8×1/8 + 6×1/2 = 4，Na⁺ = 12×1/4 + 1 = 4 → NaCl；CaTiO₃ 中 Ca = 8×1/8 = 1，Ti = 1，O = 6×1/2 = 3 → CaTiO₃。', formula:'顶点 ×1/8 ｜ 棱心 ×1/4 ｜ 面心 ×1/2 ｜ 体心 ×1' };
      },
      draw(c, W, H, s, t) {
        const site = val('site', 0);
        const x = 130, y = 60, sz = 190, d = 56;
        const v = [[x,y],[x+sz,y],[x+sz,y+sz],[x,y+sz]];
        const b = v.map(p => [p[0]+d,p[1]+d]);
        const all = v.concat(b);
        const edges = [[0,1],[1,2],[2,3],[3,0]];
        edges.forEach(([i,j]) => {
          line(v[i][0],v[i][1],v[j][0],v[j][1],'#64748b',2);
          line(b[i][0],b[i][1],b[j][0],b[j][1],'#64748b',2);
          line(v[i][0],v[i][1],b[i][0],b[i][1],'#64748b',2);
        });
        edges.forEach(([i,j]) => line(b[i][0],b[i][1],b[j][0],b[j][1],'#94a3b8',1.5,[4,4]));
        /* 高亮选中位置 */
        let hx, hy, frac, share, who;
        if (site === 0) { hx = b[0][0]; hy = b[0][1]; frac = '1/8'; share = 0.125; who = '被 8 个晶胞共用'; }
        else if (site === 1) { hx = (b[0][0]+b[1][0])/2; hy = (b[0][1]+b[1][1])/2; frac = '1/4'; share = 0.25; who = '被 4 个晶胞共用'; }
        else if (site === 2) { hx = (b[0][0]+b[2][0])/2; hy = (b[0][1]+b[2][1])/2; frac = '1/2'; share = 0.5; who = '被 2 个晶胞共用'; }
        else { hx = (b[0][0]+b[2][0])/2 + 0; hy = (b[0][1]+b[2][1])/2 + d * 0.42; frac = '1'; share = 1; who = '完全属于本晶胞'; }
        circle(hx, hy, 15, C.brand, '#0f766e', null);
        circle(hx, hy, 21, null, C.brand, null);
        all.forEach(p => circle(p[0],p[1],5,'#94a3b8',null,null));
        rect(430, 60, 250, 190, '#fff', '#cbd5e1', 10);
        txt('该位置贡献', 450, 88, 12, C.muted);
        txt('× ' + frac, 450, 124, 30, C.brand, 'left', 900);
        txt(who, 450, 160, 12, C.ink);
        bar(450, 186, 200, 12, share, C.brand);
        txt('占本晶胞 ' + Math.round(share * 100) + '%', 450, 216, 11, C.muted);
        pill(430, 266, 250, 32, '拖动滑块切换 4 种位置', C.softBlue, C.blue);
      },
    },

    /* 9. 金属延展性 */
    'metal-ductile': {
      title:'金属延展性 · 电子气粘合模型',
      badge:'金属晶体 · 无方向性',
      controls:[
        { type:'slider', key:'strain', label:'拉伸 / 锻打形变', min:0, max:100, value:30, fmt:v=>v+'%' },
        { type:'toggle', key:'compare', label:'对比：换成离子晶体' },
      ],
      explain(s) {
        if (flg('compare', false)) return { html:'<b>对比实验</b>：若把金属换成离子晶体，阳离子层滑移后同号离子相邻、强烈排斥，晶体立刻碎裂；而金属中的自由电子气不专属于某个离子，滑移后能立刻重新包裹新位置，故金属键<b>没有方向性</b>，可以塑性变形。', formula:'金属：滑移后电子气重新粘合 ⇒ 延展  ｜  离子：同号排斥 ⇒ 脆裂' };
        return { html:'<b>金属为什么能拉成丝、压成片？</b>金属阳离子层在外力下发生相对滑移，但弥漫整个晶体的<b>自由电子气</b>会随之重新分布，继续把阳离子粘合在一起。金属键无方向性、无饱和性，因此不会像离子晶体那样碎裂。', formula:'金属阳离子 + 自由电子气（离域、无方向性）' };
      },
      draw(c, W, H, s, t) {
        const strain = val('strain', 30) / 100, ionic = flg('compare', false);
        const shift = strain * 76;
        const gap = ionic && strain > 0.45;
        /* 电子气背景 */
        const eg = ctx.createLinearGradient(0, 50, 0, H - 40);
        eg.addColorStop(0, ionic ? 'rgba(148,163,184,0.18)' : 'rgba(6,182,212,0.28)');
        eg.addColorStop(1, ionic ? 'rgba(148,163,184,0.08)' : 'rgba(37,99,235,0.18)');
        rect(40, 50, 420, 230, eg, null, 12);
        for (let row = 0; row < 3; row++) {
          const upper = row < 2;
          const ox = upper ? shift : 0;
          const oy = gap && upper ? -10 : 0;
          for (let col = 0; col < 5; col++) {
            const x = 84 + col * 76 + ox, y = 90 + row * 66 + oy;
            circle(x, y, 20, ionic ? (row % 2 ? '#93c5fd' : '#fca5a5') : '#94a3b8', ionic ? (row % 2 ? C.blue : C.red) : '#475569', ionic ? (row % 2 ? '−' : '+') : 'M', C.white);
          }
        }
        if (!ionic) {
          for (let e = 0; e < 22; e++) {
            const ex = 56 + ((e * 43 + t * 22) % 390);
            const ey = 66 + ((e * 61) % 200);
            circle(ex, ey, 4, C.cyan, null, null);
          }
        }
        if (gap) {
          line(52, 186, 440, 186, C.red, 2.5, [6,4]);
          for (let k = 0; k < 4; k++) txt('✕', 120 + k * 78, 186, 16, C.red, 'center', 900);
        }
        arrow(300, 32, 300 + shift, 32, C.brand, 2.5);
        pill(490, 76, 200, 32, gap ? '✕ 同号排斥 → 断裂' : '✓ 电子气重新粘合 → 不断裂', gap ? C.softRed : C.softGreen, gap ? C.red : C.green);
        txt('形变 ' + Math.round(strain * 100) + '%', 490, 132, 12, C.ink);
        txt(ionic ? '离子晶体：无自由电子' : '自由电子气不专属某个离子', 490, 160, 11, C.muted);
        txt(ionic ? '滑移后同号相邻' : '金属键无方向性、无饱和性', 490, 180, 11, C.muted);
      },
    },

    /* 10. 金属导电与温度 */
    'metal-conduct': {
      title:'金属导电 · 自由电子与温度',
      badge:'金属晶体 · 电子气理论',
      controls:[
        { type:'slider', key:'temp', label:'温度', min:0, max:1000, value:100, fmt:v=>v+' ℃' },
        { type:'toggle', key:'field', label:'施加外电场', def:true },
      ],
      explain() {
        return { html:'<b>金属导电的微观图像</b>：金属晶体中充满自由运动的「电子气」，无外加电场时运动杂乱无章；加电场后电子定向迁移形成电流。<b>温度升高</b>时金属阳离子振动加剧，电子碰撞更频繁，<b>电阻增大</b>（与半导体相反）。', formula:'导电性：Ag > Cu > Al  ｜  金属：T↑ → 晶格振动↑ → 电阻↑' };
      },
      draw(c, W, H, s, t) {
        const temp = val('temp', 100), field = flg('field', true);
        const vib = 1 + temp / 260;
        const rows = 4, cols = 7;
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
          const x = 80 + k * 76 + Math.sin(t * 6 * vib + r * 3 + k) * Math.min(10, temp / 95);
          const y = 76 + r * 58 + Math.cos(t * 6 * vib + r * 2 + k * 1.4) * Math.min(10, temp / 95);
          circle(x, y, 18, '#cbd5e1', '#64748b', '+', '#475569');
        }
        for (let e = 0; e < 16; e++) {
          const baseX = 60 + ((e * 51 + (field ? t * 130 : Math.sin(t * 2 + e) * 8)) % 520);
          const baseY = 62 + (e % 4) * 58 + Math.sin(t * 5 + e) * (4 + temp / 120);
          circle(baseX, baseY, 4.5, C.cyan, null, null);
          if (field) arrow(baseX - 18, baseY, baseX - 8, baseY, C.cyan, 1.3, 4);
        }
        txt(field ? '＋ 电场方向 →' : '无外电场：电子杂乱运动', 60, 30, 12, C.red);
        if (field) arrow(200, 30, W - 60, 30, C.red, 2);
        rect(490, 60, 200, 130, '#fff', '#cbd5e1', 10);
        txt('温度 ' + temp + ' ℃', 506, 84, 12, C.ink);
        bar(506, 102, 168, 10, temp / 1000, C.red);
        txt('电阻率（相对）', 506, 132, 11, C.muted);
        bar(506, 150, 168, 12, 0.08 + temp / 1000 * 0.9, C.amber);
        txt('阳离子振动幅度：' + (temp < 200 ? '小' : (temp < 600 ? '中' : '大')), 506, 178, 11, C.muted);
        pill(490, 208, 200, 30, field ? '自由电子定向移动 → 导电' : '无定向电流', field ? C.softGreen : C.soft, field ? C.green : C.muted);
      },
    },

    /* 11. 金属熔点差异 */
    'metal-mp': {
      title:'金属熔点差异 · 金属键强弱',
      badge:'金属晶体 · 规律与特例',
      controls:[
        { type:'slider', key:'temp', label:'环境温度', min:-50, max:3500, step:50, value:25, fmt:v=>v+' ℃' },
      ],
      explain() {
        return { html:'<b>金属键越强，熔点越高</b>：金属阳离子半径越小、价电子数越多，金属键越强。<br>同周期 Na &lt; Mg &lt; Al；同主族 Li &gt; Na &gt; K；钨 W 有 6 个价电子且半径较小，熔点 3422 ℃ 为金属之最；汞 Hg 仅 -38.9 ℃，常温液态。<br><b>合金熔点通常低于各组分金属</b>（如钢低于纯铁）。', formula:'金属键强度 ∝ 价电子数 / 阳离子半径' };
      },
      draw(c, W, H, s, t) {
        const temp = val('temp', 25);
        const items = [
          ['Hg', -38.9, '#94a3b8'], ['Na', 98, '#a78bfa'], ['K', 63.5, '#c084fc'],
          ['Li', 180, '#f472b6'], ['Al', 660, '#60a5fa'], ['Mg', 650, '#38bdf8'],
          ['Cu', 1085, '#f59e0b'], ['Fe', 1538, '#fb923c'], ['W', 3422, '#e11d48'],
        ];
        const x0 = 80, w = 520, y0 = 44;
        line(x0, y0, x0 + w, y0, '#64748b', 1.5);
        for (let i = 0; i <= 7; i++) {
          const x = x0 + i * w / 7;
          line(x, y0 - 4, x, y0 + 4, '#64748b', 1);
          txt(Math.round(-100 + i * 500) + '℃', x, y0 - 14, 9, C.muted, 'center');
        }
        items.forEach(([name, mp, color], i) => {
          const y = 82 + i * 24;
          const x = x0 + (mp + 100) / 3500 * w;
          const liquid = temp >= mp;
          txt(name, 40, y, 12, C.ink, 'left', 800);
          bar(x0, y - 5, x - x0, 10, 1, liquid ? '#bfdbfe' : color);
          circle(x, y, 7, liquid ? C.blue : color, C.white);
          txt(mp + '℃', x + 12, y, 10, liquid ? C.blue : C.muted);
        });
        const tx = x0 + (temp + 100) / 3500 * w;
        line(tx, 30, tx, H - 20, C.red, 2, [5,4]);
        pill(tx - 42, H - 26, 84, 20, temp + ' ℃', C.softRed, C.red);
        txt('红色游标右侧 = 该温度下已熔化的金属', x0, H - 46, 10, C.muted);
      },
    },

    /* 12. 分子晶体升华 */
    'molecular-sublime': {
      title:'分子晶体 · 升华只克服分子间作用力',
      badge:'分子晶体 · 范德华力',
      controls:[
        { type:'slider', key:'heat', label:'加热温度', min:0, max:100, value:20, fmt:v=>v+'%' },
      ],
      explain(s) {
        const f = s.opts.focus;
        if (f === 'ice') return { html:'<b>冰熔化只破坏部分氢键</b>：H₂O 分子本身完好，O—H 共价键并不断裂，只是分子间氢键部分被打开、排列变松散（但密度反而增大）。', formula:'冰(s) → H₂O(l)：破坏分子间氢键，不破坏 O—H 键' };
        return { html:'<b>分子晶体受热易熔化或升华</b>：干冰 -78.5 ℃ 直接升华、碘加热变紫色蒸气，都只是把分子彼此拉开，<b>克服的是分子间作用力（范德华力 / 氢键）</b>，分子内的共价键毫发无损。这就是分子晶体熔沸点低、硬度小的根本原因。', formula:'干冰：CO₂(s) → CO₂(g)  ｜  碘：I₂(s) → I₂(g)（I—I 键不断裂）' };
      },
      draw(c, W, H, s, t) {
        const heat = val('heat', 20) / 100;
        const mol = s.opts.focus === 'ice' ? 'H₂O' : (s.opts.focus === 'solubility' ? 'I₂' : 'CO₂');
        ctx.save(); ctx.beginPath(); ctx.rect(20, 44, W - 40, H - 92); ctx.clip();
        for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
          const phase = row * 5 + col * 3;
          const fly = Math.max(0, heat - 0.3 - (phase % 5) * 0.08) * 190;
          const x = 70 + col * 100 + Math.sin(t * 1.6 + phase) * fly * 0.35;
          const y = 78 + row * 56 - fly + Math.cos(t * 1.2 + phase) * fly * 0.12;
          if (mol === 'CO₂') {
            circle(x - 14, y, 10, '#ef4444', null, 'O', C.white);
            circle(x, y, 9, '#334155', null, 'C', C.white);
            circle(x + 14, y, 10, '#ef4444', null, 'O', C.white);
            line(x - 10, y, x - 6, y, '#94a3b8', 3); line(x + 6, y, x + 10, y, '#94a3b8', 3);
          } else if (mol === 'I₂') {
            circle(x - 9, y, 12, '#a855f7', '#7e22ce', 'I', C.white);
            circle(x + 9, y, 12, '#a855f7', '#7e22ce', 'I', C.white);
            line(x - 4, y, x + 4, y, '#7e22ce', 3);
          } else {
            circle(x, y - 6, 9, '#ef4444', null, 'O', C.white);
            circle(x - 9, y + 7, 7, '#e2e8f0', '#94a3b8', 'H', C.ink);
            circle(x + 9, y + 7, 7, '#e2e8f0', '#94a3b8', 'H', C.ink);
          }
          if (fly < 20 && col < 5) line(x + 24, y, x + 70, y, '#cbd5e1', 1.3, [3,4]);
        }
        ctx.restore();
        rect(20, H - 44, W - 40, 32, '#fef3c7', '#fcd34d', 6);
        txt('加热 ' + Math.round(heat * 100) + '%：分子整体脱离晶格（只克服范德华力），分子内部共价键始终不断裂', 34, H - 28, 11, '#92400e');
      },
    },

    /* 13. 氢键与密度反常 */
    'hydrogen-bond': {
      title:'氢键 · 冰的密度反常与沸点反常',
      badge:'分子晶体 · 氢键',
      controls:[
        { type:'slider', key:'temp', label:'温度 0 → 30 ℃', min:0, max:30, value:0, fmt:v=>v+' ℃' },
        { type:'toggle', key:'boil', label:'切换：同主族氢化物沸点' },
      ],
      explain(s) {
        if (flg('boil', false)) return { html:'<b>氢键导致沸点反常偏高</b>：H₂O 分子间每个水分子最多形成 4 个氢键，远强于同主族 H₂S 的范德华力，所以沸点 100 ℃ 远高于 H₂S 的 -60.3 ℃；HF、NH₃ 同理。', formula:'沸点：H₂O(100 ℃) ≫ H₂S(-60.3 ℃)  ｜  HF(19.5 ℃) > HCl(-85 ℃)' };
        return { html:'<b>冰为什么比水轻？</b>冰中每个 H₂O 通过 4 个氢键固定成四面体开放网络，留下较大空隙，密度仅 0.917 g/cm³；融化后部分氢键断裂，水分子填入空隙，体积缩小、密度增大到 1.00 g/cm³，所以冰浮在水面上（保护水下生物）。', formula:'ρ(冰, 0 ℃) = 0.917 g/cm³  <  ρ(水, 4 ℃) = 1.000 g/cm³' };
      },
      draw(c, W, H, s, t) {
        if (flg('boil', false)) {
          const items = [['H₂O',100,C.brand],['H₂S',-60.3,C.muted],['HF',19.5,C.cyan],['HCl',-85,C.muted],['NH₃',-33.3,C.cyan],['PH₃',-87.7,C.muted]];
          const x0 = 110, w = 430;
          txt('同主族氢化物沸点对比（℃）', 24, 24, 12, C.ink, 'left', 800);
          items.forEach(([name, bp, color], i) => {
            const y = 56 + i * 40;
            const px = x0 + (bp + 100) / 220 * w;
            txt(name, 34, y, 12, C.ink, 'left', 800);
            line(x0, y, x0 + w, y, '#e2e8f0', 8);
            line(x0, y, px, y, color, 8);
            txt(bp + ' ℃', px + 8, y, 11, color, 'left', 800);
          });
          pill(560, 70, 132, 30, '氢键 → 反常高', C.softGreen, C.green);
          txt('H₂O / HF / NH₃', 560, 116, 11, C.muted);
          return;
        }
        const temp = val('temp', 0), melt = temp / 30;
        const drawNetwork = (ox, oy, label, open) => {
          const step = 48;
          for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
            const x = ox + 32 + k * step + (r % 2 ? step / 2 : 0) + (open ? 0 : Math.sin(t * 2 + r * 7 + k * 3) * 7);
            const y = oy + 34 + r * step * 0.82 + (open ? 0 : Math.cos(t * 2 + r * 5 + k) * 6);
            circle(x, y, 13, '#bae6fd', C.blue, 'O', C.blue);
            circle(x - 10, y - 10, 4, '#fff', '#94a3b8'); circle(x + 10, y - 10, 4, '#fff', '#94a3b8');
          }
          if (open) {
            for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
              const x = ox + 32 + k * step + (r % 2 ? step / 2 : 0);
              const y = oy + 34 + r * step * 0.82;
              line(x, y, x + step, y, 'rgba(13,148,136,0.45)', 1.5, [3,3]);
              line(x, y, x + step / 2, y + step * 0.82, 'rgba(13,148,136,0.45)', 1.5, [3,3]);
            }
          }
          rect(ox, oy - 22, 210, 22, open ? C.softBlue : C.softGreen, null, 5);
          txt(label, ox + 105, oy - 11, 11, open ? C.blue : C.green, 'center', 800);
        };
        rect(30, 50, 220, 190, '#f0f9ff', '#7dd3fc', 10);
        rect(280, 50, 220, 190, '#f0fdfa', '#99f6e4', 10);
        drawNetwork(38, 68, '冰：开放氢键网络 · 空隙大', true);
        drawNetwork(288, 68, '水：氢键部分断裂 · 分子填充空隙', false);
        txt('密度 0.917', 140, 258, 13, C.blue, 'center', 800);
        txt('<', 265, 258, 18, C.brand, 'center', 900);
        txt('密度 1.000', 390, 258, 13, C.green, 'center', 800);
        txt('冰浮在水面：温度 ' + temp + ' ℃，融化比例 ' + Math.round(melt * 100) + '%', 530, 90, 11, C.muted);
        pill(530, 120, 160, 30, '熔化只破坏部分氢键', C.softBlue, C.blue);
      },
    },

    /* 14. 熔沸点总规律温度尺 */
    'mp-compare': {
      title:'熔沸点总规律 · 温度尺对比',
      badge:'规律总结 · 熔化克服的作用力',
      controls:[
        { type:'slider', key:'temp', label:'拖动温度游标', min:-100, max:4000, step:10, value:25, fmt:v=>v+' ℃' },
      ],
      explain() {
        return { html:'<b>不同类型晶体一般规律</b>：共价晶体（断共价键）＞ 离子晶体（断离子键）＞ 分子晶体（克服范德华力 / 氢键）；金属晶体差别极大（W 3422 ℃，Hg -38.9 ℃）。<br><b>注意反例</b>：MgO(2852 ℃) &gt; SiO₂(1713 ℃)；W(3422 ℃) &gt; 晶体硅(1414 ℃)，不能机械套用排序。', formula:'熔化时克服的作用力决定熔点高低，必须指明「克服什么力」' };
      },
      draw(c, W, H, s, t) {
        const temp = val('temp', 25);
        const data = [
          ['干冰 CO₂', -78.5, MOL, '升华'], ['冰 H₂O', 0, MOL, '氢键'], ['白磷 P₄', 44.1, MOL, '范德华力'],
          ['钠 Na', 98, MET, '金属键'], ['氯化钠 NaCl', 801, IE, '离子键'], ['晶体硅 Si', 1414, COV, '共价键'],
          ['二氧化硅 SiO₂', 1713, COV, '共价键'], ['氧化镁 MgO', 2852, IE, '离子键'], ['钨 W', 3422, MET, '金属键'],
          ['金刚石 C', 3550, COV, '共价键'],
        ];
        const x0 = 150, w = W - 190, y0 = 36;
        const toX = v => x0 + (Math.log10(Math.max(10, v + 150)) - Math.log10(50)) / (Math.log10(4150) - Math.log10(50)) * w;
        /* 温度刻度 */
        [-100, 0, 100, 500, 1000, 2000, 4000].forEach(v => {
          const x = toX(v);
          line(x, y0 - 8, x, H - 24, '#e2e8f0', 1);
          txt(v + '℃', x, y0 - 18, 9, C.muted, 'center');
        });
        data.forEach(([name, mp, typ, force], i) => {
          const y = y0 + 8 + i * 24;
          const x = toX(mp);
          const solid = temp < mp;
          txt(name, 14, y, 11, C.ink, 'left', 700);
          bar(x0, y - 5, x - x0, 10, 1, solid ? typ.color : '#cbd5e1');
          circle(x, y, 6, solid ? typ.color : '#94a3b8', C.white);
          txt(mp + '℃ ' + (solid ? '固' : (typ === MOL ? '气' : '液')), x + 10, y, 10, solid ? typ.color : C.muted);
        });
        const tx = toX(temp);
        line(tx, y0 - 6, tx, H - 20, C.red, 2, [4,3]);
        pill(Math.max(10, Math.min(W - 100, tx - 44)), H - 22, 88, 20, temp + ' ℃', C.softRed, C.red);
      },
    },

    /* 15. 半导体 */
    'semiconductor': {
      title:'晶体硅半导体 · 升温/光照导电增强',
      badge:'共价晶体 · 能带与载流子',
      controls:[
        { type:'slider', key:'energy', label:'温度 / 光照强度', min:0, max:100, value:25, fmt:v=>v+'%' },
      ],
      explain(s) {
        if (s.opts.focus === 'mos2') return { html:'<b>二硫化钼的层数效应</b>：体相 MoS₂ 是间接带隙半导体，剥成单层后变为直接带隙，能高效发光，是二维半导体器件的明星材料。温度升高或光照激发产生电子-空穴对，导电性增强。', formula:'体相 MoS₂（间接带隙）→ 单层 MoS₂（直接带隙）' };
        return { html:'<b>半导体为什么「升温更导电」？</b>晶体硅的价带与导带之间只有 1.12 eV 的禁带。温度升高或光照时，部分价电子获得能量跃迁到导带成为自由电子，并在价带留下<b>空穴</b>，二者都能导电；载流子越多，导电性越强——与金属（升温电阻增大）恰好相反。', formula:'Si 禁带 Eg = 1.12 eV  ｜  T↑ / 光照↑ → 电子-空穴对↑ → 导电性↑' };
      },
      draw(c, W, H, s, t) {
        const e = val('energy', 25) / 100;
        const yVal = 230, yCond = 90;
        rect(40, 52, 400, 56, '#dbeafe', '#60a5fa', 6);
        rect(40, yVal, 400, 50, '#e0e7ff', '#818cf8', 6);
        txt('导带（自由电子）', 56, 80, 12, C.blue, 'left', 800);
        txt('禁带 Eg = 1.12 eV', 240, 168, 12, C.brand, 'center', 800);
        txt('价带（成键电子）', 56, yVal + 25, 12, C.purple, 'left', 800);
        for (let k = 0; k < 14; k++) circle(70 + k * 27, yVal + 34, 5, '#818cf8', null, null);
        const n = Math.round(e * 12);
        for (let k = 0; k < n; k++) {
          const x = 78 + k * 27;
          const prog = (t * 0.8 + k * 0.23) % 1;
          const y = yVal + 34 - prog * (yVal + 34 - 78);
          circle(x, y, 5, C.cyan, C.blue);
          arrow(x, yVal + 28, x, yVal + 10, 'rgba(6,182,212,0.5)', 1.2, 4);
          circle(x, yVal + 34, 5, null, C.red, null);
        }
        for (let k = 0; k < n; k++) circle(78 + k * 27, 80, 5, C.cyan, C.blue);
        if (e > 0.6) { txt('☀ 光照 / 高温激发', 320, 174, 11, C.amber); }
        rect(480, 60, 200, 190, '#fff', '#cbd5e1', 10);
        txt('载流子数量', 498, 86, 12, C.muted);
        bar(498, 106, 164, 14, e, C.cyan);
        txt('导电能力', 498, 146, 12, C.muted);
        bar(498, 166, 164, 14, 0.04 + e * 0.92, C.brand);
        pill(498, 204, 164, 28, 'T↑ → 导电性↑', C.softGreen, C.green);
      },
    },

    /* 16. 钙钛矿 / 铁电 / 压电 */
    'perovskite': {
      title:'钙钛矿与铁电性 · 中心离子偏移',
      badge:'离子晶体 · 铁电 / 压电',
      controls:[
        { type:'slider', key:'field', label:'外电场 / 压力方向', min:-100, max:100, step:5, value:40, fmt:v=>(v>0?'+':'')+v+'%' },
      ],
      explain(s) {
        if (s.opts.focus === 'piezo') return { html:'<b>压电效应</b>：对 BaTiO₃ 或石英晶体施加压力，晶格畸变使正负电荷重心进一步分离，晶体两端出现异号电荷（正压电效应）；反过来加电压则晶体发生形变（逆压电效应）。用于石英钟、超声探头与压电点火器。', formula:'机械能 ⇄ 电能（晶体必须无对称中心）' };
        return { html:'<b>钙钛矿 ABX₃ 与铁电性</b>：BaTiO₃ 中 Ti⁴⁺ 半径小、电荷高，在 TiO₆ 八面体内偏离几何中心，正负电荷重心不重合，产生<b>自发极化</b>；外加电场可使极化方向翻转，即铁电性。这种结构还可容纳多种离子，衍生出光伏钙钛矿材料。', formula:'Ba²⁺(顶点) + Ti⁴⁺(体心) + O²⁻(面心) → BaTiO₃' };
      },
      draw(c, W, H, s, t) {
        const f = val('field', 40) / 100;
        const cx = 230, cy = 165, d = 92;
        const dx = f * 26, dy = -f * 10;
        /* 八面体骨架 */
        const ox = [[cx-d,cy],[cx+d,cy],[cx,cy-d],[cx,cy+d],[cx-d*0.62,cy-d*0.62],[cx+d*0.62,cy+d*0.62]];
        [[0,2],[2,1],[1,5],[5,3],[3,4],[4,0],[0,5],[2,4],[1,3]].forEach(([i,j]) => line(ox[i][0],ox[i][1],ox[j][0],ox[j][1],'#94a3b8',1.8));
        ox.forEach(([x,y]) => circle(x,y,16,'#ef4444',C.red,'O',C.white));
        /* Ba 顶点 */
        [[cx-d-46,cy-d-34],[cx+d+46,cy-d-34],[cx-d-46,cy+d+34],[cx+d+46,cy+d+34]].forEach(([x,y]) => circle(x,y,15,'#60a5fa',C.blue,'Ba',C.white));
        line(cx,cy,cx+dx,cy+dy,'#cbd5e1',1.5,[3,3]);
        circle(cx+dx,cy+dy,21,'#f59e0b',C.amber,'Ti',C.white);
        if (Math.abs(f) > 0.05) arrow(cx, cy + 44, cx + dx * 2.6, cy + 44 + dy * 2.6, C.brand, 3);
        txt('自发极化 P', cx, cy + 70, 11, C.brand, 'center', 800);
        if (s.opts.focus === 'piezo') {
          arrow(cx, 22, cx, 52, C.red, 3);
          txt('施加压力 ↓', cx, 18, 11, C.red, 'center');
          txt('表面电荷：上 −  下 +', 480, 108, 12, C.ink);
        } else {
          txt('外电场 E →', 480, 88, 12, f >= 0 ? C.red : C.blue);
          arrow(480, 108, 480 + f * 130, 108, f >= 0 ? C.red : C.blue, 2.5);
        }
        rect(470, 150, 220, 130, '#fff', '#cbd5e1', 10);
        txt('Ti⁴⁺ 偏移 ' + Math.round(Math.abs(f) * 100) + '%', 488, 176, 12, C.ink, 'left', 800);
        txt('正负电荷重心分离', 488, 204, 11, C.muted);
        txt('→ 自发极化 / 铁电性', 488, 224, 11, C.brand);
        pill(488, 242, 184, 26, '电场翻转 → 极化翻转', C.softBlue, C.blue);
      },
    },

    /* 17. 最密堆积与空隙 */
    'packing': {
      title:'金属堆积模型 · 空间利用率与空隙',
      badge:'金属晶体 · 堆积方式',
      controls:[
        { type:'slider', key:'mode', label:'切换堆积方式', min:0, max:3, step:1, value:0, fmt:v=>['简单立方 SC','体心立方 BCC','面心立方 FCC','六方最密 HCP'][v] },
      ],
      explain(s) {
        const f = s.opts.focus;
        const arr = [
          '<b>简单立方（SC）</b>：只有 8 个顶点，配位数 6，空间利用率 52.4%。金属单质中只有 α-钋采取这种堆积，空隙太大。',
          '<b>体心立方（BCC）</b>：顶点 + 体心，配位数 8，空间利用率 68.0%。碱金属（Na、K）及 Fe、W 属此类。',
          '<b>面心立方最密堆积（FCC / A1）</b>：ABCABC… 三层重复，配位数 12，空间利用率 74.0%，存在四面体空隙与八面体空隙；Cu、Al、Ag 属此类。',
          '<b>六方最密堆积（HCP / A3）</b>：ABAB… 两层重复，配位数 12，空间利用率 74.0%；Mg、Zn、Ti 属此类。',
        ];
        let i = val('mode', 0);
        if (f === 'sc') i = 0; else if (f === 'fcc') i = 2; else if (f === 'hcp') i = 3;
        return { html:arr[i] + '<br>离子晶体的结构常以最密堆积为骨架：阴离子作最密堆积，阳离子填入四面体或八面体空隙。', formula:'空间利用率：SC 52.4% < BCC 68.0% < FCC / HCP 74.0%' };
      },
      draw(c, W, H, s, t) {
        let mode = val('mode', 0);
        if (s.opts.focus) {
          const map = { sc:0, fcc:2, hcp:3 };
          if (map[s.opts.focus] !== undefined) mode = map[s.opts.focus];
        }
        const data = [
          ['简单立方 SC','52.4%',0.524,'6','Po','#94a3b8'],
          ['体心立方 BCC','68.0%',0.680,'8','Fe / W / Na','#38bdf8'],
          ['面心立方 FCC','74.0%',0.740,'12','Cu / Al / Ag','#0d9488'],
          ['六方最密 HCP','74.0%',0.740,'12','Mg / Zn / Ti','#7c3aed'],
        ][mode];
        /* 层堆积示意 */
        const layers = mode === 0 ? ['A','A','A'] : (mode === 1 ? ['A','B','A'] : (mode === 2 ? ['A','B','C'] : ['A','B','A']));
        layers.forEach((L, i) => {
          const y = 76 + i * 64;
          const ox = L === 'A' ? 0 : (L === 'B' ? 26 : 52);
          for (let k = 0; k < 5; k++) {
            const x = 100 + k * 54 + ox;
            circle(x, y, 19, L === 'A' ? '#cbd5e1' : (L === 'B' ? '#94a3b8' : '#64748b'), '#475569', L, C.ink);
          }
          pill(400, y - 13, 76, 26, '第 ' + (i+1) + ' 层 ' + L, '#e0f2fe', C.blue);
        });
        rect(500, 56, 200, 200, '#fff', '#cbd5e1', 10);
        txt(data[0], 516, 82, 13, C.ink, 'left', 800);
        txt('空间利用率 ' + data[1], 516, 116, 12, C.brand, 'left', 800);
        bar(516, 136, 168, 12, data[2], data[5]);
        txt('配位数 ' + data[3], 516, 172, 12, C.ink);
        txt('代表：' + data[4], 516, 198, 11, C.muted);
        txt(mode >= 2 ? '含四面体与八面体空隙' : '空隙较大', 516, 226, 11, C.muted);
      },
    },

    /* 18. SiO₂ 与 CO₂ */
    'network-vs-molecular': {
      title:'SiO₂ 与 CO₂ · 化学式相似，性质天差地别',
      badge:'高频易错 · 晶体类型',
      controls:[
        { type:'slider', key:'temp', label:'加热温度', min:0, max:100, value:10, fmt:v=>v+'%' },
      ],
      explain() {
        return { html:'<b>为什么 CO₂ 是气体而 SiO₂ 是坚硬石英？</b><br>C 半径小，能与 O 形成稳定 C=O 双键，得到独立的 CO₂ 分子，分子间只有微弱范德华力（-78.5 ℃ 升华）。<br>Si 半径大，难形成稳定 Si=O 双键，改为 4 个 Si—O 单键并桥连成三维共价网（1713 ℃ 熔化），晶体中<b>不存在 SiO₂ 分子</b>。', formula:'CO₂：分子晶体，升华 -78.5 ℃  ｜  SiO₂：共价晶体，熔点 1713 ℃' };
      },
      draw(c, W, H, s, t) {
        const heat = val('temp', 10) / 100;
        rect(20, 46, 330, H - 92, '#f5f3ff', '#c4b5fd', 10);
        rect(370, 46, 330, H - 92, '#fffbeb', '#fcd34d', 10);
        txt('SiO₂（共价晶体）', 36, 66, 13, C.purple, 'left', 800);
        txt('CO₂（分子晶体）', 386, 66, 13, C.amber, 'left', 800);
        /* 左：SiO4 四面体共顶网 */
        const pts = [[90,130],[190,115],[290,135],[130,205],[235,200],[175,260]];
        pts.forEach(([x,y]) => line(x,y,x+38,y+36,'#a78bfa',2));
        pts.forEach(([x,y]) => circle(x,y,14,'#f59e0b',C.amber,'Si',C.white));
        pts.forEach(([x,y]) => circle(x+38,y+36,12,'#ef4444',C.red,'O',C.white));
        txt('四面体共顶连成三维网', 36, H - 64, 11, C.purple);
        txt('熔点 1713 ℃ · 无独立分子', 36, H - 46, 11, C.muted);
        /* 右：独立 CO2 分子 */
        for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
          const fly = heat * 110;
          const x = 420 + k * 96 + Math.sin(t * 2 + r * 3 + k) * fly * 0.4;
          const y = 110 + r * 58 - fly + Math.cos(t * 1.5 + k) * fly * 0.15;
          circle(x-14,y,10,'#ef4444',C.red,'O',C.white);
          circle(x,y,9,'#334155',null,'C',C.white);
          circle(x+14,y,10,'#ef4444',C.red,'O',C.white);
          if (fly < 20) line(x+22,y,x+68,y,'#fbbf24',1.5,[3,3]);
        }
        txt('分子间只有范德华力', 386, H - 64, 11, C.amber);
        txt('常压 -78.5 ℃ 直接升华', 386, H - 46, 11, C.muted);
      },
    },

    /* 19. 石墨与金刚石 */
    'polymorph': {
      title:'同素异形体 · 石墨 vs 金刚石',
      badge:'结构决定性质 · 经典对比',
      controls:[
        { type:'toggle', key:'slide', label:'推动石墨层滑移', def:true },
      ],
      explain(s) {
        if (s.opts.focus === 'c60') return { html:'<b>C₆₀ 是分子晶体，不是共价晶体！</b>判断晶体类型看的是「微粒间作用力」而非元素种类：C₆₀ 以独立足球烯分子存在，分子间是范德华力（约 600 ℃ 升华）；石墨是混合型晶体、金刚石是共价晶体。', formula:'同由碳元素组成：金刚石（共价）｜ 石墨（混合）｜ C₆₀（分子）' };
        return { html:'<b>同为碳原子，性质截然不同——结构决定性质</b>：<br>石墨 sp² 层状，层内 C—C 键长 142 pm（比金刚石 154 pm 更短、键能更大），层间仅范德华力 → 质软易滑、沿层导电、熔点约 3652~3850 ℃。<br>金刚石 sp³ 三维网状 → 天然最硬、不导电、熔点 > 3550 ℃。<br><b>易错</b>：石墨熔点反而高于金刚石，因为熔化要破坏层内更强的共价键。', formula:'sp² 层状（石墨） vs sp³ 三维网（金刚石）' };
      },
      draw(c, W, H, s, t) {
        const slide = flg('slide', true) ? Math.sin(t * 1.2) * 18 : 0;
        rect(20, 46, 330, H - 92, '#f0fdfa', '#99f6e4', 10);
        rect(370, 46, 330, H - 92, '#f5f3ff', '#c4b5fd', 10);
        txt('石墨（sp² · 混合型）', 36, 66, 13, C.brand, 'left', 800);
        txt('金刚石（sp³ · 共价晶体）', 386, 66, 13, C.purple, 'left', 800);
        honeycomb(46, 106, 11, 5, 1, slide, '#334155', '#334155', '#64748b');
        honeycomb(46, 158, 11, 5, 1, slide * 0.5, '#334155', '#334155', '#64748b');
        honeycomb(46, 210, 11, 5, 1, 0, '#334155', '#334155', '#64748b');
        txt('层内 142 pm · 层间范德华力', 36, H - 62, 11, C.brand);
        txt('软 / 易滑动 / 沿层导电', 36, H - 44, 11, C.muted);
        const nodes = [[440,125],[520,110],[600,130],[470,195],[555,185],[620,210],[510,250]];
        [[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[3,6],[4,6],[5,6]].forEach(([i,j]) => line(nodes[i][0],nodes[i][1],nodes[j][0],nodes[j][1],'#a78bfa',2));
        nodes.forEach(([x,y]) => circle(x,y,12,'#475569',null,'C',C.white));
        txt('四面体 154 pm · 三维共价网', 386, H - 62, 11, C.purple);
        txt('最硬 / 不导电 / 熔点 >3550℃', 386, H - 44, 11, C.muted);
      },
    },

    /* 20. 铁磁性 */
    'magnetic': {
      title:'铁的铁磁性 · 磁畴与居里温度',
      badge:'金属晶体 · 特殊磁性',
      controls:[
        { type:'slider', key:'field', label:'外磁场强度', min:0, max:100, value:20, fmt:v=>v+'%' },
        { type:'toggle', key:'curie', label:'加热超过居里温度 770 ℃' },
      ],
      explain() {
        return { html:'<b>α-Fe 为什么有铁磁性？</b>铁原子未成对电子产生磁矩，相邻原子自发平行排列形成「磁畴」。无外磁场时各磁畴方向杂乱、相互抵消；加外磁场后磁畴转向合并，宏观显强磁性。<b>加热超过居里温度（铁 770 ℃）</b>后热运动打乱磁矩排布，铁磁性消失变为顺磁性。', formula:'磁畴取向一致 → 强磁性  ｜  T > 770 ℃ → 磁畴瓦解' };
      },
      draw(c, W, H, s, t) {
        const f = val('field', 20) / 100, curie = flg('curie', false);
        const align = curie ? 0 : f;
        const cells = 4;
        const cw = 110, ch = 78;
        for (let r = 0; r < 2; r++) for (let k = 0; k < cells; k++) {
          const x = 40 + k * (cw + 12), y = 60 + r * (ch + 16);
          rect(x, y, cw, ch, curie ? '#fef2f2' : '#eff6ff', curie ? '#fca5a5' : '#93c5fd', 8);
          const base = (r * 4 + k) * 1.7;
          for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
            const mx = x + 22 + a * 32, my = y + 24 + b * 30;
            const chaos = curie ? Math.sin(t * 7 + base + a * 3 + b) * 3.14 : base * (1 - align);
            const ang = chaos * (1 - align) + (curie ? Math.sin(t * 6 + a + b) * 1.2 : 0);
            arrow(mx - Math.cos(ang) * 10, my - Math.sin(ang) * 10, mx + Math.cos(ang) * 10, my + Math.sin(ang) * 10, curie ? C.red : C.blue, 2, 5);
          }
        }
        rect(40, H - 44, W - 80, 30, '#f1f5f9', null, 6);
        txt('宏观磁性', 54, H - 29, 11, C.muted);
        bar(140, H - 37, 260, 14, curie ? 0.02 : align, curie ? C.red : C.green);
        txt(curie ? '居里温度以上：铁磁性消失 ✕' : (align > 0.5 ? '磁畴趋于同向：强磁性 ✓' : '磁畴方向杂乱：磁性弱'), 430, H - 29, 11, curie ? C.red : C.ink);
      },
    },
  };

  /* ============================================================
     工具台 UI 与联动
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
    clear(C.bg);
    ctx.save();
    ctx.scale(1, H / 330); // 统一按 330 逻辑高度绘制，再纵向适配画布，避免手机端裁切
    try {
      d.draw(ctx, W, 330, { playing:state.playing, values:state.values, flags:state.flags, opts:labOpts, narrow:W < 500 }, state.t);
    } catch (e) {
      txt('动画渲染出错：' + e.message, 20, 165, 13, C.red);
    }
    ctx.restore();
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    if (state.playing) state.t += dt;
    render();
    raf = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!raf) { lastTs = 0; raf = requestAnimationFrame(tick); }
  }
  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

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
      renderControls(); render();
    });
    box.querySelectorAll('input[type=range]').forEach(inp => {
      inp.addEventListener('input', () => {
        const c = (d.controls || []).find(x => x.key === inp.dataset.key);
        const v = parseFloat(inp.value);
        state.values[inp.dataset.key] = v;
        const out = box.querySelector('[data-val="' + inp.dataset.key + '"]');
        if (out) out.textContent = c && c.fmt ? c.fmt(v) : v;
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
    const info = d.explain ? d.explain({ opts:labOpts, values:state.values, flags:state.flags }) : { html:'', formula:'' };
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
  }

  function buildDemoChips(structId) {
    const p = DATA[structId];
    const list = [];
    if (p && p.features) p.features.forEach(f => {
      if (!list.some(x => x[0] === f.demo)) list.push([f.demo, f.title]);
    });
    ['graphite-slide','ionic-brittle','metal-ductile','molecular-sublime','mp-compare','coordination','unit-cell-count','hydrogen-bond'].forEach(id => {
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
