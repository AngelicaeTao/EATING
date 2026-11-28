/* ============================================================
   通大干饭图鉴 · 电脑端交互
   ============================================================ */
(function () {
  'use strict';

  const D = window.TDGF;
  const Charts = window.Charts;
  const A = window.App;
  const $ = function (id) {
    return document.getElementById(id);
  };

  let serverMode = false;
  let serverPosts = [];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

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

  const state = {
    view: 'dashboard',
    dataTab: 'trend',
    userSection: 'profile',
    authMode: 'login',
    filter: 'all',
    liked: {},
    modalPost: null
  };

  const DATA_TABS = [
    { id: 'trend', title: '全校打卡趋势', tag: '近 7 天 · 打卡人次' },
    { id: 'taste', title: '全校口味偏好', tag: '本周 · 标签占比' },
    { id: 'rank', title: '档口人气榜', tag: '本周 · 打卡人次' },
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
        '<span class="strip-delta ' + (k.todayDelta >= 0 ? 'up' : 'down') + '">' +
          (k.todayDelta >= 0 ? '↑ ' : '↓ ') + Math.abs(k.todayDelta) + '%</span>' +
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
    const items = [{ id: 'all', label: '全部' }, { id: 'mine', label: '我的帖子' }];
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
    return D.PostStore.all().filter(function (p) {
      if (state.filter === 'all') return true;
      if (state.filter === 'mine') return D.PostStore.isMine(p);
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
    const stall = p.stallName || (dish && dish.stall) || '';
    const art = p.art || (dish ? dish.art : 'rice');
    const mine = D.PostStore.isMine(p);
    const tagText = dish ? '#' + dish.tags.join(' #') : (p.dishName ? '#' + p.dishName : '');
    return (
      '<article class="post-card" data-post="' + p.id + '">' +
        '<div class="post-top">' +
          '<span class="avatar">' + p.avatar + '</span>' +
          '<div><div class="post-author">' + p.author + '</div>' +
          '<div class="post-time">' + (stall ? '<span class="stall-hl">' + esc(stall) + '</span> · ' : '') + canteenName(p.canteenId) + ' · ' + p.time + '</div></div>' +
          '<span class="post-time">' + D.starsHTML(p.rating) + '</span>' +
        '</div>' +
        '<div class="post-art">' + D.foodArt(art) + '</div>' +
        '<p class="post-note">' + esc(p.note) + '</p>' +
        '<div class="post-foot">' +
          '<span>¥' + p.price + '</span>' +
          '<span>' + esc(tagText) + '</span>' +
          likeButtonHTML(p) +
          (mine ? '<button class="post-del" type="button" data-del-post="' + p.id + '">删除</button>' : '') +
        '</div>' +
      '</article>'
    );
  }

  function renderPosts() {
    const list = filteredPosts();
    const authors = {};
    D.PostStore.all().forEach(function (p) {
      authors[p.author] = true;
    });
    $('circleCount').textContent = list.length + ' 条帖子 · ' + Object.keys(authors).length + ' 位干饭人';
    if (!list.length) {
      const empty = state.filter === 'mine'
        ? '你还没有上墙的帖子，打卡时打开「同步到广场」就会出现在这里。'
        : '这个点位还没有帖子，等你来开张。';
      $('postGrid').innerHTML = '<div class="paper-panel" style="grid-column:1/-1;text-align:center;padding:28px;"><p class="hint">' + empty + '</p></div>';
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
    const post = D.PostStore.all().filter(function (x) {
      return x.id === id;
    })[0];
    if (!post) return;
    state.modalPost = id;
    const dish = D.dishOf(post.dishId);
    const stall = post.stallName || (dish && dish.stall) || '';
    const mine = D.PostStore.isMine(post);
    const picked = [];
    for (let i = 0; i < 3; i++) {
      picked.push(COMMENTS[(D.POSTS.indexOf(post) + i * 2) % COMMENTS.length]);
    }
    const commentsHTML = post.comments > 0
      ? '<div class="modal-comments">' +
          '<div class="modal-comments-title">干饭人怎么说</div>' +
          picked.map(function (c) {
            return (
              '<div class="comment">' +
                '<span class="avatar">' + c.a + '</span>' +
                '<div><div class="comment-name">' + c.n + '</div><div class="comment-text">' + c.t + '</div></div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '<div class="modal-comments"><p class="hint">还没有人评论，等人来抄作业。</p></div>';
    $('modalBody').innerHTML =
      '<div class="modal-art">' + D.foodArt(post.art || (dish ? dish.art : 'rice')) + '</div>' +
      '<div class="modal-info">' +
        '<div class="modal-author">' +
          '<span class="avatar">' + post.avatar + '</span>' +
          '<div><div class="modal-author-name">' + post.author + '</div>' +
          '<div class="modal-author-sub">' + (stall ? '<span class="stall-hl">' + esc(stall) + '</span> · ' : '') + canteenName(post.canteenId) + ' · ' + post.time + '</div></div>' +
          '<span class="modal-stars">' + D.starsHTML(post.rating) + '</span>' +
        '</div>' +
        '<p class="modal-note">「' + esc(post.note) + '」</p>' +
        '<div class="modal-meta">' +
          '<span>档口：' + esc(stall || '未分档口') + '</span>' +
          '<span>菜品：' + esc(post.dishName || (dish ? dish.name : '—')) + '</span>' +
          '<span>实付：' + (post.price == null ? '未记' : '¥' + post.price) + '</span>' +
          '<span>标签：' + esc(dish ? '#' + dish.tags.join(' #') : (post.dishName ? '#' + post.dishName : '—')) + '</span>' +
          likeButtonHTML(post) +
          (mine ? '<button class="post-del" type="button" data-del-post="' + post.id + '">删除帖子</button>' : '') +
        '</div>' +
        commentsHTML +
      '</div>';

    $('postModal').classList.add('show');
    $('postModal').setAttribute('aria-hidden', 'false');
  }

  function closePost() {
    state.modalPost = null;
    $('postModal').classList.remove('show');
    $('postModal').setAttribute('aria-hidden', 'true');
  }

  /* ---------------- 我的 / 设置 ---------------- */
  function userSettingRow(key, title, sub, on) {
    return (
      '<div class="user-setting-row">' +
        '<div><strong>' + title + '</strong><span>' + sub + '</span></div>' +
        '<button class="switch' + (on ? ' on' : '') + '" type="button" data-setting="' + key + '" aria-pressed="' + (on ? 'true' : 'false') + '"><i></i></button>' +
      '</div>'
    );
  }

  function renderUserModal() {
    const loggedIn = !!(A && A.isLoggedIn());
    const overview = A ? A.overview() : D.computeStats(D.Store.read());
    const u = loggedIn
      ? { name: A.user().nickname || A.user().username, avatar: (A.user().nickname || A.user().username || '干').slice(0, 1), title: overview.title.name, no: '' }
      : { name: '未登录', avatar: '登', title: '游客', no: '' };
    const s = overview;
    const set = D.Settings.get();
    const section = state.userSection;

    const head =
      '<div class="user-modal-head">' +
        '<span class="avatar">' + u.avatar + '</span>' +
        '<div class="user-modal-id">' +
          '<h2>' + u.name + '</h2>' +
          '<p>' + (loggedIn ? '南通大学 · 云端干饭账号' : '游客模式 · 登录后同步手账') + '</p>' +
          '<span class="user-modal-tag">' + u.title + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="user-tabs">' +
        '<button class="user-tab' + (section === 'profile' ? ' active' : '') + '" type="button" data-user-tab="profile">' +
          (loggedIn ? '个人信息' : '登录 / 注册') + '</button>' +
        '<button class="user-tab' + (section === 'settings' ? ' active' : '') + '" type="button" data-user-tab="settings">设置</button>' +
      '</div>';

    let body = '';
    if (section === 'settings') {
      body =
        userSettingRow('notify', '消息提醒', '饭点到了叫你一声', set.notify) +
        userSettingRow('openCheckin', '公开我的打卡', '让饭搭子看到你在哪吃', set.openCheckin) +
        '<div class="user-actions">' +
          '<button class="btn btn-ghost user-danger" type="button" data-user-action="reset">清除本地示例数据</button>' +
          (loggedIn ? '<button class="btn btn-ghost" type="button" data-user-action="logout">退出登录</button>' : '') +
        '</div>' +
        '<p class="user-modal-note">设置会保存在本机，手机端与电脑端共用。</p>';
    } else if (!loggedIn) {
      const register = state.authMode === 'register';
      body =
        '<div class="user-auth">' +
          '<div class="user-tabs user-auth-tabs">' +
            '<button class="user-tab' + (register ? '' : ' active') + '" type="button" data-auth-mode="login">登录</button>' +
            '<button class="user-tab' + (register ? ' active' : '') + '" type="button" data-auth-mode="register">注册</button>' +
          '</div>' +
          '<form id="deskAuthForm" class="user-auth-form" data-mode="' + (register ? 'register' : 'login') + '">' +
            '<label>用户名<input id="deskAuthUser" type="text" maxlength="32" placeholder="3-32 位字母、数字或下划线" autocomplete="username"></label>' +
            '<label>密码<input id="deskAuthPass" type="password" maxlength="64" placeholder="至少 6 位" autocomplete="current-password"></label>' +
            (register ? '<label>昵称<input id="deskAuthNick" type="text" maxlength="32" placeholder="显示在广场上的名字"></label>' : '') +
            '<button class="btn btn-primary btn-block" type="submit">' + (register ? '注册并登录' : '登录') + '</button>' +
            '<p class="user-auth-error" id="deskAuthError"></p>' +
          '</form>' +
          '<p class="user-modal-note">账号与手机端通用；游客也可以先看全校数据，登录后这里会显示你的本周手账。</p>' +
        '</div>';
    } else {
      body =
        '<div class="user-stats">' +
          '<div class="user-stat"><strong>' + s.weekMeals + '</strong><span>本周打卡</span></div>' +
          '<div class="user-stat"><strong>¥' + s.weekSpend + '</strong><span>本周花费</span></div>' +
          '<div class="user-stat"><strong>' + s.streak + '</strong><span>连续天数</span></div>' +
        '</div>' +
        '<div class="user-info-list">' +
          '<div class="user-info-row"><span>昵称</span><span>' + u.name + '</span></div>' +
          '<div class="user-info-row"><span>账号</span><span>' + A.user().username + '</span></div>' +
          '<div class="user-info-row"><span>账号来源</span><span>云端账号 · 与服务端同步</span></div>' +
          '<div class="user-info-row"><span>已盖章食堂</span><span>' + s.stamped + ' / ' + s.canteenTotal + ' 个</span></div>' +
          '<div class="user-info-row"><span>探店足迹</span><span>' + s.visitedIds.length + ' / ' + s.totalPoints + ' 个点位</span></div>' +
        '</div>' +
        '<div class="user-actions"><button class="btn btn-ghost" type="button" data-user-action="logout">退出登录</button></div>' +
        '<p class="user-modal-note">当前账号已连接服务端，数据来自云端手账。</p>';
    }

    $('userBody').innerHTML = head + body;
  }

  function renderUserChip() {
    const chip = $('userChip');
    if (!chip) return;
    const avatar = chip.querySelector('.avatar');
    const name = chip.querySelector('.user-meta strong');
    const sub = chip.querySelector('.user-meta span:not(.hand)');
    if (A && A.isLoggedIn()) {
      const user = A.user();
      const nickname = user.nickname || user.username;
      if (avatar) avatar.textContent = nickname.slice(0, 1);
      if (name) name.textContent = nickname;
      if (sub) sub.textContent = A.overview().title.name;
    } else {
      if (avatar) avatar.textContent = '登';
      if (name) name.textContent = '登录';
      if (sub) sub.textContent = '游客 · 点击登录';
    }
  }

  async function submitDeskAuth(form) {
    const mode = form.dataset.mode;
    const username = $('deskAuthUser').value.trim();
    const password = $('deskAuthPass').value;
    const nicknameInput = $('deskAuthNick');
    const error = $('deskAuthError');
    error.textContent = '';
    if (!username || !password) {
      error.textContent = '请填写用户名和密码';
      return;
    }
    try {
      if (mode === 'register') {
        await A.register(username, password, nicknameInput ? nicknameInput.value.trim() : '');
      } else {
        await A.login(username, password);
      }
      const user = A.user();
      const nickname = user.nickname || user.username;
      D.USER.name = nickname;
      D.USER.avatar = nickname.slice(0, 1);
      D.USER.title = A.overview().title.name;
      serverPosts = A.posts().map(toDesktopPost);
      renderUserChip();
      renderDashboard();
      renderCircle();
      renderUserModal();
      toast(mode === 'register' ? '注册成功，已登录' : '登录成功');
    } catch (e) {
      error.textContent = e.message;
    }
  }

  function openUser(section) {
    state.userSection = section === 'settings' ? 'settings' : 'profile';
    renderUserModal();
    $('userModal').classList.add('show');
    $('userModal').setAttribute('aria-hidden', 'false');
    closeUserMenu();
  }

  function closeUser() {
    $('userModal').classList.remove('show');
    $('userModal').setAttribute('aria-hidden', 'true');
  }

  function toggleUserMenu(force) {
    const menu = $('userMenu');
    const open = typeof force === 'boolean' ? force : menu.hidden;
    menu.hidden = !open;
    $('userChip').setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function closeUserMenu() {
    toggleUserMenu(false);
  }

  function toggleLike(id) {
    state.liked[id] = !state.liked[id];
    renderPosts();
    if (state.modalPost) openPost(state.modalPost);
  }

  async function deletePost(id) {
    if (!window.confirm('删除这条帖子？')) return;
    if (serverMode && A) {
      const post = serverPosts.filter(function (p) { return p.id === id; })[0];
      try {
        await A.deleteMyPost(post);
        serverPosts = A.posts().map(toDesktopPost);
      } catch (e) {
        toast(e.message);
        return;
      }
    } else {
      D.PostStore.remove(id);
    }
    if (state.modalPost === id) closePost();
    renderPosts();
    renderRail();
    toast('帖子已删除');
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

    $('userChip').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleUserMenu();
    });

    $('userMenu').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-user]');
      if (!btn) return;
      const target = btn.getAttribute('data-user');
      if (target === 'about') {
        closeUserMenu();
        toast('通大干饭图鉴 · v0.1 · TRAE on Campus 参赛原型');
        return;
      }
      openUser(target);
    });

    document.querySelector('.spine-foot').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-user]');
      if (!btn) return;
      openUser(btn.getAttribute('data-user'));
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.user-wrap')) closeUserMenu();
    });

    $('userClose').addEventListener('click', closeUser);
    $('userModal').addEventListener('click', function (e) {
      if (e.target === $('userModal')) closeUser();
    });

    $('userBody').addEventListener('click', function (e) {
      const authModeBtn = e.target.closest('[data-auth-mode]');
      if (authModeBtn) {
        state.authMode = authModeBtn.getAttribute('data-auth-mode');
        renderUserModal();
        return;
      }
      const tab = e.target.closest('[data-user-tab]');
      if (tab) {
        state.userSection = tab.getAttribute('data-user-tab');
        renderUserModal();
        return;
      }
      const setBtn = e.target.closest('[data-setting]');
      if (setBtn) {
        const key = setBtn.getAttribute('data-setting');
        const cur = D.Settings.get();
        const patch = {};
        patch[key] = !cur[key];
        D.Settings.set(patch);
        renderUserModal();
        toast(key === 'notify' ? (patch[key] ? '消息提醒已开启' : '消息提醒已关闭') : (patch[key] ? '打卡已公开' : '打卡已设为仅自己可见'));
        return;
      }
      const actionBtn = e.target.closest('[data-user-action]');
      if (!actionBtn) return;
      const action = actionBtn.getAttribute('data-user-action');
      if (action === 'logout') {
        A.logout();
        serverPosts = A.posts().map(toDesktopPost);
        renderUserChip();
        renderDashboard();
        renderCircle();
        closeUser();
        toast('已退出登录');
        return;
      }
      if (action === 'reset') {
        if (A) {
          A.clearLocal();
        } else {
          D.Store.reset();
        }
        renderDashboard();
        renderCircle();
        renderUserModal();
        toast('本机手账已清除');
      }
    });

    $('userBody').addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'deskAuthForm') {
        e.preventDefault();
        submitDeskAuth(e.target);
      }
    });

    $('dFilters').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.filter = btn.getAttribute('data-filter');
      renderFilters();
      renderPosts();
    });

    $('postGrid').addEventListener('click', function (e) {
      const del = e.target.closest('[data-del-post]');
      if (del) {
        e.stopPropagation();
        deletePost(del.getAttribute('data-del-post'));
        return;
      }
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
      const del = e.target.closest('[data-del-post]');
      if (del) {
        deletePost(del.getAttribute('data-del-post'));
        return;
      }
      const like = e.target.closest('[data-like]');
      if (like) toggleLike(like.getAttribute('data-like'));
    });

    $('modalClose').addEventListener('click', closePost);
    $('postModal').addEventListener('click', function (e) {
      if (e.target === $('postModal')) closePost();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closePost();
        closeUser();
        closeUserMenu();
      }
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

  function toDesktopPost(post) {
    return {
      id: post.id,
      author: post.author,
      avatar: post.avatar,
      authorId: post.mine ? 'me' : 'other',
      mine: !!post.mine,
      dishId: post.dishId,
      dishName: post.dishName,
      stallName: post.stallName || '',
      art: post.art,
      rating: post.rating,
      price: post.price,
      note: post.note,
      likes: 0,
      comments: 0,
      time: post.time,
      ts: post.ts,
      canteenId: post.canteenId,
      remoteId: post.remoteId
    };
  }

  async function init() {
    if (A) {
      await A.ready;
      if (A.online()) {
        serverMode = true;
        const stats = await A.schoolStats();
        if (stats) {
          D.SchoolStats.get = function () { return stats; };
          const stallRank = Array.isArray(stats.stalls);
          const rankRows = stallRank ? stats.stalls : (stats.canteens || []);
          const rankTab = DATA_TABS.filter(function (tab) { return tab.id === 'rank'; })[0];
          rankTab.title = stallRank ? '档口人气榜' : '食堂人气榜';
          D.schoolRankRows = function () {
            let max = 1;
            rankRows.forEach(function (row) {
              if (row.checkins > max) max = row.checkins;
            });
            return rankRows.slice()
              .sort(function (a, b) { return b.checkins - a.checkins; })
              .map(function (row) {
                return {
                  name: row.name,
                  sub: row.canteen || '',
                  short: row.name,
                  n: row.checkins,
                  avgRating: row.rating,
                  avgPrice: row.price,
                  score: row.checkins,
                  pct: Math.round((row.checkins / max) * 100)
                };
              });
          };
        }
        serverPosts = A.posts().map(toDesktopPost);
        D.PostStore.all = function () { return serverPosts; };
        D.PostStore.isMine = function (post) { return !!(post && post.mine); };
        if (A.isLoggedIn()) {
          D.USER.name = A.user().nickname || A.user().username;
          D.USER.avatar = D.USER.name.slice(0, 1);
          D.USER.title = A.overview().title.name;
        }
      }
    }
    renderUserChip();
    renderDashboard();
    renderCircle();
    bindEvents();
  }

  init();
})();
