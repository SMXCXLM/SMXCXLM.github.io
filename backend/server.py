#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
创薪联盟音乐 APP · 后端服务
================================
基于开源项目 musicdl (https://github.com/CharlesPikachu/musicdl) 的检索能力，
用 Python 标准库 http.server 提供零框架的 Web 服务：

    GET  /                      静态页面
    GET  /api/status            服务与音源状态
    GET  /api/sources           可用音源列表
    GET  /api/search?q=&sources=&size=
    GET  /api/lyric?token=
    GET  /api/stream?token=     音频流（支持 Range，可拖动进度条）
    GET  /api/download?token=   下载音频文件
    GET  /api/favorites         我的收藏
    POST /api/favorites         {"token": "..."} 收藏
    DELETE /api/favorites?key=  取消收藏

说明：本项目仅用于学习与自用，音源来自各音乐平台的公开接口，
请遵守对应平台的版权协议与使用条款，不要用于商业用途。
"""

import io
import json
import os
import re
import sqlite3
import sys
import threading
import time
import uuid
import contextlib
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

import requests

try:
    from musicdl import musicdl as musicdl_core
    MUSICDL_OK = True
except Exception:  # pragma: no cover - 未安装时降级
    musicdl_core = None
    MUSICDL_OK = False

try:
    import musicdl as musicdl_pkg
    MUSICDL_VERSION = getattr(musicdl_pkg, "__version__", "unknown")
except Exception:
    MUSICDL_VERSION = "not-installed"

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(ROOT, "web")
DATA_DIR = os.path.join(ROOT, "data")
DOWNLOAD_DIR = os.path.join(ROOT, "downloads")
DB_PATH = os.path.join(DATA_DIR, "chuangxin-music.db")

HOST = os.environ.get("CXMUSIC_HOST", "0.0.0.0")
PORT = int(os.environ.get("CXMUSIC_PORT") or os.environ.get("PORT") or "9100")
BRAND = "创薪联盟音乐"
CORS_ORIGIN = os.environ.get("CXMUSIC_CORS", "*")

# 音源注册表：key -> (musicdl Client 类名, 显示名, 主题色, 是否默认启用)
SOURCES = {
    "kuwo":     ("KuwoMusicClient",     "酷我音乐",  "#ffb400", True),
    "qq":       ("QQMusicClient",      "QQ音乐",   "#31c27c", False),
    "kugou":    ("KugouMusicClient",    "酷狗音乐",  "#2b7cff", False),
    "migu":     ("MiguMusicClient",     "咪咕音乐",  "#ff5b5b", True),
    "qianqian": ("QianqianMusicClient", "千千音乐",  "#7a5cff", False),
    "netease":  ("NeteaseMusicClient",  "网易云音乐", "#e60026", False),
}

SEARCH_SIZE_PER_SOURCE = int(os.environ.get("CXMUSIC_SEARCH_SIZE", "10"))
SEARCH_TIMEOUT = float(os.environ.get("CXMUSIC_SEARCH_TIMEOUT", "28"))
CACHE_TTL = int(os.environ.get("CXMUSIC_CACHE_TTL", "600"))
TOKEN_TTL = 6 * 3600


# ----------------------------------------------------------------------------
# 工具函数
# ----------------------------------------------------------------------------
def log(*args):
    # 用 sys.__stdout__ 输出：搜索线程里会临时重定向 stdout 来屏蔽 musicdl 的彩色日志
    stream = getattr(sys, "__stdout__", None) or sys.stdout
    print(time.strftime("[%H:%M:%S]"), *args, file=stream, flush=True)


def safe_filename(name, ext="mp3"):
    base = re.sub(r'[\\/:*?"<>|\r\n\t]+', " ", name or "audio").strip() or "audio"
    return f"{base[:80]}.{(ext or 'mp3').lstrip('.')}"


def fmt_size(num):
    if not num:
        return ""
    units = ["B", "KB", "MB", "GB"]
    n = float(num)
    for u in units:
        if n < 1024 or u == units[-1]:
            return f"{n:.2f} {u}" if u != "B" else f"{int(n)} B"
        n /= 1024
    return ""


DIRTY_VALUES = {"", "null", "none", "nil", "undefined", "未知"}


def clean_text(value):
    """各平台偶尔把空字段写成字符串 NULL / None，统一清洗成空串。"""
    text = str(value or "").strip()
    return "" if text.lower() in DIRTY_VALUES else text


def ensure_dirs():
    for d in (DATA_DIR, DOWNLOAD_DIR):
        os.makedirs(d, exist_ok=True)


# ----------------------------------------------------------------------------
# 检索引擎
# ----------------------------------------------------------------------------
class SearchEngine(object):
    """懒加载各音源客户端，并把 SongInfo 缓存成可寻址的 token。"""

    def __init__(self):
        self._clients = {}
        self._global_lock = threading.Lock()
        self._tokens = {}          # token -> (SongInfo, created_at)
        self._token_lock = threading.Lock()
        self._cache = {}           # (keyword, sources, size) -> (results, errors, ts)
        self._last_gc = time.time()

    # ---------- 客户端 ----------
    def build_client(self, key):
        cls_name = SOURCES[key][0]
        cfg = {
            cls_name: {
                "search_size_per_source": SEARCH_SIZE_PER_SOURCE,
                "disable_print": True,
                "work_dir": DOWNLOAD_DIR,
                "max_retries": 1,
            }
        }
        return musicdl_core.MusicClient(music_sources=[cls_name], init_music_clients_cfg=cfg)

    def client(self, key):
        if key not in SOURCES:
            raise KeyError("unknown source")
        with self._global_lock:
            cached = self._clients.get(key)
        if cached is not None:
            return cached
        c = self.build_client(key)
        with self._global_lock:
            self._clients.setdefault(key, c)
        log("初始化音源客户端:", SOURCES[key][0])
        return c

    def warm_up(self, keys=None):
        """启动后在后台预加载客户端，避免第一次搜索时排队。"""
        def work(k):
            try:
                self.client(k)
            except Exception as exc:  # noqa: BLE001
                log(f"预加载 {k} 失败:", type(exc).__name__, str(exc)[:80])
        for k in (keys or [k for k, v in SOURCES.items() if v[3]]):
            threading.Thread(target=work, args=(k,), daemon=True).start()

    # ---------- 搜索 ----------
    def search(self, keyword, keys, size):
        """各音源并发检索；到点即返回已完成的音源，慢的直接放弃，不拖住下一次搜索。"""
        results = {}
        errors = {}
        if not MUSICDL_OK:
            return results, {"__all__": "musicdl 未安装，请先 pip install musicdl"}, False

        cache_key = (keyword.strip().lower(), tuple(sorted(keys)), size)
        with self._global_lock:
            hit = self._cache.get(cache_key)
        if hit and time.time() - hit[2] < CACHE_TTL:
            log("命中搜索缓存:", keyword)
            return hit[0], hit[1], True

        done = {}
        lock = threading.Lock()

        def work(k):
            started = time.time()
            try:
                client = self.client(k)
                with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                    raw = client.search(keyword=keyword)
                items = []
                for _, per_source in raw.items():
                    items.extend(per_source or [])
                items = items[:size]
                payload = [self.serialize(s, k) for s in items]
                with lock:
                    done[k] = ("ok", payload, time.time() - started)
            except Exception as exc:  # noqa: BLE001
                with lock:
                    done[k] = ("err", f"{type(exc).__name__}: {str(exc)[:120]}", time.time() - started)

        for k in keys:
            threading.Thread(target=work, args=(k,), daemon=True).start()

        deadline = time.time() + SEARCH_TIMEOUT
        while time.time() < deadline and len(done) < len(keys):
            time.sleep(0.05)

        for k in keys:
            outcome = done.get(k)
            if not outcome:
                errors[k] = "检索超时"
                log(f"音源 {k} 检索超时，已放弃本轮")
            elif outcome[0] == "ok":
                results[k] = outcome[1]
                log(f"音源 {k} 命中 {len(outcome[1])} 首，用时 {outcome[2]:.1f}s")
            else:
                errors[k] = outcome[1]
                log(f"音源 {k} 检索失败:", outcome[1])

        with self._global_lock:
            if len(self._cache) > 200:
                self._cache.clear()
            self._cache[cache_key] = (results, errors, time.time())
        return results, errors, False

    # ---------- 序列化 & token ----------
    def serialize(self, song, source_key):
        token = uuid.uuid4().hex
        with self._token_lock:
            self._tokens[token] = (song, time.time())
        self._gc_tokens()
        duration_s = getattr(song, "duration_s", None)
        identifier = str(getattr(song, "identifier", "") or getattr(song, "song_name", ""))
        return {
            "token": token,
            "fav_key": f"{source_key}:{identifier}",
            "name": clean_text(getattr(song, "song_name", "")) or "未知歌曲",
            "singers": clean_text(getattr(song, "singers", "")) or "未知歌手",
            "album": clean_text(getattr(song, "album", "")),
            "source": source_key,
            "source_name": SOURCES.get(source_key, ("", "未知音源"))[1],
            "duration": getattr(song, "duration", "") or "",
            "duration_s": duration_s,
            "ext": (getattr(song, "ext", "") or "").lower(),
            "size": getattr(song, "file_size", "") or fmt_size(getattr(song, "file_size_bytes", 0)),
            "cover": getattr(song, "cover_url", "") or "",
            "bitrate": getattr(song, "bitrate", None),
            "codec": getattr(song, "codec", None),
            "has_lyric": bool(getattr(song, "lyric", "")),
            "download_url": bool(getattr(song, "download_url", "")),
        }

    def _gc_tokens(self):
        now = time.time()
        if now - self._last_gc < 600:
            return
        self._last_gc = now
        with self._token_lock:
            stale = [k for k, (_, ts) in self._tokens.items() if now - ts > TOKEN_TTL]
            for k in stale:
                self._tokens.pop(k, None)
            if len(self._tokens) > 2000:
                keep = sorted(self._tokens.items(), key=lambda kv: kv[1][1])[-1500:]
                self._tokens = dict(keep)

    def get(self, token):
        with self._token_lock:
            item = self._tokens.get(token)
        if not item:
            return None
        return item[0]

    def lyric(self, token):
        song = self.get(token)
        if not song:
            return None
        text = getattr(song, "lyric", "") or ""
        if not text:
            return ""
        # 部分音源返回的是 base64 编码的 LRC
        if "[" not in text[:60]:
            try:
                import base64
                decoded = base64.b64decode(text).decode("utf-8", "ignore")
                if "[" in decoded[:60]:
                    text = decoded
            except Exception:
                pass
        return text

    def stream_meta(self, token):
        song = self.get(token)
        if not song:
            return None
        url = getattr(song, "download_url", "") or ""
        headers = dict(getattr(song, "default_download_headers", {}) or {})
        cookies = dict(getattr(song, "default_download_cookies", {}) or {})
        headers.setdefault("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                                          "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
        headers.setdefault("Referer", "https://www.kuwo.cn/" if getattr(song, "source", "") == "KuwoMusicClient" else "")
        headers = {k: v for k, v in headers.items() if v}
        return {
            "url": url,
            "headers": headers,
            "cookies": cookies,
            "filename": safe_filename(f"{getattr(song, 'singers', '')} - {getattr(song, 'song_name', '')}".strip(" -"),
                                      getattr(song, "ext", "mp3")),
            "content_type": {
                "flac": "audio/flac", "mp3": "audio/mpeg", "m4a": "audio/mp4",
                "aac": "audio/aac", "ogg": "audio/ogg", "wav": "audio/wav", "wma": "audio/x-ms-wma",
            }.get((getattr(song, "ext", "") or "").lower(), "application/octet-stream"),
            "size": getattr(song, "file_size_bytes", 0),
        }


ENGINE = SearchEngine()


# ----------------------------------------------------------------------------
# 收藏（SQLite）
# ----------------------------------------------------------------------------
def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    ensure_dirs()
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS favorites (
                key TEXT PRIMARY KEY,
                name TEXT, singers TEXT, album TEXT, source TEXT,
                cover TEXT, ext TEXT, duration TEXT, created_at INTEGER
            )""")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS search_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                keyword TEXT, sources TEXT, hits INTEGER, created_at INTEGER
            )""")


# ----------------------------------------------------------------------------
# HTTP 处理
# ----------------------------------------------------------------------------
class Handler(BaseHTTPRequestHandler):
    server_version = "ChuangxinMusic/1.0"
    protocol_version = "HTTP/1.1"

    # 静默访问日志，只打印错误与业务日志
    def log_message(self, fmt, *args):
        if str(args[1] if len(args) > 1 else "")[:1] in ("4", "5"):
            log("HTTP", fmt % args)

    # ---------- 基础响应 ----------
    def _send(self, code, body, content_type="application/json; charset=utf-8", extra=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False)
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", CORS_ORIGIN)
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _json(self, data, code=200):
        self._send(code, data)

    def _error(self, msg, code=400):
        self._json({"ok": False, "error": msg}, code)

    # ---------- 路由 ----------
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        try:
            if path == "/" or path == "/index.html":
                return self._static("index.html")
            if path.startswith("/api/"):
                return self._api_get(path, query)
            return self._static(path.lstrip("/"))
        except Exception as exc:  # noqa: BLE001
            log("未处理异常:", type(exc).__name__, exc)
            try:
                self._error("服务器内部错误：" + type(exc).__name__, 500)
            except Exception:
                pass

    def do_OPTIONS(self):
        """跨域预检：Pages 上的前端（或别的域名）直接调用后端时需要。"""
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", CORS_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Range")
        self.send_header("Access-Control-Max-Age", "86400")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            data = json.loads(raw.decode("utf-8") or "{}")
        except Exception:
            data = {}
        if parsed.path == "/api/favorites":
            token = (data.get("token") or "").strip()
            song = ENGINE.get(token)
            if not song:
                return self._error("歌曲信息已过期，请重新搜索")
            meta = ENGINE.serialize(song, self._source_key_of(song))
            key = f"{meta['source']}:{getattr(song, 'identifier', '') or meta['name']}"
            with db() as conn:
                conn.execute(
                    "INSERT OR REPLACE INTO favorites(key,name,singers,album,source,cover,ext,duration,created_at)"
                    " VALUES(?,?,?,?,?,?,?,?,?)",
                    (key, meta["name"], meta["singers"], meta["album"], meta["source"],
                     meta["cover"], meta["ext"], meta["duration"], int(time.time())))
            return self._json({"ok": True, "key": key, "item": meta})
        return self._error("接口不存在", 404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        if parsed.path == "/api/favorites":
            key = unquote(query.get("key", [""])[0])
            with db() as conn:
                conn.execute("DELETE FROM favorites WHERE key=?", (key,))
            return self._json({"ok": True})
        return self._error("接口不存在", 404)

    @staticmethod
    def _source_key_of(song):
        cls = getattr(song, "source", "")
        for k, v in SOURCES.items():
            if v[0] == cls:
                return k
        return "unknown"

    # ---------- API ----------
    def _api_get(self, path, query):
        if path == "/api/status":
            with db() as conn:
                fav_count = conn.execute("SELECT COUNT(*) c FROM favorites").fetchone()["c"]
                recent = [dict(r) for r in conn.execute(
                    "SELECT keyword, sources, hits, created_at FROM search_log ORDER BY id DESC LIMIT 8")]
            return self._json({
                "ok": True, "brand": BRAND, "musicdl": MUSICDL_VERSION, "musicdl_ok": MUSICDL_OK,
                "favorites": fav_count, "sources": self._sources_payload(), "recent": recent,
            })

        if path == "/api/sources":
            return self._json({"ok": True, "sources": self._sources_payload()})

        if path == "/api/search":
            q = (query.get("q", [""])[0] or "").strip()
            if not q:
                return self._error("请输入搜索关键词")
            keys = [k for k in (query.get("sources", [""])[0] or "").split(",") if k in SOURCES]
            if not keys:
                keys = [k for k, v in SOURCES.items() if v[3]]
            size = min(max(int(query.get("size", ["10"])[0]), 1), 20)
            started = time.time()
            results, errors, cached = ENGINE.search(q, keys, size)
            hits = sum(len(v) for v in results.values())
            with db() as conn:
                conn.execute("INSERT INTO search_log(keyword,sources,hits,created_at) VALUES(?,?,?,?)",
                             (q, ",".join(keys), hits, int(time.time())))
            return self._json({
                "ok": True, "keyword": q, "hits": hits, "cached": cached,
                "elapsed": round(time.time() - started, 2),
                "results": [{"key": k, "name": SOURCES[k][1], "color": SOURCES[k][2], "songs": results.get(k, [])}
                            for k in keys],
                "errors": errors,
            })

        if path == "/api/lyric":
            token = query.get("token", [""])[0]
            if not ENGINE.get(token):
                return self._json({"ok": False, "error": "歌曲信息已过期"}, 404)
            return self._json({"ok": True, "lrc": ENGINE.lyric(token) or ""})

        if path == "/api/stream":
            token = query.get("token", [""])[0]
            meta = ENGINE.stream_meta(token)
            if not meta or not meta["url"]:
                return self._error("音频地址已失效，请重新搜索", 404)
            return self._proxy_audio(meta, attachment=False)

        if path == "/api/download":
            token = query.get("token", [""])[0]
            meta = ENGINE.stream_meta(token)
            if not meta or not meta["url"]:
                return self._error("音频地址已失效，请重新搜索", 404)
            return self._proxy_audio(meta, attachment=True)

        if path == "/api/favorites":
            with db() as conn:
                rows = [dict(r) for r in conn.execute(
                    "SELECT key,name,singers,album,source,cover,ext,duration,created_at FROM favorites"
                    " ORDER BY created_at DESC")]
            for r in rows:
                r["source_name"] = SOURCES.get(r["source"], ("", r["source"]))[1]
                r["source_color"] = SOURCES.get(r["source"], ("", "", "#888"))[2]
            return self._json({"ok": True, "items": rows})

        return self._error("接口不存在", 404)

    def _sources_payload(self):
        return [{"key": k, "name": v[1], "color": v[2], "default": v[3], "client": v[0]}
                for k, v in SOURCES.items()]

    # ---------- 音频代理（Range 透传） ----------
    def _proxy_audio(self, meta, attachment=False):
        req_headers = dict(meta["headers"])
        range_header = self.headers.get("Range")
        if range_header:
            req_headers["Range"] = range_header
        resp = None
        try:
            resp = requests.get(meta["url"], headers=req_headers, cookies=meta["cookies"],
                                stream=True, timeout=(10, 60), allow_redirects=True)
        except Exception as exc:  # noqa: BLE001
            log("音频代理失败:", type(exc).__name__, str(exc)[:120])
            return self._error("音频获取失败，请稍后重试", 502)

        if resp.status_code >= 400:
            resp.close()
            return self._error(f"音源拒绝访问（{resp.status_code}）", 502)

        self.send_response(resp.status_code)
        ctype = resp.headers.get("Content-Type") or meta["content_type"]
        if "octet-stream" in ctype or "text" in ctype:
            ctype = meta["content_type"]
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        for h in ("Content-Length", "Content-Range"):
            if resp.headers.get(h):
                self.send_header(h, resp.headers[h])
        self.send_header("Cache-Control", "private, max-age=3600")
        self.send_header("Access-Control-Allow-Origin", CORS_ORIGIN)
        self.send_header("Access-Control-Expose-Headers", "Content-Length, Content-Range, Content-Disposition")
        if attachment:
            from urllib.parse import quote as urlquote
            disp = "attachment; filename=\"%s\"; filename*=UTF-8''%s" % (
                meta["filename"].encode("ascii", "ignore").decode() or "audio",
                urlquote(meta["filename"]))
            self.send_header("Content-Disposition", disp)
        self.end_headers()

        try:
            for chunk in resp.iter_content(chunk_size=128 * 1024):
                if chunk:
                    self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            resp.close()

    # ---------- 静态文件 ----------
    def _static(self, rel):
        path = os.path.normpath(os.path.join(WEB_DIR, rel))
        if not path.startswith(WEB_DIR) or not os.path.isfile(path):
            return self._error("页面不存在", 404)
        ext = os.path.splitext(path)[1].lower()
        ctype = {
            ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
            ".js": "application/javascript; charset=utf-8", ".json": "application/json",
            ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
            ".webmanifest": "application/manifest+json",
        }.get(ext, "application/octet-stream")
        with open(path, "rb") as f:
            body = f.read()
        self._send(200, body, ctype)


def main():
    ensure_dirs()
    init_db()
    if not MUSICDL_OK:
        log("警告：musicdl 未安装，搜索接口将不可用。请执行 pip install musicdl")
    else:
        log("musicdl 版本:", MUSICDL_VERSION)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    ENGINE.warm_up()
    log(f"{BRAND} 服务已启动：http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        log("收到中断，服务退出")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
