/* 静态演示 API：没有后端时用预置数据模拟 /api/*，收藏与搜索记录存 localStorage */
(function () {
  'use strict';
  var SONGS = window.CXM_DEMO_SONGS || [];
  var SOURCE_META = {
    kuwo: ['酷我音乐', '#ffb400', true],
    qq: ['QQ音乐', '#31c27c', true],
    kugou: ['酷狗音乐', '#2b7cff', true],
    migu: ['咪咕音乐', '#ff5b5b', true],
    qianqian: ['千千音乐', '#7a5cff', false],
    netease: ['网易云音乐', '#e60026', false]
  };
  var TOKENS = {};
  SONGS.forEach(function (s) { TOKENS[s.token] = s; });

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  var favKey = 'cxm:demo:fav';
  var recentKey = 'cxm:demo:recent';

  function sourcesPayload() {
    return Object.keys(SOURCE_META).map(function (k) {
      return { key: k, name: SOURCE_META[k][0], color: SOURCE_META[k][1], default: SOURCE_META[k][2], client: 'Demo' };
    });
  }

  function favorites() {
    return read(favKey, []).map(function (f) {
      var meta = SOURCE_META[f.source] || ['未知音源', '#888', false];
      return Object.assign({}, f, { source_name: meta[0], source_color: meta[1] });
    });
  }

  function status() {
    return {
      ok: true, brand: '创薪联盟音乐', musicdl: 'demo', musicdl_ok: true,
      favorites: favorites().length, sources: sourcesPayload(),
      recent: read(recentKey, []).slice(0, 8)
    };
  }

  function search(q, keys, size) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    var results = {}, hits = 0;
    keys.forEach(function (k) { results[k] = []; });
    SONGS.forEach(function (s) {
      var text = (s.name + ' ' + s.singers + ' ' + s.album).toLowerCase();
      var ok = words.every(function (w) { return text.indexOf(w) >= 0; });
      if (!ok) return;
      if (results[s.source] && results[s.source].length < size) {
        results[s.source].push(s);
        hits++;
      }
    });
    var recent = read(recentKey, []);
    recent.unshift({ keyword: q, sources: keys.join(','), hits: hits, created_at: Math.floor(Date.now() / 1000) });
    write(recentKey, recent.slice(0, 8));
    return { ok: true, keyword: q, hits: hits, cached: true, elapsed: 0.05, results: results, errors: {} };
  }

  function request(path, options) {
    var parsed = new URL(path, location.href);
    var p = parsed.pathname;
    var qp = parsed.searchParams;
    var method = ((options && options.method) || 'GET').toUpperCase();
    var body = {};
    try { body = JSON.parse((options && options.body) || '{}'); } catch (e) {}

    if (p === '/api/status') return Promise.resolve(status());
    if (p === '/api/sources') return Promise.resolve({ ok: true, sources: sourcesPayload() });

    if (p === '/api/search') {
      var keys = (qp.get('sources') || '').split(',').filter(function (k) { return SOURCE_META[k]; });
      if (!keys.length) keys = Object.keys(SOURCE_META).filter(function (k) { return SOURCE_META[k][2]; });
      var size = Math.min(Math.max(parseInt(qp.get('size') || '10', 10), 1), 20);
      var d = search(qp.get('q') || '', keys, size);
      d.results = keys.map(function (k) {
        return { key: k, name: SOURCE_META[k][0], color: SOURCE_META[k][1], songs: d.results[k] };
      });
      return Promise.resolve(d);
    }

    if (p === '/api/lyric') return Promise.resolve({ ok: true, lrc: '' });

    if (p === '/api/favorites') {
      if (method === 'POST') {
        var song = TOKENS[body.token];
        if (!song) return Promise.resolve({ ok: false, error: '演示数据已过期，请重新搜索' });
        var list = read(favKey, []);
        list = list.filter(function (f) { return f.key !== song.fav_key; });
        list.unshift({
          key: song.fav_key, name: song.name, singers: song.singers, album: song.album,
          source: song.source, cover: song.cover, ext: song.ext, duration: song.duration,
          created_at: Math.floor(Date.now() / 1000)
        });
        write(favKey, list);
        return Promise.resolve({ ok: true, key: song.fav_key, item: song });
      }
      if (method === 'DELETE') {
        var delKey = qp.get('key');
        write(favKey, read(favKey, []).filter(function (f) { return f.key !== delKey; }));
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({ ok: true, items: favorites() });
    }

    return Promise.resolve({ ok: false, error: '演示模式不支持该接口' });
  }

  window.CXM_STATIC_API = { request: request };
})();
