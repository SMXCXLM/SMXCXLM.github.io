#!/usr/bin/env bash
# Codespaces 启动脚本：装好依赖后拉起 9100 端口的音乐 API
set -e
cd "$(dirname "$0")/.."

export CXMUSIC_PORT="${CXMUSIC_PORT:-9100}"
export CXMUSIC_HOST="0.0.0.0"
export CXMUSIC_CORS="*"

if [ -f /tmp/cxmusic.pid ] && kill -0 "$(cat /tmp/cxmusic.pid)" 2>/dev/null; then
  echo "backend already running (pid $(cat /tmp/cxmusic.pid))"
  exit 0
fi

nohup python backend/server.py > /tmp/cxmusic.log 2>&1 &
echo $! > /tmp/cxmusic.pid
sleep 2
curl -fsS "http://127.0.0.1:${CXMUSIC_PORT}/api/status" > /dev/null && echo "backend up on ${CXMUSIC_PORT}"
