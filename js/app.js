/* 思雨食品 · 数字化办公平台 前端逻辑（原生 JS，零依赖） */
const $ = (s) => document.querySelector(s);
const state = { token: localStorage.getItem('siyu_token') || '', user: null, module: 'dashboard', imChannel: 1, mailFolder: 'inbox', oaTab: 'approvals' };
const MODULE_CODES = ['portal', 'dashboard', 'im', 'mail', 'oa', 'culture', 'stores', 'products', 'purchase', 'sales', 'inventory', 'platform'];
const validModule = (c) => MODULE_CODES.includes(c) ? c : '';

async function api(path, options = {}) {
  const opt = { method: options.method || 'GET', headers: { 'Content-Type': 'application/json' }, ...options };
  if (state.token) opt.headers.Authorization = `Bearer ${state.token}`;
  const resp = await fetch(path, opt);
  const json = await resp.json().catch(() => ({ code: 500, message: '响应解析失败' }));
  if (resp.status === 401) { state.token = ''; localStorage.removeItem('siyu_token'); showLogin(); throw new Error('未登录'); }
  if (json.code !== 200) throw new Error(json.message || '请求失败');
  return json.data;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 登录 / 框架 ---------- */
function showLogin() {
  $('#login-view').classList.remove('hidden');
  $('#app-view').classList.add('hidden');
}
function showApp() {
  $('#login-view').classList.add('hidden');
  $('#app-view').classList.remove('hidden');
  renderNav();
  switchModule(state.module);
}

function renderNav() {
  const items = [
    ['portal', '公司主页', '⌂'], ['dashboard', '经营工作台', '▦'], ['im', '企业即时通', '✆'],
    ['mail', '企业邮箱', '✉'], ['oa', 'OA 智能办公', '✎'], ['culture', '企业文化', '♥'],
    ['stores', '连锁门店', '▤'], ['products', '商品档案', '▥'], ['purchase', '采购管理', '☷'],
    ['sales', '销售管理', '☰'], ['inventory', '库存管理', '▧'], ['platform', '平台管理', '⚿']
  ];
  $('#side-nav').innerHTML = items.map(([code, name, icon]) =>
    `<a href="javascript:;" data-mod="${code}" class="${state.module === code ? 'active' : ''}"><span class="icon">${icon}</span>${name}</a>`).join('');
  document.querySelectorAll('#side-nav a').forEach((a) => a.addEventListener('click', () => { switchModule(a.dataset.mod); closeSidebar(); }));
}

function openSidebar() { $('.sidebar').classList.add('open'); $('#scrim').classList.add('show'); }
function closeSidebar() { $('.sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); }

function switchModule(code) {
  state.module = code;
  if (location.hash !== '#' + code) history.replaceState(null, '', '#' + code);
  document.querySelectorAll('#side-nav a').forEach((a) => a.classList.toggle('active', a.dataset.mod === code));
  const titles = { portal: '公司主页', dashboard: '经营工作台', im: '企业即时通', mail: '企业邮箱', oa: 'OA 智能办公', culture: '企业文化', stores: '连锁门店（20 家超市）', products: '商品档案', purchase: '采购管理', sales: '销售管理', inventory: '库存管理', platform: '平台管理' };
  $('#page-title').textContent = titles[code] || '经营工作台';
  const renderers = { portal: renderPortal, dashboard: renderDashboard, im: renderIM, mail: renderMail, oa: renderOA, culture: renderCulture, stores: renderStores, products: renderProducts, purchase: renderPurchase, sales: renderSales, inventory: renderInventory, platform: renderPlatform };
  (renderers[code] || renderDashboard)();
}

/* ---------- 各模块渲染 ---------- */
async function renderDashboard() {
  const c = $('#content');
  c.innerHTML = '<div class="cards"><div class="stat-card">加载中…</div></div>';
  const s = await api('/api/stats/overview');
  c.innerHTML = `
    <div class="cards">
      <div class="stat-card"><div class="label">连锁门店</div><div class="num">${s.stores}</div></div>
      <div class="stat-card"><div class="label">在售商品</div><div class="num">${s.products}</div></div>
      <div class="stat-card"><div class="label">待审批</div><div class="num">${s.pending}</div></div>
      <div class="stat-card"><div class="label">未读邮件</div><div class="num">${s.unread}</div></div>
      <div class="stat-card"><div class="label">销售总额（元）</div><div class="num">${Number(s.salesAmt).toLocaleString()}</div></div>
      <div class="stat-card"><div class="label">采购总额（元）</div><div class="num">${Number(s.purchaseAmt).toLocaleString()}</div></div>
    </div>
    <div class="grid-2">
      <div class="panel"><h3>低库存预警</h3><div class="table-wrap">${lowStockTable(s.lowStock)}</div></div>
      <div class="panel"><h3>门店销售排行</h3><div class="table-wrap">${byStoreTable(s.byStore)}</div></div>
    </div>`;
}

function lowStockTable(rows) {
  if (!rows.length) return '<p class="form-msg">暂无低库存商品</p>';
  return `<table class="tbl"><thead><tr><th>编码</th><th>商品</th><th>库存</th><th>安全库存</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${r.stock}</td><td>${r.safety}</td></tr>`).join('')}</tbody></table>`;
}
function byStoreTable(rows) {
  return `<table class="tbl"><thead><tr><th>门店</th><th>销售额（元）</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${Number(r.amt).toLocaleString()}</td></tr>`).join('')}</tbody></table>`;
}

/* ---- 即时通 ---- */
async function renderIM() {
  const c = $('#content');
  c.innerHTML = `<div class="im-layout">
    <div class="im-channels" id="im-channels"></div>
    <div class="im-chat">
      <div id="im-messages" class="im-messages"></div>
      <form id="im-form" class="im-input"><input id="im-text" placeholder="输入消息…" autocomplete="off" /><button class="btn primary" type="submit">发送</button></form>
    </div></div>`;
  const channels = await api('/api/im/channels');
  $('#im-channels').innerHTML = channels.map((ch) =>
    `<div class="im-channel ${ch.id === state.imChannel ? 'active' : ''}" data-id="${ch.id}">${esc(ch.name)}</div>`).join('');
  document.querySelectorAll('.im-channel').forEach((el) => el.addEventListener('click', () => { state.imChannel = Number(el.dataset.id); renderIM(); }));
  await loadIMMessages();
  $('#im-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('#im-text').value.trim();
    if (!text) return;
    await api(`/api/im/channels/${state.imChannel}/messages`, { method: 'POST', body: JSON.stringify({ content: text }) });
    $('#im-text').value = '';
    loadIMMessages();
  });
}
async function loadIMMessages() {
  const msgs = await api(`/api/im/channels/${state.imChannel}/messages`);
  $('#im-messages').innerHTML = msgs.map((m) =>
    `<div class="msg"><div class="sender">${esc(m.sender)} · ${esc(m.created_at)}</div><div class="bubble">${esc(m.content)}</div></div>`).join('');
  $('#im-messages').scrollTop = $('#im-messages').scrollHeight;
}

