/* ============================================================
   通大干饭图鉴 · 手机端交互
   ============================================================ */
(function () {
  'use strict';

  const D = window.TDGF;
  const Charts = window.Charts;
  const $ = function (id) {
    return document.getElementById(id);
  };

  const ART_META = [
    { kind: 'wok', label: '香锅' },
    { kind: 'noodle', label: '面条' },
    { kind: 'rice', label: '米饭' },
    { kind: 'milk', label: '奶茶' },
    { kind: 'dumpling', label: '包子' },
    { kind: 'skewer', label: '炸串' },
    { kind: 'fish', label: '鱼' },
    { kind: 'soup', label: '甜汤' },
    { kind: 'pancake', label: '煎饼' }
  ];

  const state = {
    records: D.Store.read(),
    range: 'all',
    tab: 'home',
    canteenId: null,
    dishId: null,
    price: 0,
    rating: 0,
    queue: 0,
    art: 'rice',
    note: '',
    newId: null,
    liked: {},
    drawPick: null,
    sqFilter: 'all'
  };

  /* ---------------- 通用 ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('show');
    }, 1900);
  }

  function canteenName(id) {
    const c = D.canteenOf(id);
    return c ? c.name : '未知点位';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function queueText(min) {
    if (!min) return '不用排队';
    return '排队 ' + min + ' 分钟';
  }

  function scrollTop() {
    window.scrollTo(0, 0);
  }

  /* ---------------- 手账首页 ---------------- */
  function renderWeekStrip() {
    const s = D.computeStats(state.records);
    let delta = '<span>上周暂无记录</span>';
    if (s.delta !== null) {
      if (s.delta > 0) delta = '<span class="up">↑ 比上周多 ' + s.delta + '%</span>';
      else if (s.delta < 0) delta = '<span class="down">↓ 比上周少 ' + Math.abs(s.delta) + '%</span>';
      else delta = '<span>与上周持平</span>';
    }
    $('weekStrip').innerHTML =
      '<div class="stat-card">' +
        '<div class="stat-label">本周花费</div>' +
        '<div class="stat-value">¥' + s.weekSpend + '</div>' +
        '<div class="kpi-foot">' + delta + '</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-label">本周打卡</div>' +
        '<div class="stat-value">' + s.weekMeals + '<small>餐</small></div>' +
        '<div class="kpi-foot">均价 ¥' + s.avgPrice + ' / 餐</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-label">连续打卡</div>' +
        '<div class="stat-value">' + s.streak + '<small>天</small></div>' +
        '<div class="kpi-foot">别断，图鉴在看着你</div>' +
      '</div>' +
      '<div class="week-foot">已点亮 <b>' + s.visitedIds.length + '</b> / ' + s.totalPoints + ' 个点位，' +
        '<span>新点位打卡会在足迹页盖上一枚章。</span></div>';
  }

  function filterRecords() {
    if (state.range === 'all') return state.records.slice();
    const now = new Date();
    const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(t0);
    weekStart.setDate(weekStart.getDate() - 6);
    return state.records.filter(function (r) {
      const d = new Date(r.ts);
      if (state.range === 'week') return d >= weekStart;
      return D.dayKey(d) === D.dayKey(t0);
    });
  }

  function recordCardHTML(r) {
    const dish = D.dishOf(r.dishId);
    const tags = dish && dish.tags.length ? dish.tags.map(function (t) { return '#' + t; }).join(' ') : '';
    const isNew = state.newId === r.id ? ' is-new' : '';
    return (
      '<article class="record-card' + isNew + '">' +
        '<div class="record-top">' +
          '<div class="record-art">' + D.foodArt(r.art || (dish ? dish.art : 'rice')) + '</div>' +
          '<div class="record-info">' +
            '<div class="record-title"><h3>' + r.dishName + '</h3><span class="record-price">¥' + r.price + '</span></div>' +
            '<p class="record-loc">' + canteenName(r.canteenId) + ' · ' + D.fmtStamp(r.ts) + '</p>' +
            D.starsHTML(r.rating) +
            '<p class="record-note">「' + esc(r.note || '没留话，但胃记住了。') + '」</p>' +
          '</div>' +
        '</div>' +
        '<div class="record-meta">' +
          '<span>' + queueText(r.queue) + '</span>' +
          '<span>' + tags + '</span>' +
          '<span class="mini-stamp">已贴</span>' +
        '</div>' +
      '</article>'
    );
  }

  function renderRecords() {
    const list = filterRecords();
    const shown = state.range === 'all' ? list.slice(0, 12) : list;
    $('homeCount').textContent = '共 ' + list.length + ' 条';
    if (!shown.length) {
      $('recordList').innerHTML =
        '<div class="paper-panel" style="text-align:center;padding:26px 16px;">' +
          '<p class="hand" style="font-size:20px;margin-bottom:6px;">这一页还是空白</p>' +
          '<p class="hint">去「打卡」贴下第一张干饭贴纸吧。</p>' +
        '</div>';
      return;
    }
    $('recordList').innerHTML = shown.map(recordCardHTML).join('');
    const end = document.querySelector('.timeline-end');
    if (end) {
      end.textContent =
        state.range === 'all' && list.length > 12
          ? '— 仅展示最近 12 条 · 去数据页看全貌 —'
          : '— 手账到底了，明天继续 —';
    }
    state.newId = null;
  }

  /* ---------------- 打卡 ---------------- */
  function renderCanteenChips() {
    const box = $('canteenChips');
    box.innerHTML = D.CANTEENS.map(function (c) {
      const active = state.canteenId === c.id ? ' active' : '';
      return (
        '<button class="chip' + active + '" type="button" data-canteen="' + c.id + '">' +
          c.name + '<span class="sub">' + c.walk + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderDishes() {
    const box = $('dishChips');
    if (!state.canteenId) {
      box.innerHTML = '<span class="hint">先选一个点位</span>';
      return;
    }
    const list = D.DISHES.filter(function (d) {
      return d.canteenId === state.canteenId;
    });
    box.innerHTML = list.map(function (d) {
      const active = state.dishId === d.id ? ' active' : '';
      return (
        '<button class="chip' + active + '" type="button" data-dish="' + d.id + '">' +
          d.name + '<span class="sub">¥' + d.price + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderStars() {
    const buttons = $('starRow').querySelectorAll('button');
    for (let i = 0; i < buttons.length; i++) {
      const v = Number(buttons[i].getAttribute('data-star'));
      buttons[i].classList.toggle('on', v <= state.rating);
    }
  }

  function renderQueue() {
    const buttons = $('queueChips').querySelectorAll('.chip');
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', Number(buttons[i].getAttribute('data-queue')) === state.queue);
    }
  }

  function renderArtOptions() {
    $('artOptions').innerHTML = ART_META.map(function (a) {
      const active = state.art === a.kind ? ' active' : '';
      return (
        '<button class="art-opt' + active + '" type="button" data-art="' + a.kind + '" title="' + a.label + '" aria-label="' + a.label + '">' +
          D.foodArt(a.kind) +
        '</button>'
      );
    }).join('');
  }

  function syncPrice() {
    $('priceInput').value = state.price;
  }

  function resetForm() {
    state.canteenId = null;
    state.dishId = null;
    state.price = 0;
    state.rating = 0;
    state.queue = 0;
    state.art = 'rice';
    state.note = '';
    $('noteInput').value = '';
    const tagChips = $('noteTags').querySelectorAll('.chip');
    for (let i = 0; i < tagChips.length; i++) tagChips[i].classList.remove('active');
    renderCanteenChips();
    renderDishes();
    renderStars();
    renderQueue();
    renderArtOptions();
    syncPrice();
  }

  function prefillForm(dish) {
    state.canteenId = dish.canteenId;
    state.dishId = dish.id;
    state.price = dish.price;
    state.rating = 0;
    state.art = dish.art;
    renderCanteenChips();
    renderDishes();
    renderArtOptions();
    syncPrice();
    renderStars();
  }

  function bindCheckin() {
    $('canteenChips').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-canteen]');
      if (!btn) return;
      state.canteenId = btn.getAttribute('data-canteen');
      state.dishId = null;
      renderCanteenChips();
      renderDishes();
    });

    $('dishChips').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-dish]');
      if (!btn) return;
      const dish = D.dishOf(btn.getAttribute('data-dish'));
      if (!dish) return;
      state.dishId = dish.id;
      state.price = dish.price;
      state.art = dish.art;
      renderDishes();
      renderArtOptions();
      syncPrice();
    });

    $('priceMinus').addEventListener('click', function () {
      state.price = Math.max(0, Number(state.price) - 1);
      syncPrice();
    });
    $('pricePlus').addEventListener('click', function () {
      state.price = Math.min(99, Number(state.price) + 1);
      syncPrice();
    });
    $('priceInput').addEventListener('input', function () {
      state.price = Math.max(0, Math.min(99, Number($('priceInput').value) || 0));
    });

    $('starRow').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-star]');
      if (!btn) return;
      state.rating = Number(btn.getAttribute('data-star'));
      renderStars();
    });

    $('queueChips').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-queue]');
      if (!btn) return;
      state.queue = Number(btn.getAttribute('data-queue'));
      renderQueue();
    });

    $('noteTags').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-tag]');
      if (!btn) return;
      const tag = btn.getAttribute('data-tag');
      const input = $('noteInput');
      if (input.value.indexOf(tag) !== -1) return;
      input.value = (input.value ? input.value + '，' : '') + tag;
      state.note = input.value;
      btn.classList.toggle('active');
    });

    $('noteInput').addEventListener('input', function (e) {
      state.note = e.target.value;
    });

    $('artOptions').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-art]');
      if (!btn) return;
      state.art = btn.getAttribute('data-art');
      renderArtOptions();
    });

    $('checkinForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state.canteenId) {
        toast('先选一个点位');
        return;
      }
      if (!state.dishId) {
        toast('还差一道菜');
        return;
      }
      if (!state.rating) {
        toast('给这一餐打个分吧');
        return;
      }
      const dish = D.dishOf(state.dishId);
      const rec = {
        id: 'r-' + Date.now(),
        ts: new Date().toISOString(),
        canteenId: state.canteenId,
        dishId: state.dishId,
        dishName: dish ? dish.name : '一餐',
        price: Number(state.price) || 0,
        rating: state.rating,
        queue: state.queue,
        note: ($('noteInput').value || '').trim(),
        art: state.art
      };
      state.records = D.Store.add(rec);
      state.newId = rec.id;
      toast('贴好啦，已写进手账');
      resetForm();
      switchTab('home', true);
      scrollTop();
    });
  }

  /* ---------------- 数据 ---------------- */
  function renderData() {
    const s = D.computeStats(state.records);
    let delta = '上周暂无记录';
    if (s.delta !== null) {
      if (s.delta > 0) delta = '<span class="up">↑ ' + s.delta + '%</span> 较上周';
      else if (s.delta < 0) delta = '<span class="down">↓ ' + Math.abs(s.delta) + '%</span> 较上周';
      else delta = '与上周持平';
    }
    $('mKpi').innerHTML =
      '<div class="kpi-card"><div class="kpi-label">本周花费</div><div class="kpi-value">¥' + s.weekSpend + '</div><div class="kpi-foot">' + delta + '</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">本周打卡</div><div class="kpi-value">' + s.weekMeals + '<small>餐</small></div><div class="kpi-foot">均价 ¥' + s.avgPrice + '</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">连续打卡</div><div class="kpi-value">' + s.streak + '<small>天</small></div><div class="kpi-foot">最长记录保持中</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">已探点位</div><div class="kpi-value">' + s.visitedIds.length + '<small>/ ' + s.totalPoints + '</small></div><div class="kpi-foot">点亮全部算毕业</div></div>';

    Charts.trend($('mTrend'), s.trend);
    Charts.radar($('mRadar'), s.radar);
    Charts.rank($('mRank'), s.rank);
    Charts.coverage($('mCoverage'), D.CANTEENS, s.visitedIds, s.totalPoints);
  }

  /* ---------------- 广场 ---------------- */
  function renderSquareFilters() {
    const items = [{ id: 'all', label: '全部' }];
    D.CANTEENS.forEach(function (c) {
      items.push({ id: c.id, label: c.short });
    });
    items.push({ id: 'high', label: '高分 4.5+' });
    $('sqFilters').innerHTML = items.map(function (it) {
      const active = state.sqFilter === it.id ? ' active' : '';
      return '<button class="chip' + active + '" type="button" data-filter="' + it.id + '">' + it.label + '</button>';
    }).join('');
  }

  function squareList() {
    return D.POSTS.filter(function (p) {
      if (state.sqFilter === 'all') return true;
      if (state.sqFilter === 'high') return p.rating >= 5;
      return p.canteenId === state.sqFilter;
    });
  }

  function postCardHTML(p) {
    const liked = !!state.liked[p.id];
    const dish = D.dishOf(p.dishId);
    const art = dish ? dish.art : 'rice';
    return (
      '<article class="post-card">' +
        '<div class="post-top">' +
          '<span class="avatar">' + p.avatar + '</span>' +
          '<div><div class="post-author">' + p.author + '</div>' +
          '<div class="post-time">' + canteenName(p.canteenId) + ' · ' + p.time + '</div></div>' +
          '<span class="post-time">' + D.starsHTML(p.rating) + '</span>' +
        '</div>' +
        '<div class="post-art">' + D.foodArt(art) + '</div>' +
        '<p class="post-note">' + p.note + '</p>' +
        '<div class="post-foot">' +
          '<span>¥' + p.price + '</span>' +
          '<span>' + (dish ? '#' + dish.tags.join(' #') : '') + '</span>' +
          '<button class="like-btn' + (liked ? ' liked' : '') + '" type="button" data-like="' + p.id + '">' +
            '<svg viewBox="0 0 24 24" fill="' + (liked ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-9.3A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7 3.7C19 15.6 12 20 12 20z"/></svg>' +
            '<span>' + (p.likes + (liked ? 1 : 0)) + '</span>' +
          '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderPosts() {
    const list = squareList();
    $('squareCount').textContent = list.length + ' 条新鲜干饭';
    if (!list.length) {
      $('postList').innerHTML = '<div class="paper-panel" style="text-align:center;padding:24px;"><p class="hint">这个点位还没有人发帖，等你来开张。</p></div>';
      return;
    }
    $('postList').innerHTML = list.map(postCardHTML).join('');
  }

  /* ---------------- 抽签 ---------------- */
  let spinTimer = null;
  let spinStop = null;

  function randomDish() {
    return D.DISHES[Math.floor(Math.random() * D.DISHES.length)];
  }

  function renderSlot(dish) {
    const c = D.canteenOf(dish.canteenId);
    $('slotArt').innerHTML = D.foodArt(dish.art);
    $('slotName').textContent = dish.name;
    $('slotSub').textContent = (c ? c.name : '') + ' · ¥' + dish.price;
  }

  function stopSpin() {
    if (spinTimer) {
      clearInterval(spinTimer);
      spinTimer = null;
    }
    if (spinStop) {
      clearTimeout(spinStop);
      spinStop = null;
    }
    $('slotBox').classList.remove('spinning');
  }

  function startSpin() {
    stopSpin();
    state.drawPick = null;
    $('drawGo').disabled = true;
    $('slotBox').classList.add('spinning');
    $('drawHint').textContent = '命运正在滚动，三秒决定午饭。';
    let tick = 0;
    spinTimer = setInterval(function () {
      const dish = randomDish();
      const c = D.canteenOf(dish.canteenId);
      $('slotName').textContent = dish.name;
      $('slotSub').textContent = c ? c.name : '';
      if (tick % 3 === 0) $('slotArt').innerHTML = D.foodArt(dish.art);
      tick++;
    }, 80);
    spinStop = setTimeout(function () {
      stopSpin();
      const dish = randomDish();
      state.drawPick = dish;
      renderSlot(dish);
      $('drawGo').disabled = false;
      $('drawHint').textContent = '抽到了！合不合口味，就看今天。';
    }, 1500);
  }

  function openDraw() {
    $('drawOverlay').classList.add('show');
    $('drawOverlay').setAttribute('aria-hidden', 'false');
    startSpin();
  }

  function closeDraw() {
    stopSpin();
    $('drawOverlay').classList.remove('show');
    $('drawOverlay').setAttribute('aria-hidden', 'true');
  }

  function bindDraw() {
    $('drawBtn').addEventListener('click', openDraw);
    $('drawAgain').addEventListener('click', startSpin);
    $('drawClose').addEventListener('click', closeDraw);
    $('drawOverlay').addEventListener('click', function (e) {
      if (e.target === $('drawOverlay')) closeDraw();
    });
    $('drawGo').addEventListener('click', function () {
      if (!state.drawPick) return;
      prefillForm(state.drawPick);
      closeDraw();
      switchTab('checkin', true);
      toast('已填好，补个评分就能贴');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDraw();
    });
  }

  /* ---------------- 视图切换 ---------------- */
  function switchTab(tab, silent) {
    state.tab = tab;
    const views = { home: 'view-home', checkin: 'view-checkin', data: 'view-data', square: 'view-square' };
    Object.keys(views).forEach(function (k) {
      $(views[k]).classList.toggle('active', k === tab);
    });
    const tabs = $('mTabs').querySelectorAll('.m-tab');
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab') === tab);
    }
    if (tab === 'home') {
      renderWeekStrip();
      renderRecords();
    }
    if (tab === 'data') renderData();
    if (tab === 'square') renderPosts();
    if (!silent) scrollTop();
  }

  /* ---------------- 初始化 ---------------- */
  function bindTabs() {
    $('mTabs').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });
  }

  function bindHomeFilters() {
    $('homeFilters').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-range]');
      if (!btn) return;
      state.range = btn.getAttribute('data-range');
      const chips = $('homeFilters').querySelectorAll('.chip');
      for (let i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i] === btn);
      renderRecords();
    });
  }

  function bindSquare() {
    $('sqFilters').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.sqFilter = btn.getAttribute('data-filter');
      renderSquareFilters();
      renderPosts();
    });
    $('postList').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-like]');
      if (!btn) return;
      const id = btn.getAttribute('data-like');
      state.liked[id] = !state.liked[id];
      renderPosts();
    });
  }

  function bindReset() {
    $('phone').querySelector('.m-mark').addEventListener('dblclick', function () {
      state.records = D.Store.reset();
      state.newId = null;
      renderWeekStrip();
      renderRecords();
      renderData();
      toast('示例手账已重置');
    });
  }

  function init() {
    renderWeekStrip();
    renderRecords();
    renderCanteenChips();
    renderDishes();
    renderStars();
    renderQueue();
    renderArtOptions();
    syncPrice();
    renderSquareFilters();
    renderPosts();
    bindCheckin();
    bindTabs();
    bindHomeFilters();
    bindSquare();
    bindDraw();
    bindReset();

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (state.tab === 'data') renderData();
      }, 160);
    });
  }

  init();
})();
