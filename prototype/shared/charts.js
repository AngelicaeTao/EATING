/* ============================================================
   通大干饭图鉴 · 手绘图表组件（SVG / HTML）
   依赖：无
   ============================================================ */
(function (global) {
  'use strict';

  const INK = '#2B251D';
  const ACCENT = '#DE5A1C';
  const GRID = '#C4B69C';
  const SOFT = '#6B5D4A';
  const PAPER = '#FFFAF0';
  const FONT = 'KaiTi, STKaiti, serif';

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ---------- 趋势折线（自适应当前面板尺寸） ---------- */
  function trend(el, data) {
    if (!el) return;
    const W = Math.max(320, Math.round(el.clientWidth || 520));
    const H = Math.max(180, Math.round(el.clientHeight || 220));
    const k = Math.min(2.4, Math.max(1, H / 230));
    const L = 40 * k;
    const R = 16 * k;
    const T = 22 * k;
    const B = 40 * k;
    const n = Math.max(1, data.length);
    const iw = W - L - R;
    const ih = H - T - B;

    let max = 0;
    data.forEach(function (d) {
      if (d.value > max) max = d.value;
    });
    const step = max <= 50 ? 10 : max <= 200 ? 50 : max <= 1000 ? 200 : 500;
    const niceMax = Math.max(step, Math.ceil(max / step) * step);

    function x(i) {
      return n === 1 ? L + iw / 2 : L + (i * iw) / (n - 1);
    }
    function y(v) {
      return T + ih - (v / niceMax) * ih;
    }

    let grid = '';
    for (let g = 0; g <= 4; g++) {
      const gy = T + ih - (g / 4) * ih;
      grid +=
        '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="' + GRID + '" stroke-width="' + (1 * k).toFixed(1) + '" stroke-dasharray="' + (3 * k).toFixed(0) + ' ' + (6 * k).toFixed(0) + '"/>' +
        '<text x="' + (L - 8 * k).toFixed(1) + '" y="' + (gy + 3.5 * k).toFixed(1) + '" text-anchor="end" font-size="' + (10 * k).toFixed(1) + '" fill="' + SOFT + '" font-family="' + FONT + '">' + Math.round((niceMax * g) / 4) + '</text>';
    }

    const jitter = [0.8, -1.1, 1.2, -0.7, 1.0, -1.3, 0.4];
    const pts = data.map(function (d, i) {
      return {
        x: x(i),
        y: y(d.value) + (d.value ? jitter[i % jitter.length] * k : 0),
        v: d.value,
        label: d.label
      };
    });

    let line = '';
    pts.forEach(function (p, i) {
      line += (i ? ' L ' : 'M ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    });
    const area =
      line +
      ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + (T + ih) +
      ' L ' + pts[0].x.toFixed(1) + ' ' + (T + ih) +
      ' Z';

    let dots = '';
    let labels = '';
    pts.forEach(function (p, i) {
      const last = i === pts.length - 1;
      dots +=
        '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + ((last ? 5 : 3.6) * k).toFixed(1) + '" fill="' + (last ? ACCENT : PAPER) + '" stroke="' + INK + '" stroke-width="' + (1.8 * k).toFixed(1) + '"/>';
      if (p.v > 0) {
        dots +=
          '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 10 * k).toFixed(1) + '" text-anchor="middle" font-size="' + (10.5 * k).toFixed(1) + '" fill="' + (last ? ACCENT : SOFT) + '" font-family="' + FONT + '">' + p.v + '</text>';
      }
      labels +=
        '<text x="' + p.x.toFixed(1) + '" y="' + (H - 14 * k).toFixed(1) + '" text-anchor="middle" font-size="' + (11 * k).toFixed(1) + '" fill="' + SOFT + '" font-family="' + FONT + '">' + esc(p.label) + '</text>';
    });

    const dash = Math.round((W + H) * 1.2);
    el.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' +
      grid +
      '<path d="' + area + '" fill="rgba(222,90,28,.13)" class="chart-fade"/>' +
      '<path d="' + line + '" fill="none" stroke="' + ACCENT + '" stroke-width="' + (2.8 * k).toFixed(1) + '" stroke-linejoin="round" stroke-linecap="round" class="chart-draw" style="stroke-dasharray:' + dash + ';stroke-dashoffset:' + dash + '"/>' +
      '<path d="' + line + '" fill="none" stroke="' + INK + '" stroke-width="' + (1 * k).toFixed(1) + '" stroke-linejoin="round" opacity=".28" transform="translate(' + (0.8 * k).toFixed(1) + ',' + (1.2 * k).toFixed(1) + ')"/>' +
      dots +
      labels +
      '</svg>';
  }

  /* ---------- 口味雷达 ---------- */
  function radar(el, data) {
    if (!el) return;
    const W = 360;
    const H = 300;
    const cx = 180;
    const cy = 150;
    const R = 96;
    const n = data.length;

    function centerR(ratio) {
      return R * ratio;
    }
    function pt(i, r) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    function poly(ratio) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        const p = pt(i, centerR(ratio));
        arr.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
      }
      return arr.join(' ');
    }

    let grid = '';
    [0.25, 0.5, 0.75, 1].forEach(function (r) {
      grid +=
        '<polygon points="' + poly(r) + '" fill="none" stroke="' + GRID + '" stroke-width="1" stroke-dasharray="' + (r === 1 ? '0' : '3 5') + '"/>';
    });

    let axes = '';
    let labels = '';
    for (let i = 0; i < n; i++) {
      const end = pt(i, centerR(1));
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + end[0].toFixed(1) + '" y2="' + end[1].toFixed(1) + '" stroke="' + GRID + '" stroke-width="1"/>';
      const lp = pt(i, centerR(1) + 22);
      let anchor = 'middle';
      if (lp[0] > cx + 10) anchor = 'start';
      else if (lp[0] < cx - 10) anchor = 'end';
      const val = data[i] ? data[i].value : 0;
      const pct = data[i] && data[i].pct != null ? data[i].pct : Math.round(val * 100);
      labels +=
        '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="14" fill="' + INK + '" font-family="' + FONT + '">' + esc(data[i].label) + '</text>' +
        '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 19).toFixed(1) + '" text-anchor="' + anchor + '" font-size="9.5" fill="' + SOFT + '" font-family="' + FONT + '">' + pct + '%</text>';
    }

    const dataPts = [];
    for (let i = 0; i < n; i++) {
      const v = Math.max(0.06, data[i] ? data[i].value : 0);
      const p = pt(i, centerR(v));
      dataPts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
    }
    const dataPoly = dataPts.join(' ');

    let dots = '';
    for (let i = 0; i < n; i++) {
      const v = Math.max(0.06, data[i] ? data[i].value : 0);
      const p = pt(i, centerR(v));
      dots += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="1.6"/>';
    }

    el.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' +
      grid + axes +
      '<g class="radar-g">' +
      '<polygon points="' + dataPoly + '" fill="rgba(222,90,28,.24)" stroke="' + ACCENT + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<polygon points="' + dataPoly + '" fill="none" stroke="' + INK + '" stroke-width="1" opacity=".25" transform="translate(1,1.4)"/>' +
      dots +
      '</g>' +
      labels +
      '</svg>';
  }

  /* ---------- 档口性价比榜 ---------- */
  function rank(el, rows, limit) {
    if (!el) return;
    el.classList.add('rank-list');
    if (!rows.length) {
      el.innerHTML = '<p class="hint">还没有足够的打卡数据，去记一餐吧。</p>';
      return;
    }
    el.innerHTML = rows
      .slice(0, limit || 4)
      .map(function (r, i) {
        return (
          '<div class="rank-row">' +
          '<span class="rank-no">' + (i + 1) + '</span>' +
          '<div class="rank-main">' +
          '<div class="rank-top"><span class="rank-name">' + esc(r.name) + '</span>' +
          (r.sub ? '<span class="rank-sub">' + esc(r.sub) + '</span>' : '') +
          '<span class="rank-meta">★' + r.avgRating.toFixed(1) + ' · 均价 ¥' + Math.round(r.avgPrice) + '</span></div>' +
          '<div class="rank-bar"><i data-w="' + r.pct + '%"></i></div>' +
          '</div>' +
          '<span class="rank-score">' + Math.round(r.score) + '</span>' +
          '</div>'
        );
      })
      .join('');

    const bars = el.querySelectorAll('.rank-bar i');
    function fill() {
      for (let i = 0; i < bars.length; i++) {
        bars[i].style.width = bars[i].getAttribute('data-w');
      }
    }
    if (global.requestAnimationFrame) {
      global.requestAnimationFrame(function () {
        global.requestAnimationFrame(fill);
      });
    } else {
      fill();
    }
  }

  /* ---------- 探店足迹 ---------- */
  function coverage(el, canteens, visitedIds, total) {
    if (!el) return;
    const visited = {};
    visitedIds.forEach(function (id) {
      visited[id] = true;
    });
    const count = visitedIds.length;
    let cells = '';
    canteens.forEach(function (c, i) {
      const done = !!visited[c.id];
      cells +=
        '<div class="stamp-cell' + (done ? ' done' : '') + '" tabindex="0" title="' + esc(c.name) + '">' +
        esc(c.short) +
        (done ? '<em>✓</em>' : '') +
        '</div>';
    });
    el.innerHTML =
      '<div class="coverage-head"><strong>' + count + '<span> / ' + (total || canteens.length) + '</span></strong><span>个点位已打卡</span></div>' +
      '<div class="stamp-grid">' + cells + '</div>';
  }

  /* ---------- 饭点热力 ---------- */
  function heat(el, days, slots, values) {
    if (!el) return;
    let max = 1;
    values.forEach(function (row) {
      row.forEach(function (v) {
        if (v > max) max = v;
      });
    });

    let html = '<div class="heat-grid" style="grid-template-columns: 4.2em repeat(' + slots.length + ', 1fr)">';
    html += '<span></span>';
    slots.forEach(function (s) {
      html += '<span class="heat-col">' + esc(s) + '</span>';
    });
    days.forEach(function (day, r) {
      html += '<span class="heat-row">' + esc(day) + '</span>';
      values[r].forEach(function (v) {
        const t = v / max;
        const alpha = (0.07 + t * 0.72).toFixed(2);
        const color = t > 0.62 ? '#FFF8EC' : INK;
        html +=
          '<div class="heat-cell" style="background:rgba(222,90,28,' + alpha + ');color:' + color + '">' +
          '<b>' + v + '</b><span>' + Math.round(t * 100) + '%</span>' +
          '</div>';
      });
    });
    html += '</div>';
    html += '<div class="heat-legend"><span>少</span><i></i><i></i><i></i><i></i><i></i><span>多</span><em>单位：打卡人次 · 按周平均</em></div>';
    el.innerHTML = html;
  }

  global.Charts = {
    trend: trend,
    radar: radar,
    rank: rank,
    coverage: coverage,
    heat: heat
  };
})(window);