/* ---- 邮箱 ---- */
async function renderMail() {
  const c = $('#content');
  c.innerHTML = `
    <div class="mail-tabs">
      <button class="tab ${state.mailFolder === 'inbox' ? 'active' : ''}" data-f="inbox">收件箱</button>
      <button class="tab ${state.mailFolder === 'sent' ? 'active' : ''}" data-f="sent">已发送</button>
      <button class="tab ${state.mailFolder === 'draft' ? 'active' : ''}" data-f="draft">草稿</button>
    </div>
    <div id="mail-list"></div>
    <div class="panel"><h3>写邮件</h3>
      <form id="mail-form">
        <div class="field"><label>收件人</label><input id="m-to" placeholder="name@siyufood.local" /></div>
        <div class="field"><label>主题</label><input id="m-subject" placeholder="邮件主题" /></div>
        <div class="field"><label>正文</label><textarea id="m-body" rows="4"></textarea></div>
        <button class="btn primary" type="submit">发送</button>
      </form>
    </div>`;
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { state.mailFolder = b.dataset.f; renderMail(); }));
  await loadMails();
  $('#mail-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await api('/api/mails', { method: 'POST', body: JSON.stringify({ receiver: $('#m-to').value, subject: $('#m-subject').value, body: $('#m-body').value }) });
    renderMail();
  });
}
async function loadMails() {
  const mails = await api(`/api/mails?folder=${state.mailFolder}`);
  $('#mail-list').innerHTML = mails.length ? mails.map((m) => `
    <div class="mail-item">
      <div class="subject">${esc(m.subject)}</div>
      <div class="meta">发件人：${esc(m.sender)}　时间：${esc(m.created_at)}　${m.is_read ? '' : '<span class="badge warn">未读</span>'}</div>
      <div>${esc(m.body)}</div>
    </div>`).join('') : '<p class="form-msg">暂无邮件</p>';
}

