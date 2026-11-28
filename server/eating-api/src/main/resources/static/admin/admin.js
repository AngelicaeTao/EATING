/* ============================================================
   通大干饭图鉴 · 管理台
   ============================================================ */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const DEFAULT_BASE = 'http://localhost:8090';

  let base = (window.TDGF_API_BASE) || readRaw('tdgf.api.base') || DEFAULT_BASE;
  let token = readRaw('tdgf.admin.token') || '';
  let me = null;
  let file = null;
  let previewData = null;
  let selectedRows = new Set();
  let canteens = [];
  let dishes = { records: [], total: 0, page: 0, size: 20 };
  let editingDish = null;
  let toastTimer = null;

  /* ---------------- 基础 ---------------- */
  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeRaw(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }
  function removeRaw(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function toast(message) {
    const node = $('toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('show'); }, 2400);
  }

  async function api(path, options) {
    const opts = options || {};
    const headers = Object.assign({}, opts.headers || {});
    if (token) headers.Authorization = 'Bearer ' + token;
    let body = opts.body;
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const response = await fetch(base + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: body
    });
    let payload = null;
    try { payload = await response.json(); } catch (e) { payload = null; }
    if (!response.ok || !payload || payload.code !== 0) {
      const error = new Error(payload && payload.message ? payload.message : '请求失败（' + response.status + '）');
      error.status = response.status;
      throw error;
    }
    return payload.data;
  }

  /* ---------------- 健康检查 / 登录态 ---------------- */
  async function checkHealth() {
    const node = $('apiStatus');
    node.className = 'api-status';
    node.textContent = '检测中…';
    try {
      await api('/api/canteens');
      node.className = 'api-status ok';
      node.textContent = '服务正常';
    } catch (e) {
      node.className = 'api-status bad';
      node.textContent = '连接失败';
    }
  }

  function showLoggedIn() {
    $('loginPanel').hidden = true;
    $('adminPanel').hidden = false;
    $('adminUser').hidden = false;
    $('adminAvatar').textContent = (me.nickname || me.username || '管').slice(0, 1);
    $('adminName').textContent = me.nickname || me.username;
    $('adminRole').textContent = me.role;
  }

  function clearSession() {
    token = '';
    me = null;
    removeRaw('tdgf.admin.token');
    $('adminUser').hidden = true;
    $('adminPanel').hidden = true;
    $('loginPanel').hidden = false;
  }

  async function restoreSession() {
    if (!token) return;
    try {
      me = await api('/api/auth/me');
      if (me && me.role === 'ADMIN') showLoggedIn();
      else clearSession();
    } catch (e) {
      clearSession();
    }
  }

  async function login(event) {
    event.preventDefault();
    $('loginError').textContent = '';
    const username = $('loginUsername').value.trim();
    const password = $('loginPassword').value;
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: { username: username, password: password }
      });
      if (!data.user || data.user.role !== 'ADMIN') {
        throw new Error('该账号不是管理员（ADMIN）');
      }
      token = data.token;
      me = data.user;
      writeRaw('tdgf.admin.token', token);
      showLoggedIn();
      await loadAll();
      toast('登录成功');
    } catch (e) {
      $('loginError').textContent = e.message;
    }
  }

  /* ---------------- 视图切换 ---------------- */
  function switchView(name) {
    document.querySelectorAll('.admin-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.view === name);
    });
    document.querySelectorAll('.admin-view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'view-' + name);
    });
    if (name === 'canteens') loadCanteens();
    if (name === 'dishes') {
      loadCanteens().then(function () { loadDishes(0); });
    }
  }

  /* ---------------- 目录 ---------------- */
  async function loadCanteens() {
    canteens = await api('/api/canteens');
    renderCanteens();
    fillCanteenSelects();
    return canteens;
  }

  function fillCanteenSelects() {
    const filter = $('dishCanteenFilter');
    const formSelect = $('dishCanteen');
    const filterValue = filter.value;
    const formValue = formSelect.value;
    filter.innerHTML = '<option value="">全部食堂</option>' + canteens.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
    }).join('');
    formSelect.innerHTML = canteens.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
    }).join('');
    filter.value = filterValue;
    if (canteens.some(function (c) { return String(c.id) === formValue; })) formSelect.value = formValue;
  }

  function renderCanteens() {
    $('canteenCount').textContent = canteens.length + ' 个';
    const list = $('canteenList');
    if (!canteens.length) {
      list.innerHTML = '<div class="empty">还没有食堂，先导入清单或手动新增。</div>';
      return;
    }
    list.innerHTML = canteens.map(function (c) {
      return '<div class="list-item">' +
        '<span class="avatar">' + esc((c.name || '食').slice(0, 1)) + '</span>' +
        '<div class="list-item-main"><strong>' + esc(c.name) + '</strong>' +
        '<em>' + esc(c.location || '未填写位置') + ' · #' + c.id + '</em></div>' +
        '<div class="row-actions">' +
        '<button class="mini-btn" data-edit-canteen="' + c.id + '" type="button">编辑</button>' +
        '<button class="mini-btn danger" data-del-canteen="' + c.id + '" data-name="' + esc(c.name) + '" type="button">删除</button>' +
        '</div></div>';
    }).join('');
  }

  function editCanteen(id) {
    const canteen = canteens.filter(function (c) { return String(c.id) === String(id); })[0];
    if (!canteen) return;
    $('canteenId').value = canteen.id;
    $('canteenName').value = canteen.name;
    $('canteenLocation').value = canteen.location || '';
    $('canteenFormTitle').textContent = '编辑食堂';
    $('canteenReset').hidden = false;
    $('canteenName').focus();
  }

  function resetCanteenForm() {
    $('canteenId').value = '';
    $('canteenName').value = '';
    $('canteenLocation').value = '';
    $('canteenFormTitle').textContent = '新增食堂';
    $('canteenReset').hidden = true;
  }

  async function submitCanteen(event) {
    event.preventDefault();
    const id = $('canteenId').value;
    const body = {
      name: $('canteenName').value.trim(),
      location: $('canteenLocation').value.trim()
    };
    if (!body.name) { toast('请填写食堂名称'); return; }
    try {
      if (id) await api('/api/admin/canteens/' + id, { method: 'PUT', body: body });
      else await api('/api/admin/canteens', { method: 'POST', body: body });
      toast(id ? '食堂已更新' : '食堂已新增');
      resetCanteenForm();
      await loadCanteens();
    } catch (e) {
      toast(e.message);
    }
  }

  async function deleteCanteen(id, name) {
    if (!window.confirm('删除「' + name + '」会同时删除其菜品和相关打卡，确定吗？')) return;
    try {
      await api('/api/admin/canteens/' + id, { method: 'DELETE' });
      toast('已删除食堂');
      await loadCanteens();
      await loadDishes(0);
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------------- 导入 ---------------- */
  function setFile(chosen) {
    file = chosen || null;
    $('fileName').textContent = file ? file.name : '选择 Excel 文件';
    $('previewBtn').disabled = !file;
    $('previewWrap').hidden = true;
    $('importActions').hidden = true;
    $('importSummary').hidden = true;
    $('importResult').hidden = true;
    previewData = null;
    selectedRows = new Set();
  }

  async function doPreview() {
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    $('previewBtn').disabled = true;
    $('previewBtn').textContent = '解析中…';
    try {
      previewData = await api('/api/admin/dishes/import/preview', { method: 'POST', body: form });
      renderPreview();
      toast('解析完成');
    } catch (e) {
      toast(e.message);
    } finally {
      $('previewBtn').disabled = false;
      $('previewBtn').textContent = '预览';
    }
  }

  const STATUS_TEXT = { ok: '可导入', partial: '部分重复', duplicate: '全部重复', invalid: '不可导入' };

  function renderPreview() {
    const data = previewData;
    $('importSummary').hidden = false;
    $('importSummary').innerHTML =
      box(data.totalRows, '数据行', '') +
      box(data.selectableRows, '可导入行', 'good') +
      box(data.invalidRows, '无效行', data.invalidRows ? 'bad' : '') +
      box(data.newDishes, '新增菜品', 'good') +
      box(data.duplicateDishes, '重复菜品', data.duplicateDishes ? 'warn' : '');

    selectedRows = new Set();
    const body = $('previewBody');
    body.innerHTML = data.rows.map(function (row) {
      const selectable = row.newCount > 0;
      if (selectable) selectedRows.add(row.rowIndex);
      const tags = row.dishes.map(function (dish) {
        return '<span class="dish-tag ' + (dish.status === 'duplicate' ? 'dup' : 'new') + '">' +
          esc(dish.name) + '</span>';
      }).join('');
      return '<tr>' +
        '<td class="col-check"><input type="checkbox" class="row-check" data-row="' + row.rowIndex + '"' +
        (selectable ? ' checked' : ' disabled') + '></td>' +
        '<td class="num">' + row.rowIndex + '</td>' +
        '<td>' + esc(row.canteen || '—') + '<div class="hint">' + esc(row.campus || '') + '</div></td>' +
        '<td>' + esc(row.floor || '—') + '</td>' +
        '<td>' + esc(row.stall || '—') + '</td>' +
        '<td><div class="dish-line">' + tags + '</div></td>' +
        '<td>' + esc(row.referencePrice || '—') + '</td>' +
        '<td><span class="status-pill ' + row.status + '">' + (STATUS_TEXT[row.status] || row.status) + '</span>' +
        '<div class="hint">' + esc(row.message || '') + '</div></td>' +
        '</tr>';
    }).join('');

    $('previewWrap').hidden = false;
    $('importActions').hidden = false;
    $('importResult').hidden = true;
    $('checkAll').checked = false;
    updateSelectedCount();
  }

  function box(value, label, tone) {
    return '<div class="sum-box ' + tone + '"><b>' + value + '</b><span>' + label + '</span></div>';
  }

  function updateSelectedCount() {
    $('selectedCount').textContent = '已选 ' + selectedRows.size + ' 行';
    $('importBtn').disabled = selectedRows.size === 0;
  }

  async function doImport() {
    if (!file || !selectedRows.size) return;
    const form = new FormData();
    form.append('file', file);
    form.append('rows', Array.from(selectedRows).sort(function (a, b) { return a - b; }).join(','));
    $('importBtn').disabled = true;
    $('importBtn').textContent = '导入中…';
    try {
      const result = await api('/api/admin/dishes/import', { method: 'POST', body: form });
      const node = $('importResult');
      node.hidden = false;
      node.className = 'import-result';
      node.innerHTML = '<strong>导入完成</strong>：' + result.importedRows + ' 行，' +
        result.importedDishes + ' 道菜，新建 ' + result.createdCanteens + ' 个食堂；' +
        '跳过重复 ' + result.skippedDishes + ' 道。' +
        (result.messages && result.messages.length
          ? '<ul>' + result.messages.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>'
          : '');
      toast('导入完成');
      await loadAll();
      await doPreview();
    } catch (e) {
      toast(e.message);
    } finally {
      $('importBtn').textContent = '导入选中行';
      $('importBtn').disabled = false;
    }
  }

  /* ---------------- 菜品 ---------------- */
  async function loadDishes(page) {
    const target = page == null ? dishes.page : page;
    const params = new URLSearchParams();
    params.set('page', String(Math.max(0, target)));
    params.set('size', '20');
    const canteenId = $('dishCanteenFilter').value;
    const keyword = $('dishKeyword').value.trim();
    if (canteenId) params.set('canteenId', canteenId);
    if (keyword) params.set('keyword', keyword);
    try {
      dishes = await api('/api/dishes?' + params.toString());
      renderDishes();
    } catch (e) {
      toast(e.message);
    }
  }

  function renderDishes() {
    const body = $('dishBody');
    if (!dishes.records.length) {
      body.innerHTML = '<tr><td colspan="7"><div class="empty">没有匹配的菜品</div></td></tr>';
    } else {
      body.innerHTML = dishes.records.map(function (dish) {
        return '<tr>' +
          '<td class="num">' + dish.id + '</td>' +
          '<td>' + esc(dish.canteenName) + '</td>' +
          '<td>' + esc(dish.stall || '—') + '<div class="hint">' + esc(dish.floor || '') + '</div></td>' +
          '<td><strong>' + esc(dish.name) + '</strong></td>' +
          '<td>' + esc(dish.referencePrice || (dish.price == null ? '—' : dish.price)) + '</td>' +
          '<td class="mono">' + esc(truncate(dish.flavor, 18) || '—') + '</td>' +
          '<td class="col-actions"><div class="row-actions">' +
          '<button class="mini-btn" data-edit-dish="' + dish.id + '" type="button">编辑</button>' +
          '<button class="mini-btn danger" data-del-dish="' + dish.id + '" data-name="' + esc(dish.name) + '" type="button">删除</button>' +
          '</div></td></tr>';
      }).join('');
    }
    const pages = Math.max(1, Math.ceil(dishes.total / dishes.size));
    $('dishPager').innerHTML =
      '<button class="mini-btn" id="dishPrev" type="button"' + (dishes.page <= 0 ? ' disabled' : '') + '>上一页</button>' +
      '<span class="hint">第 ' + (dishes.page + 1) + ' / ' + pages + ' 页 · 共 ' + dishes.total + ' 道</span>' +
      '<button class="mini-btn" id="dishNext" type="button"' + (dishes.page + 1 >= pages ? ' disabled' : '') + '>下一页</button>';
    $('dishPrev').onclick = function () { loadDishes(dishes.page - 1); };
    $('dishNext').onclick = function () { loadDishes(dishes.page + 1); };
  }

  function truncate(text, length) {
    const value = String(text || '');
    return value.length > length ? value.slice(0, length) + '…' : value;
  }

  function showDishForm(dish) {
    editingDish = dish || null;
    $('dishFormWrap').hidden = false;
    $('dishId').value = dish ? dish.id : '';
    $('dishCanteen').value = dish ? dish.canteenId : ($('dishCanteenFilter').value || (canteens[0] && canteens[0].id) || '');
    $('dishName').value = dish ? dish.name : '';
    $('dishStall').value = dish ? (dish.stall || '') : '';
    $('dishFloor').value = dish ? (dish.floor || '') : '';
    $('dishCampus').value = dish ? (dish.campus || '') : '';
    $('dishPrice').value = dish && dish.price != null ? dish.price : '';
    $('dishReferencePrice').value = dish ? (dish.referencePrice || '') : '';
    $('dishFlavor').value = dish ? (dish.flavor || '') : '';
    $('dishRecommendation').value = dish ? (dish.recommendation || '') : '';
    $('dishDataNature').value = dish ? (dish.dataNature || '') : '管理员录入';
    $('dishRemark').value = dish ? (dish.remark || '') : '';
    $('dishSubmit').textContent = dish ? '更新菜品' : '保存菜品';
    $('dishName').focus();
  }

  function hideDishForm() {
    editingDish = null;
    $('dishFormWrap').hidden = true;
    $('dishForm').reset();
    $('dishId').value = '';
  }

  async function submitDish(event) {
    event.preventDefault();
    const canteenId = $('dishCanteen').value;
    if (!canteenId) { toast('请先选择食堂'); return; }
    const priceText = $('dishPrice').value;
    const body = {
      canteenId: Number(canteenId),
      name: $('dishName').value.trim(),
      price: priceText === '' ? null : Number(priceText),
      campus: $('dishCampus').value.trim(),
      floor: $('dishFloor').value.trim(),
      stall: $('dishStall').value.trim(),
      flavor: $('dishFlavor').value.trim(),
      referencePrice: $('dishReferencePrice').value.trim(),
      recommendation: $('dishRecommendation').value.trim(),
      dataNature: $('dishDataNature').value.trim() || '管理员录入',
      remark: $('dishRemark').value.trim()
    };
    if (!body.name) { toast('请填写菜品名称'); return; }
    const wasEdit = !!editingDish;
    try {
      if (editingDish) await api('/api/admin/dishes/' + editingDish.id, { method: 'PUT', body: body });
      else await api('/api/admin/dishes', { method: 'POST', body: body });
      toast(wasEdit ? '菜品已更新' : '菜品已新增');
      hideDishForm();
      await loadDishes(wasEdit ? dishes.page : 0);
    } catch (e) {
      toast(e.message);
    }
  }

  async function deleteDish(id, name) {
    if (!window.confirm('确定删除「' + name + '」及其打卡记录吗？')) return;
    try {
      await api('/api/admin/dishes/' + id, { method: 'DELETE' });
      toast('已删除菜品');
      await loadDishes(dishes.page);
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------------- 全量加载 ---------------- */
  async function loadAll() {
    try {
      await loadCanteens();
      await loadDishes(0);
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $('apiBase').value = base;
    $('apiBase').addEventListener('change', function () {
      const value = $('apiBase').value.trim().replace(/\/$/, '');
      base = value || DEFAULT_BASE;
      writeRaw('tdgf.api.base', base);
      $('apiBase').value = base;
      clearSession();
      checkHealth();
    });

    $('loginForm').addEventListener('submit', login);
    $('logoutBtn').addEventListener('click', function () {
      clearSession();
      toast('已退出');
    });

    $('adminTabs').addEventListener('click', function (event) {
      const tab = event.target.closest('.admin-tab');
      if (tab) switchView(tab.dataset.view);
    });

    $('fileInput').addEventListener('change', function (event) {
      setFile(event.target.files && event.target.files[0]);
    });
    const drop = $('fileDrop');
    ['dragenter', 'dragover'].forEach(function (type) {
      drop.addEventListener(type, function (event) {
        event.preventDefault();
        drop.classList.add('drag');
      });
    });
    ['dragleave', 'drop'].forEach(function (type) {
      drop.addEventListener(type, function (event) {
        event.preventDefault();
        drop.classList.remove('drag');
      });
    });
    drop.addEventListener('drop', function (event) {
      const dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (dropped) setFile(dropped);
    });

    $('previewBtn').addEventListener('click', doPreview);
    $('importBtn').addEventListener('click', doImport);
    $('previewBody').addEventListener('change', function (event) {
      const check = event.target.closest('.row-check');
      if (!check) return;
      const row = Number(check.dataset.row);
      if (check.checked) selectedRows.add(row);
      else selectedRows.delete(row);
      updateSelectedCount();
    });
    $('checkAll').addEventListener('change', function (event) {
      const checked = event.target.checked;
      document.querySelectorAll('.row-check').forEach(function (check) {
        if (check.disabled) return;
        check.checked = checked;
        const row = Number(check.dataset.row);
        if (checked) selectedRows.add(row);
        else selectedRows.delete(row);
      });
      updateSelectedCount();
    });

    $('canteenForm').addEventListener('submit', submitCanteen);
    $('canteenReset').addEventListener('click', resetCanteenForm);
    $('canteenList').addEventListener('click', function (event) {
      const edit = event.target.closest('[data-edit-canteen]');
      if (edit) { editCanteen(edit.dataset.editCanteen); return; }
      const del = event.target.closest('[data-del-canteen]');
      if (del) deleteCanteen(del.dataset.delCanteen, del.dataset.name);
    });

    $('dishNew').addEventListener('click', function () { showDishForm(null); });
    $('dishCancel').addEventListener('click', hideDishForm);
    $('dishForm').addEventListener('submit', submitDish);
    $('dishSearch').addEventListener('click', function () { loadDishes(0); });
    $('dishKeyword').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); loadDishes(0); }
    });
    $('dishCanteenFilter').addEventListener('change', function () { loadDishes(0); });
    $('dishBody').addEventListener('click', function (event) {
      const edit = event.target.closest('[data-edit-dish]');
      if (edit) {
        const dish = dishes.records.filter(function (d) { return String(d.id) === edit.dataset.editDish; })[0];
        if (dish) showDishForm(dish);
        return;
      }
      const del = event.target.closest('[data-del-dish]');
      if (del) deleteDish(del.dataset.delDish, del.dataset.name);
    });
  }

  /* ---------------- 启动 ---------------- */
  bind();
  checkHealth();
  restoreSession();
})();
