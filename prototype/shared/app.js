/* ============================================================
   通大干饭图鉴 · 数据适配层
   - 有服务端时走 /api/*，不可达时回退到 shared/data.js 的离线 mock
   - 游客打卡保存在本地，登录后自动补传
   ============================================================ */
(function (global) {
  'use strict';

  const D = global.TDGF;
  if (!D) return;

  const API_BASE = (global.TDGF_API_BASE || readRaw('tdgf.api.base') || 'http://localhost:8090').replace(/\/$/, '');
  const TOKEN_KEY = 'tdgf.token.v1';
  const USER_KEY = 'tdgf.user.v1';
  const LOCAL_KEY = 'tdgf.records.v2';
  const PENDING_KEY = 'tdgf.pending.v2';
  const POSTS_KEY = 'tdgf.posts.v2';

  const MOCK_CANTEENS = D.CANTEENS.map(function (c) {
    return Object.assign({}, c);
  });
  const MOCK_DISHES = D.DISHES.map(function (d) {
    return Object.assign({}, d);
  });
  const MOCK_POSTS = (D.POSTS || []).map(function (p) {
    return Object.assign({}, p);
  });

  let mode = 'mock';
  let online = false;
  let token = readRaw(TOKEN_KEY);
  let user = readJSON(USER_KEY, null);
  let records = readJSON(LOCAL_KEY, []);
  let pending = readJSON(PENDING_KEY, []);
  let posts = [];
  let personalSummary = null;

  /* ---------------- 存储 ---------------- */
  function readRaw(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function writeRaw(key, value) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, value);
    } catch (e) {
      /* file:// 或隐私模式下忽略 */
    }
  }

  function removeRaw(key) {
    try {
      if (global.localStorage) global.localStorage.removeItem(key);
    } catch (e) {
      /* ignore */
    }
  }

  function readJSON(key, fallback) {
    try {
      const raw = readRaw(key);
      if (!raw) return fallback;
      const value = JSON.parse(raw);
      return value == null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    writeRaw(key, JSON.stringify(value));
  }

  /* ---------------- 请求 ---------------- */
  async function api(path, options) {
    const opts = options || {};
    const headers = Object.assign({}, opts.headers || {});
    if (token) headers.Authorization = 'Bearer ' + token;
    let body = opts.body;
    if (body && !(body instanceof global.FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(function () { controller.abort(); }, opts.timeout || 7000) : null;
    let response;
    try {
      response = await fetch(API_BASE + path, {
        method: opts.method || 'GET',
        headers: headers,
        body: body,
        signal: controller ? controller.signal : undefined
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
    let payload = null;
    try {
      payload = await response.json();
    } catch (e) {
      payload = null;
    }
    if (!response.ok || !payload || payload.code !== 0) {
      const message = payload && payload.message ? payload.message : '请求失败（' + response.status + '）';
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }
    return payload.data;
  }

  /* ---------------- 菜品标签 / 插画 ---------------- */
  function deriveTags(text) {
    const value = text || '';
    const tags = [];
    if (/辣|麻|川|湘|椒/.test(value)) tags.push('辣');
    if (/甜|糖|奶|果|蜜/.test(value)) tags.push('甜');
    if (/咸|酱|卤|腌/.test(value)) tags.push('咸');
    if (/油|炸|煎|酥|脆|烤/.test(value)) tags.push('油');
    if (/清|淡|汤|鲜|蒸|煮|粥/.test(value)) tags.push('清淡');
    if (!tags.length) tags.push('咸');
    return tags;
  }

  function artFor(name, flavor) {
    const text = (name || '') + (flavor || '');
    if (/奶茶|饮|茶|果捞|酸奶|奶昔|咖啡/.test(text)) return 'milk';
    if (/鱼/.test(text)) return 'fish';
    if (/汤|粥|煲/.test(text)) return 'soup';
    if (/包|饺|馄饨|烧麦|生煎/.test(text)) return 'dumpling';
    if (/面|粉|米线|拉面|拌面|凉皮/.test(text)) return 'noodle';
    if (/煎饼|饼|馍|肉夹馍|包子/.test(text)) return 'pancake';
    if (/串|烤|炸|鸡排|年糕/.test(text)) return 'skewer';
    if (/饭|堡|盖浇|炒饭|套餐/.test(text)) return 'rice';
    return 'wok';
  }

  /* ---------------- 目录 ---------------- */
  function mapCanteen(c) {
    const name = c.name || '';
    return {
      id: String(c.id),
      remoteId: c.id,
      name: name,
      short: name.replace(/食堂|餐厅/g, '') || name,
      area: c.location || '',
      type: 'canteen',
      walk: ''
    };
  }

  function mapDish(d) {
    return {
      id: String(d.id),
      remoteId: d.id,
      canteenId: String(d.canteenId),
      name: d.name,
      price: d.price == null ? null : Number(d.price),
      referencePrice: d.referencePrice || '',
      stall: d.stall || '',
      floor: d.floor || '',
      campus: d.campus || '',
      flavor: d.flavor || '',
      recommendation: d.recommendation || '',
      tags: deriveTags(d.flavor),
      art: artFor(d.name, d.flavor)
    };
  }

  function replaceList(target, list) {
    target.length = 0;
    list.forEach(function (item) {
      target.push(item);
    });
  }

  async function loadCatalog() {
    try {
      const canteenList = await api('/api/canteens', { timeout: 2600 });
      const dishList = [];
      for (let page = 0; page < 30; page++) {
        const result = await api('/api/dishes?size=100&page=' + page, { timeout: 4000 });
        (result.records || []).forEach(function (dish) {
          dishList.push(dish);
        });
        if ((page + 1) * 100 >= (result.total || 0)) break;
      }
      online = true;
      mode = 'server';
      replaceList(D.CANTEENS, canteenList.map(mapCanteen));
      replaceList(D.DISHES, dishList.map(mapDish));
    } catch (e) {
      online = false;
      mode = 'mock';
      replaceList(D.CANTEENS, MOCK_CANTEENS.map(function (c) { return Object.assign({}, c); }));
      replaceList(D.DISHES, MOCK_DISHES.map(function (d) { return Object.assign({}, d); }));
    }
  }

  /* ---------------- 映射 ---------------- */
  function mapCheckin(c) {
    const dish = D.DISHES.filter(function (d) { return String(d.id) === String(c.dishId); })[0];
    return {
      id: 's' + c.id,
      remoteId: c.id,
      ts: c.createdAt,
      canteenId: String(c.canteenId),
      stallName: (dish && dish.stall) || '',
      dishId: String(c.dishId),
      dishName: c.dishName,
      price: c.paidPrice == null ? null : Number(c.paidPrice),
      rating: c.rating,
      queue: c.queueMinutes == null ? null : c.queueMinutes,
      note: c.content || '',
      photoUrl: absoluteUrl(c.photoUrl),
      art: artFor(c.dishName),
      synced: !!c.syncedToPost,
      author: c.nickname || ''
    };
  }

  function mapPost(p) {
    const c = p.checkin || {};
    const nickname = c.nickname || '干饭人';
    const dish = c.dishId != null ? D.DISHES.filter(function (d) { return String(d.id) === String(c.dishId); })[0] : null;
    return {
      id: 'p' + p.id,
      remoteId: p.id,
      author: nickname,
      avatar: nickname.slice(0, 1),
      stallName: (dish && dish.stall) || '',
      dishId: c.dishId == null ? null : String(c.dishId),
      dishName: c.dishName || '一餐',
      rating: c.rating || 0,
      price: c.paidPrice == null ? null : Number(c.paidPrice),
      queue: c.queueMinutes == null ? null : c.queueMinutes,
      note: c.content || '这一餐，值得记一笔。',
      photoUrl: absoluteUrl(c.photoUrl),
      canteenId: c.canteenId == null ? null : String(c.canteenId),
      canteenName: c.canteenName || '',
      time: D.fmtStamp(p.createdAt),
      ts: p.createdAt,
      mine: !!(user && c.userId === user.id),
      art: artFor(c.dishName),
      tags: deriveTags(c.content)
    };
  }

  /* ---------------- 用户 ---------------- */
  function persistAuth() {
    if (token) writeRaw(TOKEN_KEY, token);
    else removeRaw(TOKEN_KEY);
    if (user) writeJSON(USER_KEY, user);
    else removeRaw(USER_KEY);
  }

  async function login(username, password) {
    const data = await api('/api/auth/login', { method: 'POST', body: { username: username, password: password } });
    token = data.token;
    user = data.user;
    persistAuth();
    await refreshAll();
    return user;
  }

  async function register(username, password, nickname) {
    await api('/api/auth/register', {
      method: 'POST',
      body: { username: username, password: password, nickname: nickname || username }
    });
    return login(username, password);
  }

  function logout() {
    token = null;
    user = null;
    personalSummary = null;
    persistAuth();
    records = readJSON(LOCAL_KEY, []);
    posts = buildLocalPosts();
  }

  function absoluteUrl(url) {
    if (!url) return '';
    return /^(https?:|data:|blob:)/.test(url) ? url : API_BASE + url;
  }

  async function uploadPhoto(file) {
    const form = new FormData();
    form.append('file', file);
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch(API_BASE + '/api/uploads/photos', {
      method: 'POST',
      headers: headers,
      body: form
    });
    let payload = null;
    try { payload = await response.json(); } catch (e) { payload = null; }
    if (!response.ok || !payload || payload.code !== 0) {
      throw new Error(payload && payload.message ? payload.message : '图片上传失败');
    }
    return absoluteUrl(payload.data && payload.data.url);
  }

  /* ---------------- 打卡记录 ---------------- */
  function saveLocalRecords() {
    writeJSON(LOCAL_KEY, records.filter(function (r) {
      return !r.remoteId;
    }));
  }

  function savePending() {
    writeJSON(PENDING_KEY, pending);
  }

  function addPending(rec) {
    pending.push({
      localId: rec.id,
      canteenId: rec.canteenId,
      canteenName: rec.canteenName || '',
      stall: rec.stall || rec.stallName || '',
      stallName: rec.stallName || '',
      dishName: rec.dishName,
      price: rec.price,
      rating: rec.rating,
      queue: rec.queue,
      note: rec.note,
      photoUrl: rec.photoUrl || '',
      ts: rec.ts,
      art: rec.art,
      tags: rec.tags || []
    });
    savePending();
  }

  async function loadRecords() {
    if (online && user) {
      try {
        const page = await api('/api/checkins/mine?size=100&page=0');
        const serverRecords = (page.records || []).map(mapCheckin);
        try {
          personalSummary = await api('/api/checkins/mine/summary');
        } catch (e) {
          personalSummary = null;
        }
        const extra = pending.map(function (item) {
          return Object.assign({}, item, { id: item.localId, pending: true });
        });
        records = serverRecords.concat(extra);
        return records;
      } catch (e) {
        /* 网络故障时退回本地 */
      }
    }
    personalSummary = null;
    records = readJSON(LOCAL_KEY, []);
    return records;
  }

  async function resolveDish(input) {
    const canteen = D.CANTEENS.filter(function (c) { return c.id === String(input.canteenId); })[0];
    if (!canteen) throw new Error('请选择一个食堂');
    if (input.dishId) {
      const existing = D.DISHES.filter(function (d) { return d.id === String(input.dishId); })[0];
      if (existing && existing.remoteId) return existing;
    }
    const name = String(input.dishName || '').trim();
    const matched = D.DISHES.filter(function (d) {
      return d.canteenId === canteen.id && d.name === name;
    })[0];
    if (matched && matched.remoteId) return matched;
    const created = await api('/api/dishes', {
      method: 'POST',
      body: {
        canteenId: canteen.remoteId,
        name: name,
        stall: input.stall || '',
        flavor: input.flavor || null
      }
    });
    const mapped = mapDish(created);
    D.DISHES.push(mapped);
    return mapped;
  }

  async function addCheckin(input) {
    const canteen = D.CANTEENS.filter(function (c) { return c.id === String(input.canteenId); })[0];
    const now = new Date();
    const rec = {
      id: 'l' + now.getTime(),
      ts: now.toISOString(),
      canteenId: String(input.canteenId),
      canteenName: canteen ? canteen.name : '',
      stall: input.stall || '',
      stallName: input.stall || '',
      dishId: input.dishId ? String(input.dishId) : null,
      dishName: String(input.dishName || '').trim(),
      price: input.price == null || input.price === '' ? null : Number(input.price),
      rating: Number(input.rating) || 0,
      queue: input.queue == null || input.queue === '' ? null : Number(input.queue),
      note: String(input.note || '').trim(),
      photoUrl: input.photoUrl || '',
      art: input.art || artFor(input.dishName),
      tags: deriveTags((input.flavor || '') + ' ' + (input.dishName || '')),
      synced: false,
      pending: false
    };

    if (online && user) {
      try {
        const dish = await resolveDish(rec);
        rec.tags = dish.tags || rec.tags;
        rec.stallName = dish.stall || rec.stallName;
        const created = await api('/api/checkins', {
          method: 'POST',
          body: {
            dishId: dish.remoteId,
            rating: rec.rating,
            paidPrice: rec.price,
            queueMinutes: rec.queue,
            content: rec.note || null,
            tasteTags: (dish.tags || []).slice(0, 5),
            photoUrl: rec.photoUrl || null,
            syncPost: !!input.syncPost
          }
        });
        const mapped = mapCheckin(created);
        records.unshift(mapped);
        if (input.syncPost) await loadPosts();
        return { record: mapped, queued: false };
      } catch (e) {
        rec.pending = true;
        rec.queued = true;
        rec.error = e.message;
      }
    } else if (online && !user) {
      rec.pending = true;
      rec.queued = true;
    }
    records.unshift(rec);
    saveLocalRecords();
    if (rec.pending) addPending(rec);
    return { record: rec, queued: !!rec.queued };
  }

  async function shareCheckin(record) {
    if (!record || !record.remoteId) throw new Error('这条记录还在本机，登录后会自动补传');
    await api('/api/checkins/' + record.remoteId + '/post', { method: 'POST' });
    await loadRecords();
    await loadPosts();
    return true;
  }

  async function flushPending() {
    if (!online || !user || !pending.length) return 0;
    let synced = 0;
    const remain = [];
    for (const item of pending) {
      try {
        const canteen = D.CANTEENS.filter(function (c) {
          return c.id === String(item.canteenId) || c.name === item.canteenName;
        })[0];
        if (!canteen) {
          remain.push(item);
          continue;
        }
        const dish = await resolveDish({
          canteenId: canteen.id,
          dishName: item.dishName,
          price: item.price,
          stall: item.stall || ''
        });
        await api('/api/checkins', {
          method: 'POST',
          body: {
            dishId: dish.remoteId,
            rating: item.rating,
            paidPrice: item.price,
            queueMinutes: item.queue,
            content: item.note || null,
            tasteTags: (dish.tags || item.tags || []).slice(0, 5),
            photoUrl: item.photoUrl || null,
            syncPost: false
          }
        });
        synced++;
      } catch (e) {
        remain.push(item);
      }
    }
    pending = remain;
    savePending();
    saveLocalRecords();
    if (synced) await loadRecords();
    return synced;
  }

  function removeLocal(id) {
    records = records.filter(function (r) {
      return r.id !== id;
    });
    pending = pending.filter(function (p) {
      return p.localId !== id;
    });
    savePending();
    saveLocalRecords();
    return records;
  }

  async function deleteCheckin(rec) {
    if (!rec) return;
    if (rec.remoteId && online && user) {
      await api('/api/checkins/' + rec.remoteId, { method: 'DELETE' });
    }
    removeLocal(rec.id);
    if (online && user) await loadRecords();
  }

  async function deleteMyPost(post) {
    if (!post) return;
    if (post.remoteId && online && user) {
      await api('/api/posts/' + post.remoteId, { method: 'DELETE' });
    }
    await loadPosts();
  }

  async function schoolStats() {
    if (!online) return null;
    try {
      return await api('/api/school/stats');
    } catch (e) {
      return null;
    }
  }

  /* ---------------- 广场 ---------------- */
  function buildLocalPosts() {
    const mine = readJSON(POSTS_KEY, []).map(function (p) {
      return Object.assign({}, p, { mine: true });
    });
    return mine.concat(MOCK_POSTS);
  }

  async function loadPosts() {
    if (online) {
      try {
        const page = await api('/api/posts?size=100&page=0');
        posts = (page.records || []).map(mapPost);
        return posts;
      } catch (e) {
        /* 退回本地 */
      }
    }
    posts = buildLocalPosts();
    return posts;
  }

  /* ---------------- 图鉴 ---------------- */
  function litDishSet() {
    const set = {};
    if (personalSummary && personalSummary.litDishIds) {
      personalSummary.litDishIds.forEach(function (id) {
        set[String(id)] = true;
      });
    }
    records.forEach(function (r) {
      if (r.dishId) set[String(r.dishId)] = true;
    });
    return set;
  }

  function collection() {
    const lit = litDishSet();
    return D.CANTEENS.map(function (canteen) {
      const canteenDishes = D.DISHES.filter(function (d) {
        return d.canteenId === canteen.id;
      });
      const stalls = [];
      const stallIndex = {};
      canteenDishes.forEach(function (dish) {
        const key = dish.stall || '未分档口';
        if (!stallIndex[key]) {
          stallIndex[key] = { name: key, dishes: [] };
          stalls.push(stallIndex[key]);
        }
        stallIndex[key].dishes.push({ dish: dish, lit: !!lit[dish.id] });
      });
      const lights = canteenDishes.filter(function (d) {
        return !!lit[d.id];
      }).length;
      const total = canteenDishes.length;
      const need = total ? Math.ceil(total * 0.8) : 0;
      return {
        canteen: canteen,
        total: total,
        lit: lights,
        need: need,
        rate: total ? lights / total : 0,
        stamp: lights > 0,
        graduated: total > 0 && lights >= need,
        stalls: stalls
      };
    });
  }

  function titleFor(stamped) {
    if (stamped >= 7) return { name: '干饭图鉴毕业生', next: null, nextLabel: '已收集全部食堂' };
    if (stamped >= 5) return { name: '食堂常客', next: 7, nextLabel: '再盖章 2 个食堂毕业' };
    if (stamped >= 3) return { name: '干饭熟练工', next: 5, nextLabel: '再盖章 ' + (5 - stamped) + ' 个食堂升级' };
    if (stamped >= 1) return { name: '初尝图鉴', next: 3, nextLabel: '再盖章 ' + (3 - stamped) + ' 个食堂升级' };
    return { name: '新来的干饭人', next: 1, nextLabel: '盖章 1 个食堂开启图鉴' };
  }

  function overview() {
    const stats = D.computeStats(records);
    if (personalSummary) {
      stats.weekMeals = personalSummary.weekCheckins;
      stats.weekSpend = Math.round(personalSummary.weekSpend);
      stats.avgPrice = Math.round(personalSummary.averagePaidPrice || 0);
      stats.streak = personalSummary.streak;
      stats.visitedIds = (personalSummary.visitedCanteenIds || []).map(String);
      if (personalSummary.weekTrend) {
        stats.trend = personalSummary.weekTrend.map(function (point) {
          return { key: point.date, label: shortLabel(point.date), value: Math.round(point.amount) };
        });
      }
    }
    const col = collection();
    const stamped = col.filter(function (c) { return c.stamp; }).length;
    const graduated = col.filter(function (c) { return c.graduated; }).length;
    const dishTotal = col.reduce(function (sum, c) { return sum + c.total; }, 0);
    const dishLit = col.reduce(function (sum, c) { return sum + c.lit; }, 0);
    return Object.assign({}, stats, {
      totalCheckins: personalSummary ? personalSummary.totalCheckins : records.length,
      title: titleFor(stamped),
      stamped: stamped,
      graduated: graduated,
      canteenTotal: col.length,
      dishTotal: dishTotal,
      dishLit: dishLit,
      progress: dishTotal ? Math.round((dishLit / dishTotal) * 100) : 0
    });
  }

  function shortLabel(date) {
    const parts = String(date || '').split('-');
    return parts.length === 3 ? Number(parts[1]) + '/' + Number(parts[2]) : date;
  }

  /* ---------------- 本地示例 / 清空 ---------------- */
  function fillSample() {
    const pool = MOCK_DISHES;
    const notes = [
      '手擀面筋道，汤头爽口。',
      '麻辣烫麻酱给得足，微辣刚好。',
      '瓦香鸡年糕吸汁，排队也值。',
      '小笼包皮薄汤多，早餐首选。',
      '水果捞加椰奶，饭后解腻。'
    ];
    const generated = [];
    for (let i = 0; i < 12; i++) {
      const dish = pool[i % pool.length];
      const canteen = D.CANTEENS.filter(function (c) { return c.id === dish.canteenId; })[0] ||
        D.CANTEENS[i % Math.max(1, D.CANTEENS.length)];
      if (!canteen) break;
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(i % 2 ? 18 : 12, (i * 13) % 60, 0, 0);
      generated.push({
        id: 'sample-' + i,
        ts: date.toISOString(),
        canteenId: canteen.id,
        canteenName: canteen.name,
        stallName: dish.canteenId === canteen.id ? (dish.stall || '') : '',
        dishId: dish.canteenId === canteen.id ? dish.id : null,
        dishName: dish.name,
        price: dish.price,
        rating: 3 + (i % 3),
        queue: [0, 5, 10, 20][i % 4],
        note: notes[i % notes.length],
        art: dish.art,
        tags: dish.tags || deriveTags(dish.name),
        synced: false
      });
    }
    records = generated;
    pending = [];
    savePending();
    saveLocalRecords();
    return records;
  }

  function clearLocal() {
    records = [];
    pending = [];
    posts = buildLocalPosts();
    savePending();
    saveLocalRecords();
  }

  /* ---------------- 刷新 ---------------- */
  async function refreshAll() {
    if (online && user) {
      await flushPending();
      await loadRecords();
      await loadPosts();
    } else {
      await loadRecords();
      await loadPosts();
    }
  }

  const ready = (async function () {
    await loadCatalog();
    if (token && user && online) {
      try {
        user = await api('/api/auth/me');
        persistAuth();
      } catch (e) {
        token = null;
        user = null;
        persistAuth();
      }
    }
    await refreshAll();
  })();

  function myPosts() {
    return posts.filter(function (p) {
      return p.mine;
    });
  }

  global.App = {
    apiBase: API_BASE,
    ready: ready,
    mode: function () { return mode; },
    online: function () { return online; },
    canteens: function () { return D.CANTEENS; },
    dishes: function () { return D.DISHES; },
    canteenOf: D.canteenOf,
    dishOf: D.dishOf,
    user: function () { return user; },
    isLoggedIn: function () { return !!(token && user); },
    login: login,
    register: register,
    logout: logout,
    records: function () { return records; },
    loadRecords: loadRecords,
    addCheckin: addCheckin,
    uploadPhoto: uploadPhoto,
    shareCheckin: shareCheckin,
    removeLocal: removeLocal,
    deleteCheckin: deleteCheckin,
    deleteMyPost: deleteMyPost,
    summary: function () { return personalSummary; },
    schoolStats: schoolStats,
    pendingCount: function () { return pending.length; },
    flushPending: flushPending,
    posts: function () { return posts; },
    loadPosts: loadPosts,
    myPosts: myPosts,
    collection: collection,
    overview: overview,
    titleFor: titleFor,
    stats: function () { return D.computeStats(records); },
    fillSample: fillSample,
    clearLocal: clearLocal,
    refreshAll: refreshAll
  };
})(window);
