/* ============================================================
   通大干饭图鉴 · 手机端
   依赖：shared/data.js、shared/charts.js、shared/app.js
   ============================================================ */
(function () {
  'use strict';

  const D = window.TDGF;
  const A = window.App;
  const $ = function (id) { return document.getElementById(id); };
  const $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  let currentTab = 'home';
  let homeRange = 'all';
  let sqFilter = 'all';
  let collectionFilter = 'all';
  let authMode = 'login';
  let currentArt = '';
  let drawPick = null;
  let drawTimer = null;

  const CHECKIN = {
    canteenId: null,
    stall: '',
    dishId: null,
    dishName: '',
    rating: 4,
    price: null,
    queue: null,
    note: '',
    art: '',
    photoFile: null,
    photoPreview: '',
    sync: false
  };

  const ART_OPTIONS = [
    { kind: '', label: '自动' },
    { kind: 'noodle', label: '面' },
    { kind: 'rice', label: '饭' },
    { kind: 'milk', label: '饮' },
    { kind: 'dumpling', label: '点心' },
    { kind: 'skewer', label: '烤炸' },
    { kind: 'fish', label: '鱼' },
    { kind: 'soup', label: '汤' }
  ];

  /* ---------------- 基础工具 ---------------- */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(message) {
    const node = $('toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { node.classList.remove('show'); }, 2400);
  }

  function startOfDay(date) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
  }

  function isWeek(ts) {
    const date = new Date(ts);
    const start = startOfDay(new Date());
    start.setDate(start.getDate() - 6);
    return date >= start;
  }

  function isToday(ts) {
    return startOfDay(new Date(ts)).getTime() === startOfDay(new Date()).getTime();
  }

  function money(value) {
    if (value == null || value === '') return '未记价';
    return '¥' + Number(value).toFixed(Number(value) % 1 === 0 ? 0 : 1);
  }

  function artHTML(kind) {
    return D.foodArt(kind || 'rice');
  }

  function canteenName(id) {
    const canteen = D.canteenOf(id);
    return canteen ? canteen.name : '食堂';
  }

  function dishOfRecord(record) {
    if (record.dishId) return D.dishOf(record.dishId);
    return null;
  }

  function recordStall(record) {
    if (record.stallName) return record.stallName;
    const dish = dishOfRecord(record);
    return dish && dish.stall ? dish.stall : '';
  }

  function queueText(queue) {
    if (queue == null || queue === '') return '';
    if (Number(queue) === 0) return '不用排';
    return '排队 ' + queue + ' 分钟';
  }

  /* ---------------- 手账 ---------------- */
  function filteredRecords() {
    const list = A.records().slice().sort(function (a, b) {
      return new Date(b.ts) - new Date(a.ts);
    });
    if (homeRange === 'week') return list.filter(function (r) { return isWeek(r.ts); });
    if (homeRange === 'today') return list.filter(function (r) { return isToday(r.ts); });
    return list;
  }

  function renderWeekStrip() {
    const overview = A.overview();
    $('weekStrip').innerHTML =
      '<div class="stat-card"><div class="stat-label">本周打卡</div><div class="stat-value">' + overview.weekMeals + '<small>餐</small></div></div>' +
      '<div class="stat-card"><div class="stat-label">本周花费</div><div class="stat-value">' + overview.weekSpend + '<small>元</small></div></div>' +
      '<div class="stat-card"><div class="stat-label">已盖章食堂</div><div class="stat-value">' + overview.stamped + '<small>/ ' + overview.canteenTotal + '</small></div></div>' +
      '<div class="week-foot">连续打卡 <b>' + overview.streak + '</b> 天 · 图鉴点亮 <b>' + overview.dishLit + '</b> / ' + overview.dishTotal + ' 道</div>';
  }

  function renderGuestBanner() {
    const banner = $('guestBanner');
    if (A.isLoggedIn()) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    const pending = A.pendingCount();
    banner.querySelector('span').textContent = pending
      ? '有 ' + pending + ' 条打卡待补传，登录后自动同步。'
      : '打卡会先存在本机，登录后自动补传。';
  }

  function recordCard(record) {
    const dish = dishOfRecord(record);
    const canteen = canteenName(record.canteenId);
    const stall = recordStall(record);
    const tags = (record.tags || (dish && dish.tags) || []).map(function (tag) {
      return '<span class="mini-stamp" style="transform:none;margin:0;border-color:var(--ink-3);color:var(--ink-2)">' + esc(tag) + '</span>';
    }).join('');
    const queue = queueText(record.queue);
    return '<article class="record-card" data-id="' + esc(record.id) + '">' +
      '<div class="record-top">' +
      '<div class="record-art">' + artHTML(record.art || (dish && dish.art)) + '</div>' +
      '<div class="record-info">' +
      '<div class="record-title"><h3>' + esc(record.dishName) + '</h3>' +
      '<span class="record-price"' + (record.price == null ? ' style="color:var(--ink-3);font-size:11px;font-family:var(--font-ui)"' : '') + '>' +
      money(record.price) + '</span></div>' +
      '<div class="record-loc">' + (stall ? '<span class="stall-hl">' + esc(stall) + '</span> · ' : '') + esc(canteen) + ' · ' + D.fmtStamp(record.ts) + '</div>' +
      (record.note ? '<div class="record-note">' + esc(record.note) + '</div>' : '') +
      '</div></div>' +
      (record.photoUrl ? '<div class="record-photo"><img src="' + esc(record.photoUrl) + '" alt="这一餐的实拍照片" loading="lazy"></div>' : '') +
      '<div class="record-meta">' + D.starsHTML(record.rating) +
      (queue ? '<span>' + esc(queue) + '</span>' : '') + tags +
      (record.pending ? '<span class="mini-stamp">待补传</span>' : (record.synced ? '<span class="mini-stamp">已上广场</span>' : '')) +
      '</div>' +
      '<div class="record-actions">' +
      (A.isLoggedIn() && record.remoteId && !record.synced
        ? '<button class="record-act" data-share-record="' + esc(record.id) + '" type="button">上传广场</button>'
        : '') +
      '<button class="record-act danger" data-del-record="' + esc(record.id) + '" type="button">删除</button>' +
      '</div></article>';
  }

  function renderHome() {
    renderWeekStrip();
    renderGuestBanner();
    const list = filteredRecords();
    $('homeCount').textContent = list.length ? list.length + ' 条' : '';
    const node = $('recordList');
    if (!list.length) {
      const emptyText = homeRange === 'today'
        ? '今天还没记一餐，去打卡吧。'
        : homeRange === 'week' ? '本周还没有记录，慢慢来。' : '手账还是空的，先记下第一餐。';
      node.innerHTML = '<div class="empty-state"><strong>还没有干饭记录</strong><p>' + emptyText + '</p>' +
        '<button class="btn btn-primary btn-sm" data-go="checkin" type="button">去打卡</button>' +
        (A.mode() === 'mock' ? '<button class="btn btn-ghost btn-sm" data-sample="1" type="button">填充示例手账</button>' : '') +
        '</div>';
      $('homeEnd').hidden = true;
    } else {
      node.innerHTML = list.map(recordCard).join('');
      $('homeEnd').hidden = false;
    }
  }

  /* ---------------- 广场 ---------------- */
  function renderSquare() {
    const all = A.posts();
    let list = all;
    if (sqFilter === 'high') list = list.filter(function (p) { return p.rating >= 4; });
    if (sqFilter === 'mine') list = list.filter(function (p) { return p.mine; });
    $('squareCount').textContent = list.length ? list.length + ' 条' : '';
    $('squareTip').textContent = A.isLoggedIn()
      ? (sqFilter === 'mine' ? '这里是你同步到广场的帖子。' : '把打卡同步到广场，就会出现在这里。')
      : '游客可以围观；登录后才能把打卡同步到广场。';
    const node = $('postList');
    if (!list.length) {
      node.innerHTML = '<div class="empty-state"><strong>' + (sqFilter === 'mine' ? '你还没发过帖子' : '广场还空着') + '</strong>' +
        '<p>' + (sqFilter === 'mine' ? '打卡时打开「同步到广场」，帖子就会出现在这里。' : '第一条干饭帖，等你来写。') + '</p>' +
        '<button class="btn btn-primary btn-sm" data-go="checkin" type="button">去打卡</button></div>';
      return;
    }
    node.innerHTML = list.map(function (post) {
      const dish = post.dishId ? D.dishOf(post.dishId) : null;
      const canteen = post.canteenId ? D.canteenOf(post.canteenId) : null;
      const dishName = post.dishName || (dish && dish.name) || '一餐';
      const canteenLabel = post.canteenName || (canteen && canteen.name) || '食堂';
      const stallLabel = post.stallName || (dish && dish.stall) || '';
      const art = post.art || (dish && dish.art) || 'rice';
      const priceText = post.price == null ? '未记价' : '¥' + post.price;
      return '<article class="post-card" data-post="' + esc(post.id) + '">' +
        '<div class="post-top"><span class="avatar">' + esc(post.avatar) + '</span>' +
        '<span class="post-author">' + esc(post.author) + '</span>' +
        '<span class="post-time">' + esc(post.time) + '</span></div>' +
        '<div class="post-art">' + artHTML(art) + '</div>' +
        '<p class="post-note">' + esc(post.note) + '</p>' +
        '<div class="post-foot"><span>' + (stallLabel ? '<span class="stall-hl">' + esc(stallLabel) + '</span> · ' : '') + esc(canteenLabel) + ' · ' + esc(dishName) + '</span>' +
        D.starsHTML(post.rating) + '<span>' + priceText + '</span>' +
        (post.mine ? '<button class="post-del" data-del-post="' + esc(post.id) + '" type="button">删除</button>' : '') +
        '<span class="mini-stamp" style="margin-left:auto">' + (post.remoteId ? '广场' : '本机') + '</span>' +
        '</div></article>';
    }).join('');
  }

  function openPostDetail(id) {
    const post = A.posts().filter(function (item) { return item.id === id; })[0];
    if (!post) return;
    const dish = post.dishId ? D.dishOf(post.dishId) : null;
    const canteen = post.canteenId ? D.canteenOf(post.canteenId) : null;
    const dishName = post.dishName || (dish && dish.name) || '一餐';
    const canteenLabel = post.canteenName || (canteen && canteen.name) || '食堂';
    const stallLabel = post.stallName || (dish && dish.stall) || '';
    const floorLabel = (dish && dish.floor) || '';
    const art = post.art || (dish && dish.art) || 'rice';
    const priceText = post.price == null ? '未记价' : money(post.price);
    const rating = Number(post.rating) || 0;
    const queue = queueText(post.queue);
    const tags = (dish && dish.tags) || post.tags || [];
    const tagsHTML = tags.map(function (tag) {
      return '<span class="post-detail-tag">#' + esc(tag) + '</span>';
    }).join('');

    $('postDetailBody').innerHTML =
      '<div class="post-top post-detail-top"><span class="avatar">' + esc(post.avatar || '饭') + '</span>' +
      '<div><div class="post-author">' + esc(post.author || '干饭人') + '</div>' +
      '<div class="post-detail-time">' + esc(post.time || '') + '</div></div></div>' +
      '<div class="post-art post-detail-art">' + artHTML(art) + '</div>' +
      '<div class="post-detail-heading"><h3 class="hand">' + esc(dishName) + '</h3><strong>' + esc(priceText) + '</strong></div>' +
      '<div class="post-detail-stars">' + D.starsHTML(rating) + '<span>' + rating.toFixed(1) + ' 分</span></div>' +
      '<p class="post-detail-location">' + (stallLabel ? '<span class="stall-hl">' + esc(stallLabel) + '</span> · ' : '') +
      esc(canteenLabel) + (floorLabel ? ' · ' + esc(floorLabel) : '') + '</p>' +
      '<div class="post-detail-note"><span>干饭笔记</span><p>' + esc(post.note || '这一餐，值得记一笔。') + '</p></div>' +
      ((queue || tagsHTML) ? '<div class="post-detail-meta">' +
        (queue ? '<span class="post-detail-tag">' + esc(queue) + '</span>' : '') + tagsHTML + '</div>' : '');

    $('postDetailOverlay').classList.add('show');
    $('postDetailOverlay').setAttribute('aria-hidden', 'false');
    $('postDetailClose').focus();
  }

  function closePostDetail() {
    $('postDetailOverlay').classList.remove('show');
    $('postDetailOverlay').setAttribute('aria-hidden', 'true');
  }

  /* ---------------- 打卡 ---------------- */
  function canteenChips() {
    return A.canteens().map(function (canteen) {
      const active = CHECKIN.canteenId === canteen.id;
      return '<button class="chip' + (active ? ' active' : '') + '" data-canteen="' + esc(canteen.id) + '" type="button">' +
        '<span class="dot"></span>' + esc(canteen.name) +
        (canteen.area ? '<span class="sub">' + esc(canteen.area) + '</span>' : '') +
        '</button>';
    }).join('');
  }

  function stallOptions() {
    const seen = {};
    const list = [];
    A.dishes().forEach(function (dish) {
      if (dish.canteenId !== CHECKIN.canteenId || !dish.stall) return;
      if (seen[dish.stall]) return;
      seen[dish.stall] = true;
      list.push({ name: dish.stall, floor: dish.floor || '' });
    });
    return list;
  }

  function renderStallChips() {
    const stalls = stallOptions();
    const node = $('stallChips');
    if (!stalls.length) {
      node.innerHTML = '<span class="hint">这个食堂还没有档口信息，直接写菜名即可。</span>';
      return;
    }
    node.innerHTML = stalls.map(function (stall) {
      const active = CHECKIN.stall === stall.name;
      return '<button class="chip' + (active ? ' active' : '') + '" data-stall="' + esc(stall.name) + '" type="button">' +
        '<span class="dot"></span>' + esc(stall.name) +
        (stall.floor ? '<span class="sub">' + esc(stall.floor) + '</span>' : '') +
        '</button>';
    }).join('');
  }

  function syncState() {
    return !!(A.isLoggedIn() && CHECKIN.sync);
  }

  function renderCheckin() {
    const canteens = A.canteens();
    const empty = !canteens.length || !A.dishes().length;
    $('catalogEmpty').hidden = !empty;
    $('checkinForm').hidden = empty;
    if (empty) {
      $('checkinTip').textContent = '管理员导入食堂与菜品后，就能开始打卡。';
      return;
    }
    if (!canteens.some(function (c) { return c.id === CHECKIN.canteenId; })) {
      CHECKIN.canteenId = canteens[0].id;
    }
    if (A.isLoggedIn() && !CHECKIN.syncInit) {
      CHECKIN.sync = !!mineSettings().sync;
      CHECKIN.syncInit = true;
    }
    if (!A.isLoggedIn()) CHECKIN.syncInit = false;
    $('canteenChips').innerHTML = canteenChips();
    renderStallChips();
    $('dishNameInput').value = CHECKIN.dishName;
    $('priceInput').value = CHECKIN.price == null ? '' : CHECKIN.price;
    $('noteInput').value = CHECKIN.note;
    $('starRow').querySelectorAll('button').forEach(function (button) {
      button.classList.toggle('on', Number(button.dataset.star) <= CHECKIN.rating);
    });
    $('queueChips').querySelectorAll('.chip').forEach(function (chip) {
      const value = chip.dataset.queue === '' ? null : Number(chip.dataset.queue);
      chip.classList.toggle('active', value === CHECKIN.queue);
    });
    renderArtOptions();
    renderPhoto();
    renderSyncToggle();
    renderDishMeta();
    $('submitHint').textContent = A.isLoggedIn()
      ? '提交后会同步到云端手账。'
      : '提交后先保存在本机，登录后自动补传。';
  }

  function renderSyncToggle() {
    const toggle = $('syncToggle');
    const on = syncState();
    toggle.classList.toggle('on', on);
    toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    toggle.disabled = !A.isLoggedIn();
    $('syncHint').textContent = A.isLoggedIn()
      ? (on ? '会以帖子出现在广场' : '只是在手账里留一笔')
      : '游客不可上广场，登录后可关闭';
  }

  function renderArtOptions() {
    $('artOptions').innerHTML = ART_OPTIONS.map(function (option) {
      const active = (option.kind || '') === (currentArt || '');
      return '<button class="art-opt' + (active ? ' active' : '') + '" data-art="' + option.kind + '" type="button" title="' + option.label + '">' +
        artHTML(option.kind || 'rice') + '</button>';
    }).join('');
  }

  /* ---------------- 实拍照片 ---------------- */
  const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

  function renderPhoto() {
    const has = !!CHECKIN.photoPreview;
    $('photoEmpty').hidden = has;
    $('photoPreview').hidden = !has;
    if (has) $('photoImg').src = CHECKIN.photoPreview;
    else $('photoImg').removeAttribute('src');
  }

  function clearPhoto(update) {
    if (CHECKIN.photoPreview && CHECKIN.photoPreview.indexOf('blob:') === 0) {
      URL.revokeObjectURL(CHECKIN.photoPreview);
    }
    CHECKIN.photoFile = null;
    CHECKIN.photoPreview = '';
    if (update !== false) renderPhoto();
  }

  function handlePhotoPick(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      toast('仅支持 JPG、PNG、WebP、GIF 图片');
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      toast('照片不能超过 5MB');
      return;
    }
    clearPhoto(false);
    CHECKIN.photoFile = file;
    CHECKIN.photoPreview = URL.createObjectURL(file);
    renderPhoto();
  }

  function compressPhoto(file) {
    return new Promise(function (resolve) {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = function () {
        const max = 1000;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      image.onerror = function () {
        URL.revokeObjectURL(url);
        resolve('');
      };
      image.src = url;
    });
  }

  function currentDish() {
    if (CHECKIN.dishId) return D.dishOf(CHECKIN.dishId);
    if (!CHECKIN.dishName) return null;
    return A.dishes().filter(function (dish) {
      return dish.canteenId === CHECKIN.canteenId && dish.name === CHECKIN.dishName;
    })[0] || null;
  }

  function renderDishMeta() {
    const dish = currentDish();
    const node = $('dishMeta');
    if (!dish) {
      node.textContent = '没收录的菜也可以直接写，登录后会自动补进图鉴。';
      return;
    }
    const stall = dish.stall ? dish.stall + ' · ' : '';
    const price = dish.referencePrice ? '参考 ' + dish.referencePrice : (dish.price != null ? '参考 ¥' + dish.price : '');
    node.textContent = stall + price + (dish.flavor ? ' · ' + dish.flavor : '');
  }

  function suggestDishes(force) {
    const query = CHECKIN.dishName.trim();
    const box = $('dishSuggest');
    if (!query && !force) {
      box.hidden = true;
      return;
    }
    let list = A.dishes().filter(function (dish) {
      return dish.canteenId === CHECKIN.canteenId &&
        (!CHECKIN.stall || dish.stall === CHECKIN.stall) &&
        (!query || dish.name.indexOf(query) >= 0);
    });
    list = list.slice(0, 8);
    if (!list.length) {
      box.hidden = true;
      return;
    }
    box.innerHTML = list.map(function (dish) {
      return '<button class="suggest-item" data-dish="' + esc(dish.id) + '" type="button">' +
        '<strong>' + esc(dish.name) + '</strong>' +
        '<em>' + esc(dish.stall || '') + '</em>' +
        '<span class="sg-price">' + (dish.price != null ? '¥' + dish.price : (dish.referencePrice || '')) + '</span>' +
        '</button>';
    }).join('');
    box.hidden = false;
  }

  function selectDish(dish) {
    CHECKIN.dishId = dish.id;
    CHECKIN.dishName = dish.name;
    CHECKIN.stall = dish.stall || CHECKIN.stall;
    CHECKIN.art = dish.art || CHECKIN.art;
    $('dishNameInput').value = dish.name;
    $('dishSuggest').hidden = true;
    if (CHECKIN.price == null && dish.price != null) {
      CHECKIN.price = dish.price;
      $('priceInput').value = dish.price;
    }
    currentArt = dish.art || currentArt;
    renderStallChips();
    renderArtOptions();
    renderDishMeta();
  }

  async function submitCheckin(event) {
    event.preventDefault();
    const dishName = $('dishNameInput').value.trim();
    if (!CHECKIN.canteenId) { toast('先选一个食堂'); return; }
    if (!dishName) { toast('写下吃了什么'); $('dishNameInput').focus(); return; }
    const dish = currentDish();
    const stall = CHECKIN.stall || (dish && dish.stall) || '';
    if (stallOptions().length && !stall) { toast('顺手选个档口，让大家知道你在哪吃的'); return; }
    const priceValue = $('priceInput').value;
    const price = priceValue === '' ? null : Math.max(0, Number(priceValue));
    const button = $('submitBtn');
    button.disabled = true;
    try {
      let photoUrl = '';
      if (CHECKIN.photoFile) {
        if (A.isLoggedIn() && A.online()) {
          try {
            photoUrl = await A.uploadPhoto(CHECKIN.photoFile);
          } catch (e) {
            toast('照片上传失败，本次先不存照片');
          }
        } else {
          photoUrl = await compressPhoto(CHECKIN.photoFile);
        }
      }
      const result = await A.addCheckin({
        canteenId: CHECKIN.canteenId,
        stall: stall,
        dishId: CHECKIN.dishId,
        dishName: dishName,
        price: price,
        rating: CHECKIN.rating,
        queue: CHECKIN.queue,
        note: $('noteInput').value.trim(),
        art: currentArt,
        photoUrl: photoUrl,
        syncPost: syncState()
      });
      const record = result.record || {};
      if (result.queued && record.error) toast('已存本机，稍后重试：' + record.error);
      else if (result.queued) toast('已存本机，登录后自动补传');
      else toast(syncState() ? '已贴进手账，并同步到广场' : '已贴进我的手账');
      resetCheckin(true);
      switchTab('home');
    } catch (e) {
      toast(e.message);
    } finally {
      button.disabled = false;
    }
  }

  function resetCheckin(keepCanteen) {
    CHECKIN.dishId = null;
    CHECKIN.stall = '';
    CHECKIN.dishName = '';
    CHECKIN.price = null;
    CHECKIN.queue = null;
    CHECKIN.note = '';
    CHECKIN.art = '';
    CHECKIN.rating = 4;
    clearPhoto(false);
    CHECKIN.sync = A.isLoggedIn() ? !!mineSettings().sync : false;
    CHECKIN.syncInit = true;
    currentArt = '';
    if (!keepCanteen) CHECKIN.canteenId = null;
    $('dishNameInput').value = '';
    $('priceInput').value = '';
    $('noteInput').value = '';
    $('dishSuggest').hidden = true;
    renderCheckin();
  }

  function startCheckinWithDish(dish) {
    if (!dish) return;
    CHECKIN.canteenId = dish.canteenId;
    CHECKIN.stall = dish.stall || '';
    CHECKIN.dishId = dish.id;
    CHECKIN.dishName = dish.name;
    CHECKIN.price = dish.price;
    CHECKIN.art = dish.art || '';
    currentArt = dish.art || '';
    switchTab('checkin');
    renderCheckin();
  }

  /* ---------------- 图鉴 ---------------- */
  function collectionCard(item) {
    const canteen = item.canteen;
    const stampClass = 'canteen-stamp' + (item.stamp ? ' on' : '') + (item.graduated ? ' grad' : '');
    const stampText = item.graduated ? '已毕业' : (item.stamp ? '已盖章' : '未盖章');
    const percent = item.total ? Math.round((item.lit / item.total) * 100) : 0;
    const remain = Math.max(0, item.need - item.lit);
    const stalls = item.stalls.map(function (stall) {
      const lit = stall.dishes.filter(function (d) { return d.lit; }).length;
      return '<div class="stall-block"><div class="stall-title"><b>' + esc(stall.name) + '</b>' +
        '<span>' + lit + ' / ' + stall.dishes.length + '</span></div><div class="dish-grid">' +
        stall.dishes.map(function (entry) {
          const dish = entry.dish;
          return '<div class="dish-cell' + (entry.lit ? ' lit' : '') + '" title="' + esc(dish.name) + (entry.lit ? ' · 已点亮' : ' · 还没吃') + '">' +
            (entry.lit ? '<span class="dish-cell-check">✓</span>' : '') +
            '<div class="dish-cell-art">' + artHTML(dish.art) + '</div>' +
            '<span class="dish-cell-name">' + esc(dish.name) + '</span>' +
            '<span class="dish-cell-note">' + (entry.lit ? (dish.price != null ? '¥' + dish.price : '已点亮') : '未点亮') + '</span>' +
            '</div>';
        }).join('') +
        '</div></div>';
    }).join('');
    return '<article class="canteen-card' + (item.graduated ? ' graduated' : '') + '">' +
      '<div class="canteen-top"><div class="canteen-name"><h3>' + esc(canteen.name) + '</h3>' +
      '<p>' + esc(canteen.area || '校区未填') + ' · ' + item.total + ' 道菜</p></div>' +
      '<span class="' + stampClass + '">' + stampText + '</span></div>' +
      '<div class="canteen-meta"><span>点亮 <b>' + item.lit + '</b> / ' + item.total + '</span>' +
      '<span>毕业需 <b>' + item.need + '</b> 道</span>' +
      '<span>' + (item.graduated ? '已完成' : '还差 ' + remain + ' 道') + '</span></div>' +
      '<div class="canteen-bar"><i style="width:' + percent + '%"></i></div>' +
      '<div class="canteen-hint"><span>点亮率 ' + percent + '%</span><span>' + (item.stamp ? '已留下印章' : '吃一道就能盖章') + '</span></div>' +
      stalls + '</article>';
  }

  function renderCollection() {
    const overview = A.overview();
    const title = overview.title;
    $('titleCard').innerHTML =
      '<p class="title-eyebrow">MY CANTEEN ATLAS</p>' +
      '<h3 class="title-name">' + esc(title.name) + '<span class="seal">' + overview.stamped + '/' + overview.canteenTotal + '</span></h3>' +
      '<p class="title-next">' + esc(title.nextLabel) + '</p>' +
      '<div class="title-progress"><div class="progress-track"><div class="progress-fill" style="width:' + overview.progress + '%"></div></div>' +
      '<div class="progress-meta"><span>全图鉴点亮 ' + overview.dishLit + ' / ' + overview.dishTotal + ' 道</span><span>' + overview.progress + '%</span></div></div>';

    $('collectionKpi').innerHTML =
      kpiCard(overview.stamped + '/' + overview.canteenTotal, '已盖章食堂', '') +
      kpiCard(overview.graduated, '已毕业食堂', '') +
      kpiCard(overview.dishLit, '已点亮菜品', '共 ' + overview.dishTotal) +
      kpiCard(overview.progress + '%', '图鉴进度', '');

    const items = A.collection();
    const list = items.filter(function (item) {
      if (collectionFilter === 'stamped') return item.stamp;
      if (collectionFilter === 'graduated') return item.graduated;
      if (collectionFilter === 'empty') return !item.stamp;
      return true;
    });
    const node = $('collectionList');
    if (!items.length) {
      node.innerHTML = '<div class="empty-state"><strong>图鉴还没开始</strong><p>管理员导入食堂与菜品后，这里会自动长出收集册。</p>' +
        '<a class="btn btn-ghost btn-sm" href="../admin/index.html">打开管理台</a></div>';
      return;
    }
    if (!list.length) {
      node.innerHTML = '<div class="empty-state"><strong>这个筛选下没有食堂</strong><p>换个筛选看看，或者先去打卡点亮。</p></div>';
      return;
    }
    node.innerHTML = list.map(collectionCard).join('');
  }

  function kpiCard(value, label, note) {
    return '<div class="stat-card"><div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-value">' + esc(value) + (note ? '<small>' + esc(note) + '</small>' : '') + '</div></div>';
  }

  /* ---------------- 我的 ---------------- */
  function mineSettings() {
    try {
      return JSON.parse(localStorage.getItem('tdgf.mine.settings') || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveMineSettings(value) {
    try { localStorage.setItem('tdgf.mine.settings', JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  function authCard() {
    const register = authMode === 'register';
    return '<div class="auth-card">' +
      '<h3 class="hand">' + (register ? '注册一个干饭号' : '登录干饭号') + '</h3>' +
      '<p>登录后手账会存到云端，游客期间的打卡会自动补传。</p>' +
      '<div class="auth-tabs">' +
      '<button class="chip' + (register ? '' : ' active') + '" data-auth="login" type="button">登录</button>' +
      '<button class="chip' + (register ? ' active' : '') + '" data-auth="register" type="button">注册</button>' +
      '</div>' +
      '<form class="auth-form" id="authForm" data-mode="' + (register ? 'register' : 'login') + '">' +
      '<label class="form-field"><span>用户名</span><input id="authUsername" type="text" maxlength="32" placeholder="3-32 位字母、数字或下划线" required></label>' +
      '<label class="form-field"><span>密码</span><input id="authPassword" type="password" maxlength="64" placeholder="至少 6 位" required></label>' +
      (register ? '<label class="form-field"><span>昵称</span><input id="authNickname" type="text" maxlength="32" placeholder="显示在广场上的名字"></label>' : '') +
      '<button class="btn btn-primary btn-block" type="submit">' + (register ? '注册并登录' : '登录') + '</button>' +
      '<p class="auth-error" id="authError"></p>' +
      '</form>' +
      (A.pendingCount() ? '<p class="auth-hint">本机有 ' + A.pendingCount() + ' 条打卡等待补传。</p>' : '') +
      '</div>';
  }

  function profileCard() {
    const user = A.user() || {};
    const overview = A.overview();
    const nickname = user.nickname || user.username || '干饭人';
    return '<div class="profile-card">' +
      '<div class="profile-top"><span class="avatar profile-avatar">' + esc(nickname.slice(0, 1)) + '</span>' +
      '<div class="profile-id"><h3 class="hand">' + esc(nickname) + '</h3>' +
      '<p>@' + esc(user.username || '') + ' · ' + (user.role === 'ADMIN' ? '管理员' : '干饭人') + '</p>' +
      '<span class="profile-tag">' + esc(overview.title.name) + '</span></div></div>' +
      '<div class="profile-stats">' +
      '<div><strong>' + overview.totalCheckins + '</strong><span>总打卡</span></div>' +
      '<div><strong>' + overview.stamped + '</strong><span>已盖章</span></div>' +
      '<div><strong>' + overview.graduated + '</strong><span>已毕业</span></div>' +
      '</div>' +
      '<div class="profile-actions"><button class="btn btn-ghost btn-sm" data-logout="1" type="button">退出登录</button></div>' +
      '</div>';
  }

  function minePostsPanel() {
    const posts = A.myPosts().slice(0, 3);
    const rows = posts.length ? posts.map(function (post) {
      return '<div class="mine-post"><div class="mine-post-art">' + artHTML(post.art) + '</div>' +
        '<div class="mine-post-main"><strong>' + esc(post.dishName) + '</strong>' +
        '<p>' + esc(post.note) + '</p></div>' +
        '<div class="mine-post-side">' + esc(post.time) +
        '<button class="mini-btn danger" data-del-post="' + esc(post.id) + '" type="button">删除</button></div></div>';
    }).join('') : '<p class="hint">还没有同步到广场的帖子。</p>';
    return '<div class="paper-panel mine-panel"><div class="panel-head-row"><h3 class="panel-title">我的帖子</h3>' +
      '<button class="mini-btn" data-go-square="mine" type="button">去广场</button></div>' + rows + '</div>';
  }

  function renderMine() {
    const node = $('mineContent');
    if (!A.isLoggedIn()) {
      const overview = A.overview();
      node.innerHTML = authCard() +
        '<div class="paper-panel mine-panel"><h3 class="panel-title">游客的干饭手账</h3>' +
        '<p class="hint">本机已有 ' + overview.totalCheckins + ' 条打卡 · 盖章 ' + overview.stamped + ' 个食堂 · 图鉴点亮 ' + overview.dishLit + ' 道。</p>' +
        '<div class="setting-row"><div><strong>填充示例手账</strong><span>仅写入本机，方便预览效果</span></div>' +
        '<button class="mini-btn" data-sample="1" type="button">填充</button></div>' +
        '<div class="setting-row"><div><strong>清除本地手账</strong><span>只删本机记录，不影响云端</span></div>' +
        '<button class="mini-btn danger" data-clear-local="1" type="button">清除</button></div>' +
        (A.mode() === 'mock' ? '<p class="auth-hint">当前未连接服务端，正在使用离线示例数据。</p>' : '') +
        '</div>';
      return;
    }

    const overview = A.overview();
    const settings = mineSettings();
    node.innerHTML = profileCard() +
      '<div class="kpi-grid">' +
      '<div class="kpi-box"><b>' + overview.weekMeals + '</b><span>本周打卡</span></div>' +
      '<div class="kpi-box"><b>' + overview.weekSpend + '</b><span>本周花费<em>元</em></span></div>' +
      '<div class="kpi-box"><b>' + overview.streak + '</b><span>连续天数<em>天</em></span></div>' +
      '<div class="kpi-box"><b>' + overview.stamped + '<em>/' + overview.canteenTotal + '</em></b><span>已盖章食堂</span></div>' +
      '</div>' +
      '<div class="paper-panel m-panel"><h3 class="panel-title">近 7 天花费</h3>' +
      '<p class="panel-sub">单位：元 · 每天吃了多少</p><div class="chart" id="mineTrend"></div></div>' +
      '<div class="paper-panel m-panel"><h3 class="panel-title">口味雷达</h3>' +
      '<p class="panel-sub">按菜品标签估算</p><div id="mineRadar"></div></div>' +
      '<div class="paper-panel m-panel"><h3 class="panel-title">档口性价比榜</h3>' +
      '<p class="panel-sub">评分 × 均价，手打分数</p><div id="mineRank"></div></div>' +
      '<div class="paper-panel m-panel"><h3 class="panel-title">探店足迹</h3>' +
      '<p class="panel-sub">点亮一个食堂任意一道菜即可盖章</p><div id="mineCoverage"></div>' +
      '<p class="hint" style="margin:8px 0 0">已毕业 ' + overview.graduated + ' 个食堂 · 全图鉴点亮 ' + overview.dishLit + ' / ' + overview.dishTotal + ' 道</p></div>' +
      minePostsPanel() +
      '<div class="paper-panel mine-panel"><h3 class="panel-title">设置</h3>' +
      '<div class="setting-row"><div><strong>打卡提醒</strong><span>每天饭点提醒记一餐</span></div>' +
      '<button class="switch' + (settings.remind !== false ? ' on' : '') + '" data-setting="remind" type="button" aria-pressed="' + (settings.remind !== false) + '"><i></i></button></div>' +
      '<div class="setting-row"><div><strong>默认同步广场</strong><span>打卡时自动打开同步开关</span></div>' +
      '<button class="switch' + (settings.sync ? ' on' : '') + '" data-setting="sync" type="button" aria-pressed="' + (!!settings.sync) + '"><i></i></button></div>' +
      '<div class="setting-row"><div><strong>管理台</strong><span>导入食堂、维护菜品</span></div>' +
      '<a class="mini-btn" href="../admin/index.html">打开</a></div>' +
      '<button class="mine-link danger" data-clear-local="1" type="button"><span>清除本机缓存</span><em>不影响云端</em></button>' +
      '</div>';

    drawMineCharts(overview);
  }

  function drawMineCharts(overview) {
    if (window.Charts) {
      window.Charts.trend($('mineTrend'), overview.trend);
      window.Charts.radar($('mineRadar'), overview.radar);
      window.Charts.rank($('mineRank'), overview.rank, 4);
      window.Charts.coverage($('mineCoverage'), A.canteens(), overview.visitedIds, A.canteens().length);
    }
  }

  async function handleAuthSubmit(form) {
    const username = $('authUsername').value.trim();
    const password = $('authPassword').value;
    const nickname = $('authNickname') ? $('authNickname').value.trim() : '';
    const error = $('authError');
    error.textContent = '';
    if (!username || !password) { error.textContent = '请填写用户名和密码'; return; }
    const pending = A.pendingCount();
    try {
      if (form.dataset.mode === 'register') await A.register(username, password, nickname);
      else await A.login(username, password);
      authMode = 'login';
      renderAll();
      toast(pending ? '登录成功，已补传 ' + pending + ' 条本地打卡' : '登录成功');
    } catch (e) {
      error.textContent = e.message;
    }
  }

  /* ---------------- 抽签 ---------------- */
  function openDraw() {
    if (!A.dishes().length) {
      toast('还没有菜品，先让管理员导入清单');
      return;
    }
    $('drawOverlay').classList.add('show');
    $('drawOverlay').setAttribute('aria-hidden', 'false');
    $('drawGo').disabled = true;
    $('slotBox').classList.add('spinning');
    $('drawHint').textContent = '命运正在滚动，三秒决定午饭。';
    let ticks = 0;
    clearInterval(drawTimer);
    drawTimer = setInterval(function () {
      const dish = A.dishes()[Math.floor(Math.random() * A.dishes().length)];
      const canteen = D.canteenOf(dish.canteenId);
      $('slotArt').innerHTML = artHTML(dish.art);
      $('slotName').textContent = dish.name;
      $('slotSub').textContent = canteen ? canteen.name : '';
      ticks++;
      if (ticks > 14) {
        clearInterval(drawTimer);
        drawPick = dish;
        $('slotBox').classList.remove('spinning');
        $('drawGo').disabled = false;
        $('drawHint').textContent = '就它了。今天别再纠结。';
      }
    }, 90);
  }

  function closeDraw() {
    clearInterval(drawTimer);
    drawPick = null;
    $('drawOverlay').classList.remove('show');
    $('drawOverlay').setAttribute('aria-hidden', 'true');
  }

  /* ---------------- Tab ---------------- */
  function switchTab(name) {
    currentTab = name;
    $$('.m-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.tab === name);
    });
    $$('.view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'view-' + name);
    });
    $('mMain').scrollTop = 0;
    if (window.scrollTo) window.scrollTo(0, 0);
    if (name === 'home') renderHome();
    if (name === 'square') renderSquare();
    if (name === 'checkin') renderCheckin();
    if (name === 'collection') renderCollection();
    if (name === 'mine') renderMine();
    $('dishSuggest').hidden = true;
  }

  function renderAll() {
    renderHome();
    renderSquare();
    renderCheckin();
    renderCollection();
    renderMine();
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    $('mTabs').addEventListener('click', function (event) {
      const tab = event.target.closest('.m-tab');
      if (tab) switchTab(tab.dataset.tab);
    });

    $('homeFilters').addEventListener('click', function (event) {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      homeRange = chip.dataset.range;
      $$('.chip', $('homeFilters')).forEach(function (item) { item.classList.toggle('active', item === chip); });
      renderHome();
    });

    $('sqFilters').addEventListener('click', function (event) {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      sqFilter = chip.dataset.filter;
      $$('.chip', $('sqFilters')).forEach(function (item) { item.classList.toggle('active', item === chip); });
      renderSquare();
    });

    $('collectionFilters').addEventListener('click', function (event) {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      collectionFilter = chip.dataset.col;
      $$('.chip', $('collectionFilters')).forEach(function (item) { item.classList.toggle('active', item === chip); });
      renderCollection();
    });

    document.addEventListener('click', function (event) {
      const go = event.target.closest('[data-go]');
      if (go) {
        if (go.dataset.go === 'checkin') switchTab('checkin');
        else if (go.dataset.go === 'mine') switchTab('mine');
        return;
      }
      const sample = event.target.closest('[data-sample]');
      if (sample) {
        A.fillSample();
        renderAll();
        toast('已填充示例手账');
        return;
      }
      const clear = event.target.closest('[data-clear-local]');
      if (clear) {
        if (!window.confirm('确定清除本机手账吗？云端记录不受影响。')) return;
        A.clearLocal();
        renderAll();
        toast('已清除本机手账');
        return;
      }
      const goSquare = event.target.closest('[data-go-square]');
      if (goSquare) {
        sqFilter = goSquare.dataset.goSquare;
        $$('.chip', $('sqFilters')).forEach(function (item) { item.classList.toggle('active', item.dataset.filter === sqFilter); });
        switchTab('square');
        return;
      }
      if (!event.target.closest('.suggest-wrap')) $('dishSuggest').hidden = true;
    });

    $('recordList').addEventListener('click', async function (event) {
      const share = event.target.closest('[data-share-record]');
      if (share) {
        const item = A.records().filter(function (r) { return r.id === share.dataset.shareRecord; })[0];
        if (!item) return;
        share.disabled = true;
        try {
          await A.shareCheckin(item);
          renderAll();
          toast('已上传到广场');
        } catch (e) {
          share.disabled = false;
          toast(e.message);
        }
        return;
      }
      const del = event.target.closest('[data-del-record]');
      if (!del) return;
      const record = A.records().filter(function (r) { return r.id === del.dataset.delRecord; })[0];
      if (!record) return;
      if (!window.confirm('删除这条打卡？')) return;
      try {
        await A.deleteCheckin(record);
        renderAll();
        toast('已删除');
      } catch (e) {
        toast(e.message);
      }
    });

    $('postList').addEventListener('click', async function (event) {
      const del = event.target.closest('[data-del-post]');
      if (del) {
        if (!window.confirm('删除这条广场帖子？')) return;
        try {
          const post = A.posts().filter(function (p) { return p.id === del.dataset.delPost; })[0];
          await A.deleteMyPost(post);
          renderAll();
          toast('帖子已删除');
        } catch (e) {
          toast(e.message);
        }
        return;
      }
      const card = event.target.closest('[data-post]');
      if (card) openPostDetail(card.dataset.post);
    });

    $('canteenChips').addEventListener('click', function (event) {
      const chip = event.target.closest('[data-canteen]');
      if (!chip) return;
      CHECKIN.canteenId = chip.dataset.canteen;
      CHECKIN.dishId = null;
      CHECKIN.stall = '';
      renderCheckin();
    });

    $('stallChips').addEventListener('click', function (event) {
      const chip = event.target.closest('[data-stall]');
      if (!chip) return;
      CHECKIN.stall = chip.dataset.stall;
      const dish = currentDish();
      if (dish && dish.stall && dish.stall !== CHECKIN.stall) CHECKIN.dishId = null;
      renderStallChips();
      renderDishMeta();
      suggestDishes(true);
    });

    $('dishNameInput').addEventListener('input', function (event) {
      CHECKIN.dishName = event.target.value;
      CHECKIN.dishId = null;
      renderDishMeta();
      suggestDishes();
    });
    $('dishNameInput').addEventListener('focus', function () {
      suggestDishes(true);
    });

    $('dishSuggest').addEventListener('click', function (event) {
      const button = event.target.closest('[data-dish]');
      if (!button) return;
      const dish = D.dishOf(button.dataset.dish);
      if (dish) selectDish(dish);
    });

    $('starRow').addEventListener('click', function (event) {
      const button = event.target.closest('[data-star]');
      if (!button) return;
      CHECKIN.rating = Number(button.dataset.star);
      $$('button', $('starRow')).forEach(function (item) {
        item.classList.toggle('on', Number(item.dataset.star) <= CHECKIN.rating);
      });
    });

    $('queueChips').addEventListener('click', function (event) {
      const chip = event.target.closest('[data-queue]');
      if (!chip) return;
      CHECKIN.queue = chip.dataset.queue === '' ? null : Number(chip.dataset.queue);
      $$('.chip', $('queueChips')).forEach(function (item) { item.classList.toggle('active', item === chip); });
    });

    $('artOptions').addEventListener('click', function (event) {
      const button = event.target.closest('[data-art]');
      if (!button) return;
      currentArt = button.dataset.art;
      CHECKIN.art = currentArt;
      renderArtOptions();
    });

    $('photoPicker').addEventListener('click', function () {
      $('photoInput').click();
    });

    $('photoPicker').addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        $('photoInput').click();
      }
    });

    $('photoInput').addEventListener('change', handlePhotoPick);

    $('photoRemove').addEventListener('click', function (event) {
      event.stopPropagation();
      clearPhoto();
    });

    $('syncToggle').addEventListener('click', function () {
      if (!A.isLoggedIn()) { toast('登录后才能同步到广场'); return; }
      CHECKIN.sync = !syncState();
      renderSyncToggle();
    });

    $('priceMinus').addEventListener('click', function () {
      const value = Number($('priceInput').value || 0);
      $('priceInput').value = Math.max(0, value - 1);
      CHECKIN.price = Number($('priceInput').value);
    });
    $('pricePlus').addEventListener('click', function () {
      const value = Number($('priceInput').value || 0);
      $('priceInput').value = value + 1;
      CHECKIN.price = Number($('priceInput').value);
    });
    $('priceInput').addEventListener('input', function (event) {
      CHECKIN.price = event.target.value === '' ? null : Math.max(0, Number(event.target.value));
    });
    $('noteInput').addEventListener('input', function (event) {
      CHECKIN.note = event.target.value;
    });

    $('checkinForm').addEventListener('submit', submitCheckin);

    $('mineContent').addEventListener('submit', function (event) {
      if (event.target && event.target.id === 'authForm') {
        event.preventDefault();
        handleAuthSubmit(event.target);
      }
    });

    $('mineContent').addEventListener('click', async function (event) {
      const auth = event.target.closest('[data-auth]');
      if (auth) {
        authMode = auth.dataset.auth;
        renderMine();
        return;
      }
      const logout = event.target.closest('[data-logout]');
      if (logout) {
        A.logout();
        renderAll();
        toast('已退出登录');
        return;
      }
      const setting = event.target.closest('[data-setting]');
      if (setting) {
        const settings = mineSettings();
        const key = setting.dataset.setting;
        const current = key === 'remind' ? settings.remind !== false : !!settings.sync;
        settings[key] = !current;
        saveMineSettings(settings);
        CHECKIN.syncInit = false;
        renderMine();
        toast('设置已保存');
        return;
      }
      const delPost = event.target.closest('[data-del-post]');
      if (delPost) {
        if (!window.confirm('删除这条广场帖子？')) return;
        try {
          const post = A.posts().filter(function (p) { return p.id === delPost.dataset.delPost; })[0];
          await A.deleteMyPost(post);
          renderAll();
          toast('帖子已删除');
        } catch (e) {
          toast(e.message);
        }
      }
    });

    $('postDetailClose').addEventListener('click', closePostDetail);
    $('postDetailOverlay').addEventListener('click', function (event) {
      if (event.target === $('postDetailOverlay')) closePostDetail();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && $('postDetailOverlay').classList.contains('show')) closePostDetail();
    });

    $('drawBtn').addEventListener('click', openDraw);
    $('drawAgain').addEventListener('click', openDraw);
    $('drawClose').addEventListener('click', closeDraw);
    $('drawOverlay').addEventListener('click', function (event) {
      if (event.target === $('drawOverlay')) closeDraw();
    });
    $('drawGo').addEventListener('click', function () {
      const dish = drawPick;
      closeDraw();
      if (dish) startCheckinWithDish(dish);
    });
  }

  async function boot() {
    await A.ready;
    bind();
    renderAll();
    switchTab('home');
    if (!A.online()) {
      toast('未连接服务端，正在使用离线示例数据');
    } else if (A.pendingCount() > 0) {
      toast('有 ' + A.pendingCount() + ' 条打卡等待补传');
    }
  }

  boot();
})();