/* ---- OA ---- */
async function renderOA() {
  const c = $('#content');
  c.innerHTML = `
    <div class="tabs">
      <button class="tab ${state.oaTab === 'approvals' ? 'active' : ''}" data-t="approvals">审批</button>
      <button class="tab ${state.oaTab === 'announcements' ? 'active' : ''}" data-t="announcements">公告</button>
      <button class="tab ${state.oaTab === 'schedules' ? 'active' : ''}" data-t="schedules">日程</button>
      <button class="tab ${state.oaTab === 'attendance' ? 'active' : ''}" data-t="attendance">考勤</button>
    </div>
    <div id="oa-body"></div>`;
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { state.oaTab = b.dataset.t; renderOA(); }));
  if (state.oaTab === 'approvals') renderApprovals();
  else if (state.oaTab === 'announcements') renderAnnouncements();
  else if (state.oaTab === 'schedules') renderSchedules();
  else renderAttendance();
}

async function renderApprovals() {
  const rows = await api('/api/oa/approvals');
  const badge = { pending: 'warn', approved: 'ok', rejected: 'err' };
  $('#oa-body').innerHTML = `
    <div class="panel"><h3>提交审批</h3>
      <form id="ap-form">
        <div class="form-row">
          <div class="field"><label>类型</label><select id="ap-type"><option>采购申请</option><option>费用报销</option><option>请假申请</option><option>其他</option></select></div>
          <div class="field"><label>金额（元）</label><input id="ap-amount" type="number" value="0" /></div>
        </div>
        <div class="field"><label>标题</label><input id="ap-title" placeholder="审批标题" /></div>
        <div class="field"><label>事由明细</label><textarea id="ap-detail" rows="3"></textarea></div>
        <button class="btn primary" type="submit">提交</button>
      </form>
    </div>
    <div class="panel"><div class="table-wrap"><table class="tbl">
      <thead><tr><th>单号</th><th>类型</th><th>标题</th><th>申请人</th><th>金额</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td>${esc(r.code)}</td><td>${esc(r.type)}</td><td>${esc(r.title)}</td><td>${esc(r.applicant)}</td>
        <td>${Number(r.amount).toLocaleString()}</td>
        <td><span class="badge ${badge[r.status] || 'gray'}">${{ pending: '待审批', approved: '已通过', rejected: '已驳回' }[r.status] || r.status}</span></td>
        <td>${r.status === 'pending' ? `<button class="btn sm primary" data-act="approve" data-id="${r.id}">通过</button> <button class="btn sm danger" data-act="reject" data-id="${r.id}">驳回</button>` : '—'}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  $('#ap-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await api('/api/oa/approvals', { method: 'POST', body: JSON.stringify({ type: $('#ap-type').value, amount: Number($('#ap-amount').value), title: $('#ap-title').value, detail: $('#ap-detail').value }) });
    renderApprovals();
  });
  document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async () => {
    const act = b.dataset.act;
    await api(`/api/oa/approvals/${b.dataset.id}/${act}`, { method: 'PUT' });
    renderApprovals();
  }));
}

async function renderAnnouncements() {
  const rows = await api('/api/oa/announcements');
  $('#oa-body').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>标题</th><th>分类</th><th>发布人</th><th>时间</th><th>置顶</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.category)}</td><td>${esc(r.publisher)}</td><td>${esc(r.created_at)}</td><td>${r.top ? '★' : ''}</td></tr>`).join('')}</tbody>
  </table></div></div>`;
}

async function renderSchedules() {
  const rows = await api('/api/oa/schedules');
  $('#oa-body').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>日程</th><th>负责人</th><th>开始</th><th>结束</th><th>地点</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.owner)}</td><td>${esc(r.start_at)}</td><td>${esc(r.end_at)}</td><td>${esc(r.place)}</td></tr>`).join('')}</tbody>
  </table></div></div>`;
}

async function renderAttendance() {
  const rows = await api('/api/oa/attendance');
  $('#oa-body').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>员工</th><th>日期</th><th>上班打卡</th><th>下班打卡</th><th>状态</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.emp)}</td><td>${esc(r.day)}</td><td>${esc(r.check_in)}</td><td>${esc(r.check_out)}</td><td><span class="badge ${r.status === '正常' ? 'ok' : 'warn'}">${esc(r.status)}</span></td></tr>`).join('')}</tbody>
  </table></div></div>`;
}

/* ---- 企业文化 ---- */
async function renderCulture() {
  const rows = await api('/api/culture/articles');
  $('#content').innerHTML = `<div class="article-grid">${rows.map((a) => `
    <div class="article-card">
      <span class="badge gray">${esc(a.kind)}</span>
      <h4 style="margin-top:10px">${esc(a.title)}</h4>
      <div class="summary">${esc(a.summary)}</div>
      <div class="meta"><span>作者：${esc(a.author)}</span><button class="btn sm ghost" data-like="${a.id}">♥ ${a.likes}</button></div>
    </div>`).join('')}</div>`;
  document.querySelectorAll('[data-like]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/culture/articles/${b.dataset.like}/like`, { method: 'POST' });
    renderCulture();
  }));
}

