/* 静态 API：拦截 /api/* 请求，在浏览器内存中重放后端业务规则。
   GitHub Pages 无后端，本文件提供离线演示所需的全部数据与逻辑。
   版权所有 © 2026 石门思雨食品有限公司 */
(function () {
  'use strict';

  const realFetch = window.fetch.bind(window);
  const STATIC_TOKEN = 'siyu-static-token';
  let currentUser = null;

  const DB = JSON.parse(JSON.stringify(window.SIYU_DATA));
  const nextId = (arr) => (arr.length ? Math.max(...arr.map((x) => x.id)) + 1 : 1);

  const BRAND = {
    company: '石门思雨食品有限公司',
    platform: '思雨食品 · 企业数字化办公平台',
    team: '思雨研发中心',
    copyright: '© 2026 石门思雨食品有限公司 版权所有',
    short: '思雨食品',
    domain: 'siyufood.local',
    slogan: '匠心食品 · 数字思雨'
  };
  const MODULES = [
    { code: 'portal', name: '公司主页', icon: '⌂' },
    { code: 'dashboard', name: '经营工作台', icon: '▦' },
    { code: 'im', name: '企业即时通', icon: '✆' },
    { code: 'mail', name: '企业邮箱', icon: '✉' },
    { code: 'oa', name: 'OA 智能办公', icon: '✎' },
    { code: 'culture', name: '企业文化', icon: '♥' },
    { code: 'stores', name: '连锁门店', icon: '▤' },
    { code: 'products', name: '商品档案', icon: '▥' },
    { code: 'purchase', name: '采购管理', icon: '☷' },
    { code: 'sales', name: '销售管理', icon: '☰' },
    { code: 'inventory', name: '库存管理', icon: '▧' },
    { code: 'platform', name: '平台管理', icon: '⚿' }
  ];

  function ok(data, message) { return { code: 200, message: message || 'ok', data }; }
  function fail(code, message) { return { code, message, data: null }; }
  function jsonResponse(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    }));
  }
  function readBody(init) { try { return init && init.body ? JSON.parse(init.body) : {}; } catch (e) { return {}; } }

  const storeName = (id) => { const r = DB.stores.find((x) => x.id === id); return r ? r.name : ''; };
  const partnerName = (id) => { const r = DB.partners.find((x) => x.id === id); return r ? r.name : ''; };
  const productName = (id) => { const r = DB.products.find((x) => x.id === id); return r ? r.name : ''; };

  const PUBLIC = ['/api/auth/login', '/api/platform/info', '/api/portal/info', '/api/portal/news'];

  function crud(table, searchCols) {
    return {
      list(query) {
        let rows = DB[table];
        const kw = (query.get('keyword') || '').trim();
        if (kw && searchCols.length) {
          rows = rows.filter((r) => searchCols.some((c) => String(r[c] || '').includes(kw)));
        }
        return jsonResponse(ok([...rows].reverse()));
      },
      get(id) { const r = DB[table].find((x) => x.id === id); return r ? jsonResponse(ok(r)) : jsonResponse(fail(404, '记录不存在'), 404); },
      create(body) {
        const row = { id: nextId(DB[table]), ...body, created_at: new Date().toLocaleString('zh-CN') };
        DB[table].push(row); return jsonResponse(ok(row, '创建成功'));
      },
      update(id, body) {
        const row = DB[table].find((x) => x.id === id);
        if (row) Object.assign(row, body);
        return jsonResponse(ok(row, '更新成功'));
      },
      remove(id) { DB[table] = DB[table].filter((x) => x.id !== id); return jsonResponse(ok(null, '删除成功')); }
    };
  }

  function route(pathname, method, query, body) {
    // ---- 认证 ----
    if (pathname === '/api/auth/login' && method === 'POST') {
      const u = DB.users.find((x) => x.username === String(body.username || '').trim() && x.password === String(body.password || ''));
      if (!u) return jsonResponse(fail(401, '账号或密码错误'), 401);
      currentUser = { id: u.id, username: u.username, name: u.name, role: u.role, dept: u.dept, mail: u.mail };
      return jsonResponse(ok({ token: STATIC_TOKEN, user: currentUser }, '登录成功'));
    }
    if (pathname === '/api/auth/me' && method === 'GET') return jsonResponse(ok(currentUser));
    if (pathname === '/api/auth/logout' && method === 'POST') { currentUser = null; return jsonResponse(ok(null, '已退出登录')); }

    // ---- 平台信息 / 主页 ----
    if (pathname === '/api/platform/info') return jsonResponse(ok({ brand: BRAND, modules: MODULES, ports: { backend: 9998, gateway: 9999, web: 9997, mobile: 9996 } }));
    if (pathname === '/api/portal/info') return jsonResponse(ok(DB.portalInfo));
    if (pathname === '/api/portal/news') return jsonResponse(ok([...DB.portalNews].reverse()));

    // ---- 员工 / 往来单位 ----
    if (pathname === '/api/employees') return jsonResponse(ok(DB.employees));
    if (pathname === '/api/partners') return jsonResponse(ok(DB.partners));

    // ---- 即时通 ----
    if (pathname === '/api/im/channels') {
      if (method === 'GET') return jsonResponse(ok(DB.imChannels));
      if (method === 'POST') {
        const row = { id: nextId(DB.imChannels), code: 'CH' + Date.now(), name: body.name || '新群组', kind: body.kind || 'group', members: body.members || '' };
        DB.imChannels.push(row); return jsonResponse(ok(row, '群组已创建'));
      }
    }
    let m = pathname.match(/^\/api\/im\/channels\/(\d+)\/messages$/);
    if (m) {
      const cid = Number(m[1]);
      if (method === 'GET') return jsonResponse(ok(DB.imMessages.filter((x) => x.channel_id === cid)));
      if (method === 'POST') {
        const row = { id: nextId(DB.imMessages), channel_id: cid, sender: (currentUser && currentUser.name) || 'admin', content: body.content || '', created_at: new Date().toLocaleString('zh-CN') };
        DB.imMessages.push(row); return jsonResponse(ok(row, '发送成功'));
      }
    }

    // ---- 邮箱 ----
    if (pathname === '/api/mails/unread') {
      return jsonResponse(ok({ unread: DB.mails.filter((x) => x.folder === 'inbox' && !x.is_read).length }));
    }
    if (pathname === '/api/mails') {
      if (method === 'GET') {
        const folder = query.get('folder') || 'inbox';
        return jsonResponse(ok(DB.mails.filter((x) => x.folder === folder).reverse()));
      }
      if (method === 'POST') {
        const me = (currentUser && currentUser.mail) || 'admin@siyufood.local';
        DB.mails.push({ id: nextId(DB.mails), folder: 'sent', sender: me, receiver: body.receiver || '', subject: body.subject || '(无主题)', body: body.body || '', is_read: 1, created_at: new Date().toLocaleString('zh-CN') });
        DB.mails.push({ id: nextId(DB.mails), folder: 'inbox', sender: body.receiver || 'external', receiver: me, subject: body.subject || '(无主题)', body: body.body || '', is_read: 0, created_at: new Date().toLocaleString('zh-CN') });
        return jsonResponse(ok(null, '邮件已发送'));
      }
    }
    m = pathname.match(/^\/api\/mails\/(\d+)$/);
    if (m) {
      const id = Number(m[1]);
      if (method === 'PUT') { const r = DB.mails.find((x) => x.id === id); if (r) r.is_read = body.is_read ?? 1; return jsonResponse(ok(null, '已更新')); }
      if (method === 'DELETE') { DB.mails = DB.mails.filter((x) => x.id !== id); return jsonResponse(ok(null, '已删除')); }
    }

    // ---- OA 审批 ----
    if (pathname === '/api/oa/approvals') {
      if (method === 'GET') return jsonResponse(ok([...DB.approvals].reverse()));
      if (method === 'POST') {
        const row = { id: nextId(DB.approvals), code: 'AP' + Date.now(), type: body.type || '其他', title: body.title || '未命名审批', applicant: (currentUser && currentUser.name) || 'admin', status: 'pending', amount: body.amount || 0, detail: body.detail || '', created_at: new Date().toLocaleString('zh-CN') };
        DB.approvals.push(row); return jsonResponse(ok(row, '审批已提交'));
      }
    }
    m = pathname.match(/^\/api\/oa\/approvals\/(\d+)\/(approve|reject)$/);
    if (m) {
      const row = DB.approvals.find((x) => x.id === Number(m[1]));
      if (row) row.status = m[2] === 'approve' ? 'approved' : 'rejected';
      return jsonResponse(ok(null, m[2] === 'approve' ? '已通过' : '已驳回'));
    }

    // ---- OA 公告 / 日程 / 考勤 ----
    let cr = crud('announcements', ['title', 'category']);
    if (pathname === '/api/oa/announcements') return method === 'GET' ? cr.list(query) : cr.create(body);
    m = pathname.match(/^\/api\/oa\/announcements\/(\d+)$/);
    if (m) return method === 'PUT' ? cr.update(Number(m[1]), body) : cr.remove(Number(m[1]));

    cr = crud('schedules', ['title', 'place']);
    if (pathname === '/api/oa/schedules') return method === 'GET' ? cr.list(query) : cr.create(body);
    m = pathname.match(/^\/api\/oa\/schedules\/(\d+)$/);
    if (m) return method === 'PUT' ? cr.update(Number(m[1]), body) : cr.remove(Number(m[1]));

    cr = crud('attendance', ['emp', 'day']);
    if (pathname === '/api/oa/attendance') return method === 'GET' ? cr.list(query) : cr.create(body);
    m = pathname.match(/^\/api\/oa\/attendance\/(\d+)$/);
    if (m) return method === 'PUT' ? cr.update(Number(m[1]), body) : cr.remove(Number(m[1]));

    // ---- 企业文化 ----
    if (pathname === '/api/culture/articles') {
      if (method === 'GET') return jsonResponse(ok(DB.cultureArticles));
      if (method === 'POST') return crud('cultureArticles', ['title', 'kind']).create(body);
    }
    m = pathname.match(/^\/api\/culture\/articles\/(\d+)\/like$/);
    if (m) { const r = DB.cultureArticles.find((x) => x.id === Number(m[1])); if (r) r.likes += 1; return jsonResponse(ok(r, '点赞成功')); }
    m = pathname.match(/^\/api\/culture\/articles\/(\d+)$/);
    if (m) {
      const id = Number(m[1]);
      if (method === 'PUT') return crud('cultureArticles').update(id, body);
      if (method === 'DELETE') return crud('cultureArticles').remove(id);
    }

    // ---- 门店 / 商品 ----
    if (pathname === '/api/stores') return method === 'GET' ? crud('stores', ['name', 'code', 'manager']).list(query) : crud('stores').create(body);
    m = pathname.match(/^\/api\/stores\/(\d+)$/);
    if (m) { const id = Number(m[1]); return method === 'PUT' ? crud('stores').update(id, body) : method === 'DELETE' ? crud('stores').remove(id) : crud('stores').get(id); }

    if (pathname === '/api/products') return method === 'GET' ? crud('products', ['name', 'code', 'category']).list(query) : crud('products').create(body);
    m = pathname.match(/^\/api\/products\/(\d+)$/);
    if (m) { const id = Number(m[1]); return method === 'PUT' ? crud('products').update(id, body) : method === 'DELETE' ? crud('products').remove(id) : crud('products').get(id); }

    // ---- 采购 / 销售 / 库存 ----
    if (pathname === '/api/purchase') {
      if (method === 'GET') return jsonResponse(ok(DB.purchaseOrders.map((o) => ({ ...o, store_name: storeName(o.store_id), partner_name: partnerName(o.partner_id) }))));
      const row = { id: nextId(DB.purchaseOrders), code: 'PO' + Date.now(), store_id: body.store_id || null, partner_id: body.partner_id || null, status: 'draft', total: body.total || 0, creator: (currentUser && currentUser.name) || 'admin', remark: body.remark || '', created_at: new Date().toLocaleString('zh-CN') };
      DB.purchaseOrders.push(row); return jsonResponse(ok(row, '采购单已创建'));
    }
    if (pathname === '/api/sales') {
      if (method === 'GET') return jsonResponse(ok(DB.salesOrders.map((o) => ({ ...o, store_name: storeName(o.store_id), partner_name: partnerName(o.partner_id) }))));
      const row = { id: nextId(DB.salesOrders), code: 'SO' + Date.now(), store_id: body.store_id || null, partner_id: body.partner_id || null, status: 'draft', total: body.total || 0, creator: (currentUser && currentUser.name) || 'admin', remark: body.remark || '', created_at: new Date().toLocaleString('zh-CN') };
      DB.salesOrders.push(row); return jsonResponse(ok(row, '销售单已创建'));
    }
    if (pathname === '/api/stock') {
      return jsonResponse(ok(DB.stockRecords.map((r) => ({ ...r, store_name: storeName(r.store_id), product_name: productName(r.product_id) })).reverse()));
    }

    // ---- 工作台统计 ----
    if (pathname === '/api/stats/overview') {
      const lowStock = DB.products.filter((p) => p.stock <= p.safety).map(({ code, name, stock, safety }) => ({ code, name, stock, safety }));
      const byStore = DB.stores.map((s) => ({ name: s.name, amt: DB.salesOrders.filter((o) => o.store_id === s.id).reduce((a, o) => a + Number(o.total || 0), 0) })).sort((a, b) => b.amt - a.amt).slice(0, 8);
      return jsonResponse(ok({
        stores: DB.stores.length,
        products: DB.products.length,
        pending: DB.approvals.filter((x) => x.status === 'pending').length,
        unread: DB.mails.filter((x) => x.folder === 'inbox' && !x.is_read).length,
        salesAmt: DB.salesOrders.reduce((a, o) => a + Number(o.total || 0), 0),
        purchaseAmt: DB.purchaseOrders.reduce((a, o) => a + Number(o.total || 0), 0),
        lowStock, byStore
      }));
    }

    // ---- 智能助手 ----
    if (pathname === '/api/assistant/chat' && method === 'POST') {
      const q = String(body.message || '');
      let reply = '您好，我是思雨智能助手，可协助查询门店进销存、审批、邮件与公告。';
      if (/门店|超市|连锁/.test(q)) {
        reply = `公司目前共有 ${DB.stores.length} 家连锁超市门店，覆盖石门县各乡镇街道；可在「连锁门店」模块查看门店档案。`;
      } else if (/库存|补货|缺货|滞销/.test(q)) {
        const low = DB.products.filter((x) => x.stock <= x.safety);
        reply = low.length ? `当前低于安全库存的商品：${low.map((x) => `${x.name}(${x.stock})`).join('、')}，建议尽快补货。` : '当前所有商品库存均高于安全库存。';
      } else if (/审批|请假|报销|采购申请/.test(q)) {
        reply = `当前待处理审批 ${DB.approvals.filter((x) => x.status === 'pending').length} 条，可在 OA 智能办公模块处理。`;
      } else if (/邮件|邮箱|未读/.test(q)) {
        reply = `您有 ${DB.mails.filter((x) => x.folder === 'inbox' && !x.is_read).length} 封未读邮件。`;
      } else if (/公告|通知/.test(q)) {
        reply = `最新公告：${DB.announcements.slice(0, 3).map((r) => r.title).join('；')}。`;
      }
      return jsonResponse(ok({ reply }));
    }

    return jsonResponse(fail(404, '接口不存在: ' + method + ' ' + pathname), 404);
  }

  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!url.includes('/api/')) return realFetch(input, init);

    const method = (init && init.method) || 'GET';
    const body = readBody(init);
    const u = new URL(url, window.location.origin);
    const pathname = u.pathname;

    if (!PUBLIC.includes(pathname)) {
      const auth = (init && init.headers && (init.headers.Authorization || init.headers.authorization)) || '';
      const token = String(auth).startsWith('Bearer ') ? auth.slice(7) : '';
      if (token !== STATIC_TOKEN) return jsonResponse(fail(401, '未登录或登录已过期'), 401);
    }
    return route(pathname, method, u.searchParams, body);
  };
})();
