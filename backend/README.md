# 创薪联盟音乐 · 后端

```bash
pip install -r requirements.txt
python server.py          # 默认 9100，可用 CXMUSIC_PORT / PORT 覆盖
```

接口：`/api/search`、`/api/stream`（Range）、`/api/download`、`/api/lyric`、`/api/favorites`。
前端跨域已支持，`CXMUSIC_CORS` 控制允许来源，默认 `*`。