/* ---- 进销存通用表格 ---- */
async function renderStores() {
  const rows = await api('/api/stores');
  $('#content').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>编码</th><th>门店名称</th><th>店长</th><th>联系电话</th><th>地址</th><th>面积㎡</th><th>状态</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.manager)}</td><td>${esc(r.phone)}</td><td>${esc(r.address)}</td><td>${r.area}</td><td><span class="badge ${r.status === '营业中' ? 'ok' : 'warn'}">${esc(r.status)}</span></td></tr>`).join('')}</tbody>
  </table></div></div>`;
}
async function renderProducts() {
  const rows = await api('/api/products');
  $('#content').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>编码</th><th>商品名称</th><th>规格</th><th>单位</th><th>售价</th><th>成本</th><th>库存</th><th>安全库存</th><th>分类</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.spec)}</td><td>${esc(r.unit)}</td><td>${r.price}</td><td>${r.cost}</td><td>${r.stock}</td><td>${r.safety}</td><td>${esc(r.category)}</td></tr>`).join('')}</tbody>
  </table></div></div>`;
}
async function renderPurchase() {
  const rows = await api('/api/purchase');
  $('#content').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>单号</th><th>门店</th><th>供应商</th><th>状态</th><th>金额</th><th>经办人</th><th>备注</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.store_name)}</td><td>${esc(r.partner_name)}</td><td><span class="badge gray">${esc(r.status)}</span></td><td>${Number(r.total).toLocaleString()}</td><td>${esc(r.creator)}</td><td>${esc(r.remark)}</td></tr>`).join('')}</tbody>
  </table></div></div>`;
}
async function renderSales() {
  const rows = await api('/api/sales');
  $('#content').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>单号</th><th>门店</th><th>客户</th><th>状态</th><th>金额</th><th>经办人</th><th>备注</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.store_name)}</td><td>${esc(r.partner_name)}</td><td><span class="badge gray">${esc(r.status)}</span></td><td>${Number(r.total).toLocaleString()}</td><td>${esc(r.creator)}</td><td>${esc(r.remark)}</td></tr>`).join('')}</tbody>
  </table></div></div>`;
}
async function renderInventory() {
  const rows = await api('/api/stock');
  $('#content').innerHTML = `<div class="panel"><div class="table-wrap"><table class="tbl">
    <thead><tr><th>门店</th><th>商品</th><th>类型</th><th>数量</th><th>结存</th><th>备注</th><th>时间</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.store_name)}</td><td>${esc(r.product_name)}</td><td>${esc(r.type)}</td><td>${r.qty}</td><td>${r.balance}</td><td>${esc(r.remark)}</td><td>${esc(r.created_at)}</td></tr>`).join('')}</tbody>
  </table></div></div>`;
}

/* ---- 平台管理 ---- */
async function renderPlatform() {
  const [emps, partners] = await Promise.all([api('/api/employees'), api('/api/partners')]);
  $('#content').innerHTML = `
    <div class="grid-2">
      <div class="panel"><h3>员工名录（${emps.length}）</h3><div class="table-wrap"><table class="tbl">
        <thead><tr><th>工号</th><th>姓名</th><th>部门</th><th>岗位</th><th>状态</th></tr></thead>
        <tbody>${emps.map((e) => `<tr><td>${esc(e.emp_no)}</td><td>${esc(e.name)}</td><td>${esc(e.dept)}</td><td>${esc(e.position)}</td><td>${esc(e.status)}</td></tr>`).join('')}</tbody>
      </table></div></div>
      <div class="panel"><h3>往来单位（${partners.length}）</h3><div class="table-wrap"><table class="tbl">
        <thead><tr><th>编码</th><th>名称</th><th>类型</th><th>联系人</th><th>余额</th></tr></thead>
        <tbody>${partners.map((p) => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td>${p.type === 'customer' ? '客户' : '供应商'}</td><td>${esc(p.contact)}</td><td>${Number(p.balance).toLocaleString()}</td></tr>`).join('')}</tbody>
      </table></div></div>
    </div>`;
}

/* ---- 公司主页（外链公开页） ---- */
function renderPortal() {
  $('#content').innerHTML = `<div class="panel">
    <h3>公司主页</h3>
    <p style="margin-bottom:12px">对外公开的企业官网主页，无需登录即可访问。</p>
    <a class="btn primary" href="portal.html" target="_blank">打开公司主页 ↗</a>
  </div>`;
}

/* ---------- 助手抽屉 ---------- */
function bindAI() {
  $('#ai-open').addEventListener('click', () => $('#ai-drawer').classList.remove('hidden'));
  $('#ai-close').addEventListener('click', () => $('#ai-drawer').classList.add('hidden'));
  $('#ai-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('#ai-text').value.trim();
    if (!text) return;
    appendAI('user', text);
    $('#ai-text').value = '';
    const data = await api('/api/assistant/chat', { method: 'POST', body: JSON.stringify({ message: text }) });
    appendAI('assistant', data.reply);
  });
}
function appendAI(role, text) {
  const box = $('#ai-messages');
  box.insertAdjacentHTML('beforeend', `<div class="ai-msg ${role}"><div class="bubble">${esc(text)}</div></div>`);
  box.scrollTop = box.scrollHeight;
}

/* ---------- 启动 ---------- */
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-msg').textContent = '';
  try {
    const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: $('#login-user').value.trim(), password: $('#login-pass').value }) });
    state.token = data.token; state.user = data.user;
    localStorage.setItem('siyu_token', state.token);
    $('#user-name').textContent = data.user.name;
    showApp();
  } catch (err) { $('#login-msg').textContent = err.message; }
});

$('#logout').addEventListener('click', async () => {
  try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
  state.token = ''; localStorage.removeItem('siyu_token'); closeSidebar(); showLogin();
});
$('#menu-toggle').addEventListener('click', () => {
  if ($('.sidebar').classList.contains('open')) closeSidebar(); else openSidebar();
});
$('#scrim').addEventListener('click', closeSidebar);

bindAI();
const initMod = validModule(location.hash.slice(1));
if (initMod) state.module = initMod;
window.addEventListener('hashchange', () => {
  const m = validModule(location.hash.slice(1));
  if (m && m !== state.module) switchModule(m);
});
if (state.token) {
  api('/api/auth/me').then((u) => { state.user = u; $('#user-name').textContent = u.name; showApp(); }).catch(showLogin);
} else { showLogin(); }
