/* ============================================================
   通大干饭图鉴 · 电脑端交互
   ============================================================ */
(function () {
  'use strict';

  const D = window.TDGF;
  const Charts = window.Charts;
  const $ = function (id) {
    return document.getElementById(id);
  };

  const state = {
    view: 'dashboard',
    dataTab: 'trend',
    filter: 'all',
    liked: {},
    modalPost: null
  };

  const DATA_TABS = [
    { id: 'trend', title: '全校打卡趋势', tag: '近 7 天 · 打卡人次' },
    { id: 'taste', title: '全校口味偏好', tag: '本周 · 标签占比' },
    { id: 'rank', title: '食堂人气榜', tag: '本周 · 打卡人次' },
    { id: 'heat', title: '饭点热力', tag: '按周平均 · 打卡人次' }
  ];

  function fmtNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function canteenName(id) {
    const c = D.canteenOf(id);
    return c ? c.name : '未知点位';
  }

  /* ---------------- 顶部日期 ---------------- */
  function renderHeadDate() {
    const now = new Date();
    const S = D.SchoolStats.get();
    const week = D.weekLabel[now.getDay()];
    $('headDate').innerHTML =
      '<strong>' +
      now.getFullYear() + '.' + (now.getMonth() + 1) + '.' + now.getDate() + ' · ' + week +
      '</strong>全校数据 · ' + S.updatedAt + ' 更新';
  }

  /* ---------------- 全校数据总览 ---------------- */
  function renderSchoolStrip() {
    const k = D.SchoolStats.get().kpi;
    $('dSchoolKpi').innerHTML =
      '<div class="strip-item">' +
        '<span class="strip-label">今日全校打卡</span>' +
        '<strong class="strip-value">' + fmtNum(k.todayCheckins) + '<small>人次</small></strong>' +
        '<span class="strip-delta up">↑ ' + k.todayDelta + '%</span>' +
      '</div>' +
      '<div class="strip-item">' +
        '<span class="strip-label">本周活跃干饭人</span>' +
        '<strong class="strip-value">' + fmtNum(k.activeUsers) + '<small>人</small></strong>' +
      '</div>' +
      '<div class="strip-item">' +
        '<span class="strip-label">人均单餐</span>' +
        '<strong class="strip-value">¥' + k.avgPrice + '</strong>' +
      '</div>' +
      '<div class="strip-item">' +
        '<span class="strip-label">覆盖食堂</span>' +
        '<strong class="strip-value">' + k.canteenCount + '<small>个</small></strong>' +
      '</div>';
  }

  function renderDataPanel() {
    const S = D.SchoolStats.get();
    const meta = DATA_TABS.filter(function (t) {
      return t.id === state.dataTab;
    })[0] || DATA_TABS[0];
    $('dataTitle').textContent = meta.title;
    $('dataTag').textContent = meta.tag;

    const canvas = $('dataCanvas');
    canvas.classList.remove('rank-list');
    canvas.classList.remove('is-heat');
    canvas.innerHTML = '';

    if (state.dataTab === 'taste') {
      Charts.radar(canvas, S.taste);
    } else if (state.dataTab === 'rank') {
      Charts.rank(canvas, D.schoolRankRows(), 7);
    } else if (state.dataTab === 'heat') {
      canvas.classList.add('is-heat');
      Charts.heat(canvas, S.heat.days, S.heat.slots, S.heat.values);
    } else {
      Charts.trend(canvas, S.trend);
    }
  }

  function renderDashboard() {
    renderHeadDate();
    renderSchoolStrip();
    renderDataPanel();
  }

  const COMMENTS = [
    { a: '饭', n: '饭团子', t: '这家我也常去，窗口阿姨手不抖。' },
    { a: '干', n: '干饭观察员', t: '记下了，明天中午就去排。' },
    { a: '舍', n: '隔壁宿舍', t: '晚上组队吗？我带纸巾。' },
    { a: '南', n: '南区干饭王', t: '这个价格在全校都算能打。' },
    { a: '猫', n: '干饭猫', t: '看到图就饿了，赔钱。' },
    { a: '周', n: '周周', t: '上次去晚了没吃到，耿耿于怀。' }
  ];

  /* ---------------- 干饭圈子 ---------------- */
  function renderFilters() {
    const items = [{ id: 'all', label: '全部' }];
    D.CANTEENS.forEach(function (c) {
      items.push({ id: c.id, label: c.name });
    });
    items.push({ id: 'high', label: '高分 4.5+' });
    $('dFilters').innerHTML = items.map(function (it) {
      const active = state.filter === it.id ? ' active' : '';
      return '<button class="chip' + active + '" type="button" data-filter="' + it.id + '">' + it.label + '</button>';
    }).join('');
  }

  function filteredPosts() {
    return D.POSTS.filter(function (p) {
      if (state.filter === 'all') return true;
      if (state.filter === 'high') return p.rating >= 5;
      return p.canteenId === state.filter;
    });
  }

  function likeButtonHTML(p, extraClass) {
    const liked = !!state.liked[p.id];
    return (
      '<button class="like-btn' + (liked ? ' liked' : '') + (extraClass ? ' ' + extraClass : '') + '" type="button" data-like="' + p.id + '">' +
        '<svg viewBox="0 0 24 24" fill="' + (liked ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-9.3A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7 3.7C19 15.6 12 20 12 20z"/></svg>' +
        '<span>' + (p.likes + (liked ? 1 : 0)) + '</span>' +
      '</button>'
    );
  }

  function postCardHTML(p) {
    const dish = D.dishOf(p.dishId);
    const art = dish ? dish.art : 'rice';
    return (
      '<article class="post-card" data-post="' + p.id + '">' +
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
          likeButtonHTML(p) +
        '</div>' +
      '</article>'
    );
  }

  function renderPosts() {
    const list = filteredPosts();
    $('circleCount').textContent = list.length + ' 条帖子 · ' + D.POSTS.length + ' 位干饭人';
    if (!list.length) {
      $('postGrid').innerHTML = '<div class="paper-panel" style="grid-column:1/-1;text-align:center;padding:28px;"><p class="hint">这个点位还没有帖子，等你来开张。</p></div>';
      return;
    }
    $('postGrid').innerHTML = list.map(postCardHTML).join('');
  }

  function renderRail() {
    const hot = D.hotDishes();
    $('hotDishes').innerHTML = hot.map(function (h, i) {
      return (
        '<li class="hot-item">' +
          '<span class="hot-no">' + (i + 1) + '</span>' +
          '<div><div class="hot-name">' + h.name + '</div>' +
          '<div class="hot-sub">' + (h.canteen ? h.canteen.name : '') + ' · ' + h.count + ' 人推荐</div></div>' +
          '<span class="hot-likes">赞 ' + h.likes + '</span>' +
        '</li>'
      );
    }).join('');

    const users = D.activeUsers();
    $('activeUsers').innerHTML = users.map(function (u) {
      return (
        '<div class="active-item">' +
          '<span class="avatar">' + u.avatar + '</span>' +
          '<div><div class="active-name">' + u.author + '</div>' +
          '<div class="active-sub">' + u.posts + ' 篇帖子</div></div>' +
          '<span class="active-likes">获赞 ' + u.likes + '</span>' +
        '</div>'
      );
    }).join('');
  }

  function renderCircle() {
    renderFilters();
    renderPosts();
    renderRail();
    renderHeadDate();
  }

  /* ---------------- 帖子详情 ---------------- */
  function openPost(id) {
    const post = D.POSTS.filter(function (x) {
      return x.id === id;
    })[0];
    if (!post) return;
    state.modalPost = id;
    const dish = D.dishOf(post.dishId);
    const picked = [];
    for (let i = 0; i < 3; i++) {
      picked.push(COMMENTS[(D.POSTS.indexOf(post) + i * 2) % COMMENTS.length]);
    }
    $('modalBody').innerHTML =
      '<div class="modal-art">' + D.foodArt(dish ? dish.art : 'rice') + '</div>' +
      '<div class="modal-info">' +
        '<div class="modal-author">' +
          '<span class="avatar">' + post.avatar + '</span>' +
          '<div><div class="modal-author-name">' + post.author + '</div>' +
          '<div class="modal-author-sub">' + canteenName(post.canteenId) + ' · ' + post.time + '</div></div>' +
          '<span class="modal-stars">' + D.starsHTML(post.rating) + '</span>' +
        '</div>' +
        '<p class="modal-note">「' + post.note + '」</p>' +
        '<div class="modal-meta">' +
          '<span>菜品：' + (dish ? dish.name : '—') + '</span>' +
          '<span>实付：¥' + post.price + '</span>' +
          '<span>标签：' + (dish ? '#' + dish.tags.join(' #') : '—') + '</span>' +
          likeButtonHTML(post) +
        '</div>' +
        '<div class="modal-comments">' +
          '<div class="modal-comments-title">干饭人怎么说</div>' +
          picked.map(function (c) {
            return (
              '<div class="comment">' +
                '<span class="avatar">' + c.a + '</span>' +
                '<div><div class="comment-name">' + c.n + '</div><div class="comment-text">' + c.t + '</div></div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    $('postModal').classList.add('show');
    $('postModal').setAttribute('aria-hidden', 'false');
  }

  function closePost() {
    state.modalPost = null;
    $('postModal').classList.remove('show');
    $('postModal').setAttribute('aria-hidden', 'true');
  }

  function toggleLike(id) {
    state.liked[id] = !state.liked[id];
    renderPosts();
    if (state.modalPost) openPost(state.modalPost);
  }

  /* ---------------- 视图切换 ---------------- */
  function switchView(view) {
    state.view = view;
    $('dview-dashboard').classList.toggle('active', view === 'dashboard');
    $('dview-circle').classList.toggle('active', view === 'circle');
    const items = document.querySelectorAll('.spine-item');
    for (let i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', items[i].getAttribute('data-view') === view);
    }
    if (view === 'dashboard') renderDashboard();
    if (view === 'circle') renderCircle();
  }

  /* ---------------- 事件 ---------------- */
  function bindEvents() {
    document.querySelector('.spine-nav').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      switchView(btn.getAttribute('data-view'));
    });

    $('dFilters').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.filter = btn.getAttribute('data-filter');
      renderFilters();
      renderPosts();
    });

    $('postGrid').addEventListener('click', function (e) {
      const like = e.target.closest('[data-like]');
      if (like) {
        e.stopPropagation();
        toggleLike(like.getAttribute('data-like'));
        return;
      }
      const card = e.target.closest('[data-post]');
      if (card) openPost(card.getAttribute('data-post'));
    });

    $('modalBody').addEventListener('click', function (e) {
      const like = e.target.closest('[data-like]');
      if (like) toggleLike(like.getAttribute('data-like'));
    });

    $('modalClose').addEventListener('click', closePost);
    $('postModal').addEventListener('click', function (e) {
      if (e.target === $('postModal')) closePost();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closePost();
    });

    $('dataTabs').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      state.dataTab = btn.getAttribute('data-tab');
      const tabs = $('dataTabs').querySelectorAll('.data-tab');
      for (let i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle('active', tabs[i] === btn);
      }
      renderDataPanel();
    });

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (state.view === 'dashboard') {
          renderDataPanel();
        }
      }, 160);
    });
  }

  function init() {
    renderDashboard();
    renderCircle();
    bindEvents();
  }

  init();
})();
