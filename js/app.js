/* 创薪联盟音乐 · 前端逻辑 */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    sources: [],
    selected: new Set(),
    songs: [],
    queue: [],
    index: -1,
    favorites: [],
    favKeys: new Set(),
    current: null,
    dragging: false,
    lastSearch: null,
  };

  const API_BASE = (window.CXM_CONFIG && window.CXM_CONFIG.apiBase) || '';
  let DEMO = !!(window.CXM_DEMO || (window.CXM_CONFIG && window.CXM_CONFIG.demo));
  const audio = $('#audio');
  const listEl = $('#songList');
  const emptyEl = $('#emptyState');
  const headEl = $('#resultHead');

  const HOT = window.CXM_HOT || ['周杰伦', '起风了', '孤勇者', '五月天', '告白气球', '夜曲', '平凡之路', '粤语老歌', '纯音乐 钢琴', '许嵩'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const fmtTime = (sec) => {
    if (!sec || !isFinite(sec)) return '00:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  let toastTimer = 0;
  function toast(msg, isErr = false) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.toggle('err', isErr);
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  async function api(path, options) {
    if (DEMO && window.CXM_STATIC_API) return window.CXM_STATIC_API.request(path, options);
    const resp = await fetch(API_BASE + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, options));
    let data = null;
    try { data = await resp.json(); } catch (e) { /* ignore */ }
    if (!resp.ok || !data || data.ok === false) {
      throw new Error((data && data.error) || `请求失败（${resp.status}）`);
    }
    return data;
  }

  /* ---------------- 服务状态 & 音源 ---------------- */
  function markOnline() {
    const bar = $('.demo-bar');
    if (!bar) return;
    bar.innerHTML = '<span class="demo-dot"></span>已连接在线后端 · 实时搜索、试听与下载可用 <a href="deploy.html">后端说明 →</a>';
  }

  async function boot() {
    try {
      const data = await api('/api/status');
      const dot = $('#serverState .dot');
      dot.classList.add('ok');
      $('#serverState span').textContent = `musicdl ${data.musicdl} · 在线`;
      state.sources = data.sources;
      renderChips();
      renderFavorites(await api('/api/favorites'));
      state.recent = data.recent || [];
      renderRecent();
      if (!data.musicdl_ok) toast('后端未安装 musicdl，搜索不可用', true);
      markOnline();
    } catch (err) {
      if (!DEMO && window.CXM_STATIC_API) {
        DEMO = true;
        window.CXM_DEMO = true;
        if (window.CXM_CONFIG) window.CXM_CONFIG.demo = true;
        toast('在线后端暂时连不上，已切换到演示数据');
        return boot();
      }
      const dot = $('#serverState .dot');
      dot.classList.add('err');
      $('#serverState span').textContent = '服务未响应';
      toast('无法连接后端服务：' + err.message, true);
      state.sources = [
        { key: 'kuwo', name: '酷我音乐', color: '#ffb400', default: true },
        { key: 'qq', name: 'QQ音乐', color: '#31c27c', default: true },
        { key: 'kugou', name: '酷狗音乐', color: '#2b7cff', default: true },
        { key: 'migu', name: '咪咕音乐', color: '#ff5b5b', default: true },
      ];
      renderChips();
    }
    renderHot();
    restoreVolume();

    const fromUrl = new URLSearchParams(location.search).get('q');
    if (fromUrl) {
      $('#searchInput').value = fromUrl;
      doSearch(fromUrl);
    }
  }

  function renderChips() {
    const box = $('#sourceChips');
    box.innerHTML = '';
    const saved = localStorage.getItem('cxm:sources');
    state.sources.forEach((s) => {
      const on = saved ? JSON.parse(saved).includes(s.key) : s.default;
      if (on) state.selected.add(s.key);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'chip' + (on ? ' on' : '');
      el.style.setProperty('--c', s.color);
      el.dataset.key = s.key;
      el.innerHTML = `<i></i>${esc(s.name)}`;
      el.addEventListener('click', () => {
        if (state.selected.has(s.key)) {
          if (state.selected.size === 1) return toast('至少保留一个音源');
          state.selected.delete(s.key);
          el.classList.remove('on');
        } else {
          state.selected.add(s.key);
          el.classList.add('on');
        }
        localStorage.setItem('cxm:sources', JSON.stringify([...state.selected]));
      });
      box.appendChild(el);
    });
  }

  function renderHot() {
    const box = $('#hotChips');
    box.innerHTML = '';
    HOT.forEach((w) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hot-chip';
      b.textContent = w;
      b.addEventListener('click', () => {
        $('#searchInput').value = w;
        doSearch(w);
      });
      box.appendChild(b);
    });
  }

  /* ---------------- 搜索 ---------------- */
  let searching = false;

  async function doSearch(keyword) {
    const q = (keyword || $('#searchInput').value || '').trim();
    if (!q) return toast('请输入歌名或歌手');
    if (searching) return;
    if (!state.selected.size) return toast('请先选择至少一个音源');

    searching = true;
    emptyEl.hidden = true;
    headEl.hidden = true;
    listEl.innerHTML = `<div class="empty"><div class="empty-logo"></div><h3>正在检索「${esc(q)}」…</h3><p>并发请求 ${state.selected.size} 个音源，通常 2 秒内返回。</p></div>`;
    try {
      const data = await api(`/api/search?q=${encodeURIComponent(q)}&sources=${[...state.selected].join(',')}&size=10`);
      state.lastSearch = { q, elapsed: data.elapsed, hits: data.hits };
      state.songs = [];
      data.results.forEach((group) => {
        group.songs.forEach((song) => state.songs.push(Object.assign({ sourceKey: group.key, sourceName: group.name, sourceColor: group.color }, song)));
      });
      renderResults(data);
      loadRecent();
      if (!state.songs.length) toast('没有找到匹配结果，换个关键词试试', true);
      const errKeys = Object.keys(data.errors || {});
      if (errKeys.length) {
        const names = errKeys.map((k) => (state.sources.find((s) => s.key === k) || {}).name || k).join('、');
        toast(`${names} 本次未返回结果`, true);
      }
    } catch (err) {
      listEl.innerHTML = `<div class="empty"><h3>检索失败</h3><p>${esc(err.message)}</p></div>`;
      toast(err.message, true);
    } finally {
      searching = false;
    }
  }

  function renderResults(data) {
    headEl.hidden = false;
    $('#resultTitle').textContent = `「${data.keyword}」的搜索结果`;
    const errs = data.errors || {};
    $('#resultMeta').textContent = `共 ${data.hits} 首 · ${data.elapsed}s${data.cached ? ' · 缓存' : ''} · ` +
      data.results.map((r) => `${r.name} ${r.songs.length}${errs[r.key] ? '（未返回）' : ''}`).join(' / ');
    $('#playAllBtn').disabled = !state.songs.length;
    $('#downloadAllBtn').disabled = !state.songs.length;

    listEl.innerHTML = '';
    if (!state.songs.length) {
      headEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }
    state.songs.forEach((song, i) => listEl.appendChild(songRow(song, i)));
  }

  function songRow(song, i) {
    const row = document.createElement('article');
    row.className = 'song';
    row.dataset.token = song.token;
    const favKey = song.fav_key || '';
    const isFav = state.favKeys.has(favKey);
    row.innerHTML = `
      <div class="rank">${String(i + 1).padStart(2, '0')}</div>
      <div class="cover">${song.cover ? `<img loading="lazy" src="${esc(song.cover)}" alt="">` : '♪'}</div>
      <div class="song-info">
        <div class="song-title">
          <strong title="${esc(song.name)}">${esc(song.name)}</strong>
          <span class="tag-src" style="color:${esc(song.sourceColor)};background:${esc(song.sourceColor)}1f">${esc(song.sourceName)}</span>
        </div>
        <div class="song-sub">
          <span>${esc(song.singers)}</span>
          ${song.album ? `<span class="album">${esc(song.album)}</span>` : ''}
          <span class="pill ${song.ext === 'flac' ? 'flac' : ''}">${esc((song.ext || 'audio').toUpperCase())}</span>
          ${song.size ? `<span class="pill">${esc(song.size)}</span>` : ''}
          ${song.duration ? `<span class="pill">${esc(song.duration)}</span>` : ''}
        </div>
      </div>
      <div class="song-actions">
        <button class="icon-btn play" title="播放"><svg viewBox="0 0 24 24"><path d="M8 5l12 7-12 7z"/></svg></button>
        <button class="icon-btn dl" title="下载"><svg viewBox="0 0 24 24"><path d="M12 3v12M6 11l6 4 6-4M4 20h16"/></svg></button>
        <button class="icon-btn star ${isFav ? 'on' : ''}" title="收藏"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg></button>
      </div>`;
    const coverImg = row.querySelector('img');
    if (coverImg) coverImg.addEventListener('error', () => coverImg.remove());

    row.querySelector('.play').addEventListener('click', (e) => {
      e.stopPropagation();
      playFromList(i);
    });
    row.querySelector('.dl').addEventListener('click', (e) => {
      e.stopPropagation();
      download(song);
    });
    row.querySelector('.star').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(song, e.currentTarget);
    });
    row.addEventListener('dblclick', () => playFromList(i));
    return row;
  }

  /* ---------------- 播放器 ---------------- */
  function playFromList(i) {
    state.queue = state.songs.slice();
    playIndex(i);
  }

  function playIndex(i) {
    if (i < 0 || i >= state.queue.length) return;
    state.index = i;
    const song = state.queue[i];
    if (DEMO) {
      toast('演示站使用预置数据，不含音频文件；部署后端后即可试听');
      return;
    }
    state.current = song;
    audio.src = `${API_BASE}/api/stream?token=${encodeURIComponent(song.token)}`;
    audio.play().catch((err) => {
      toast('播放失败：' + (err.message || '音源拒绝访问'), true);
    });

    $('#nowTitle').textContent = song.name;
    $('#nowArtist').textContent = `${song.singers} · ${song.sourceName}`;
    const cover = $('#nowCover');
    cover.innerHTML = song.cover ? `<img src="${esc(song.cover)}" alt="">` : '♪';
    const img = cover.querySelector('img');
    if (img) img.addEventListener('error', () => { cover.innerHTML = '♪'; });

    $$('.song').forEach((el) => el.classList.toggle('playing', el.dataset.token === song.token));
    setPlayIcon(true);
    buildQueueLabel();
  }

  function setPlayIcon(playing) {
    const icon = $('#playIcon');
    icon.innerHTML = playing
      ? '<path d="M8 5h3v14H8zM14 5h3v14h-3z"/>'
      : '<path d="M8 5l12 7-12 7z"/>';
    icon.style.stroke = 'none';
    icon.style.fill = '#04231c';
  }

  function buildQueueLabel() { /* 预留：队列面板 */ }

  function togglePlay() {
    if (!audio.src) {
      if (state.songs.length) playFromList(0);
      else toast('先搜索一首歌吧');
      return;
    }
    if (audio.paused) audio.play().catch(() => toast('播放失败', true));
    else audio.pause();
  }

  function step(delta) {
    if (!state.queue.length) return;
    const next = state.index + delta;
    if (next < 0) playIndex(state.queue.length - 1);
    else if (next >= state.queue.length) playIndex(0);
    else playIndex(next);
  }

  audio.addEventListener('play', () => setPlayIcon(true));
  audio.addEventListener('pause', () => setPlayIcon(false));
  audio.addEventListener('waiting', () => $('#loadBar').style.width = '60%');
  audio.addEventListener('playing', () => { $('#loadBar').style.width = '100%'; setTimeout(() => $('#loadBar').style.width = '0', 300); });
  audio.addEventListener('loadedmetadata', () => {
    $('#durTime').textContent = fmtTime(audio.duration);
    $('#loadBar').style.width = '0';
  });
  audio.addEventListener('timeupdate', () => {
    $('#curTime').textContent = fmtTime(audio.currentTime);
    if (!state.dragging && audio.duration) {
      const p = (audio.currentTime / audio.duration) * 100;
      $('#progress').value = Math.round(p * 10);
      $('#progress').style.setProperty('--p', p + '%');
    }
  });
  audio.addEventListener('ended', () => { if (state.queue.length > 1) step(1); });
  audio.addEventListener('error', () => {
    if (!audio.src) return;
    toast('音频加载失败，可能音源链接已失效', true);
  });

  /* ---------------- 收藏 ---------------- */
  function renderFavorites(data) {
    state.favorites = data.items || [];
    state.favKeys = new Set(state.favorites.map((f) => f.key));
    $('#favCount').textContent = state.favorites.length;
    const box = $('#favorites');
    if (!state.favorites.length) {
      box.innerHTML = '<p class="muted small">还没有收藏，点歌曲右侧的星标即可加入。</p>';
      return;
    }
    box.innerHTML = '';
    state.favorites.forEach((f) => {
      const el = document.createElement('div');
      el.className = 'fav-item';
      el.innerHTML = `
        <div class="cover">${f.cover ? `<img src="${esc(f.cover)}" alt="">` : '♪'}</div>
        <div>
          <div class="t">${esc(f.name)}</div>
          <div class="s">${esc(f.singers)} · ${esc(f.source_name)}</div>
        </div>
        <button class="fav-del" title="取消收藏">×</button>`;
      const img = el.querySelector('img');
      if (img) img.addEventListener('error', () => img.remove());
      el.querySelector('.fav-del').addEventListener('click', async (e) => {
        e.stopPropagation();
        await removeFavorite(f.key);
      });
      el.addEventListener('click', () => {
        $('#searchInput').value = `${f.name} ${f.singers}`;
        doSearch(`${f.name} ${f.singers}`);
      });
      box.appendChild(el);
    });
    $$('.song').forEach((row) => {
      const song = state.songs.find((s) => s.token === row.dataset.token);
      if (song) row.querySelector('.star').classList.toggle('on', state.favKeys.has(song.fav_key));
    });
  }

  async function toggleFavorite(song, btn) {
    try {
      if (state.favKeys.has(song.fav_key)) {
        await removeFavorite(song.fav_key);
        btn.classList.remove('on');
      } else {
        const data = await api('/api/favorites', { method: 'POST', body: JSON.stringify({ token: song.token }) });
        state.favKeys.add(data.key);
        btn.classList.add('on');
        toast('已加入收藏');
        renderFavorites(await api('/api/favorites'));
      }
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function removeFavorite(key) {
    await api(`/api/favorites?key=${encodeURIComponent(key)}`, { method: 'DELETE' });
    toast('已取消收藏');
    renderFavorites(await api('/api/favorites'));
  }

  /* ---------------- 下载 ---------------- */
  function download(song) {
    if (!song) return toast('没有可下载的歌曲');
    if (DEMO) {
      toast('演示站不提供音频下载，可下载源码在本地部署');
      return;
    }
    toast(`开始下载：${song.singers} - ${song.name}`);
    const frame = document.createElement('iframe');
    frame.style.display = 'none';
    frame.src = `${API_BASE}/api/download?token=${encodeURIComponent(song.token)}`;
    document.body.appendChild(frame);
    setTimeout(() => frame.remove(), 30000);
  }

  function downloadAll() {
    if (!state.songs.length) return toast('没有可下载的歌曲');
    toast(`开始批量下载 ${state.songs.length} 首，浏览器可能询问是否允许多文件下载`);
    state.songs.forEach((song, i) => setTimeout(() => download(song), i * 900));
  }

  /* ---------------- 最近搜索 ---------------- */
  async function loadRecent() {
    try {
      const data = await api('/api/status');
      state.recent = data.recent || [];
      renderRecent();
    } catch (e) { /* ignore */ }
  }

  function renderRecent() {
    const box = $('#recentList');
    if (!state.recent.length) { box.innerHTML = '<p class="muted small">暂无记录</p>'; return; }
    box.innerHTML = '';
    state.recent.forEach((r) => {
      const el = document.createElement('div');
      el.className = 'recent-item';
      const t = new Date((r.created_at || 0) * 1000);
      const label = `${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
      el.innerHTML = `<span>${esc(r.keyword)}<span class="muted"> · ${r.hits} 首</span></span><time>${label}</time>`;
      el.addEventListener('click', () => {
        $('#searchInput').value = r.keyword;
        doSearch(r.keyword);
      });
      box.appendChild(el);
    });
  }

  /* ---------------- 进度 / 音量 ---------------- */
  const progress = $('#progress');
  progress.addEventListener('input', () => {
    state.dragging = true;
    progress.style.setProperty('--p', (progress.value / 10) + '%');
    if (audio.duration) $('#curTime').textContent = fmtTime((progress.value / 1000) * audio.duration);
  });
  progress.addEventListener('change', () => {
    if (audio.duration) audio.currentTime = (progress.value / 1000) * audio.duration;
    state.dragging = false;
  });

  const volume = $('#volume');
  function restoreVolume() {
    const v = Number(localStorage.getItem('cxm:volume') || 80);
    volume.value = v;
    audio.volume = v / 100;
    volume.style.setProperty('--p', v + '%');
  }
  volume.addEventListener('input', () => {
    audio.volume = volume.value / 100;
    volume.style.setProperty('--p', volume.value + '%');
    localStorage.setItem('cxm:volume', volume.value);
  });

  /* ---------------- 事件绑定 ---------------- */
  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    doSearch();
  });
  $('#playBtn').addEventListener('click', togglePlay);
  $('#prevBtn').addEventListener('click', () => step(-1));
  $('#nextBtn').addEventListener('click', () => step(1));
  $('#playAllBtn').addEventListener('click', () => playFromList(0));
  $('#downloadAllBtn').addEventListener('click', downloadAll);
  $('#downloadBtn').addEventListener('click', () => state.current && download(state.current));

  const loopBtn = $('#loopBtn');
  const restoreLoop = () => {
    const on = localStorage.getItem('cxm:loop') === '1';
    audio.loop = on;
    loopBtn.classList.toggle('active', on);
  };
  loopBtn.addEventListener('click', () => {
    audio.loop = !audio.loop;
    localStorage.setItem('cxm:loop', audio.loop ? '1' : '0');
    loopBtn.classList.toggle('active', audio.loop);
    toast(audio.loop ? '已开启单曲循环' : '已关闭单曲循环');
  });
  restoreLoop();

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.code === 'ArrowRight' && e.altKey) step(1);
    if (e.code === 'ArrowLeft' && e.altKey) step(-1);
  });

  window.addEventListener('beforeunload', () => {
    // 音量已实时保存，这里无需处理
  });

  boot();
})();
