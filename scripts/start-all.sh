#!/usr/bin/env bash
# Start embedded PostgreSQL (port 5433) + the app (port 3300), detached.
set -e
cd "$(dirname "$0")/.."
# VM replacement wipes /etc/passwd; Postgres needs its user (uid 1000 owns .pg/data)
if ! id postgres >/dev/null 2>&1; then
  useradd -u 1000 -M -s /usr/sbin/nologin postgres 2>/dev/null || true
fi
chmod o+x /home/hatch /home/hatch/workspace "$PWD" 2>/dev/null || true
if ! (exec 3<>/dev/tcp/127.0.0.1/5433) 2>/dev/null; then
  : > .pg.log
  setsid nohup bash -c 'umask 022; exec node scripts/pg.mjs' >> .pg.log 2>&1 < /dev/null &
  for i in $(seq 1 60); do
    (exec 3<>/dev/tcp/127.0.0.1/5433) 2>/dev/null && break
    sleep 2
  done
fi
(exec 3<>/dev/tcp/127.0.0.1/5433) 2>/dev/null && echo "PostgreSQL ready on 127.0.0.1:5433" || { echo "PostgreSQL FAILED to start"; tail -5 .pg.log; exit 1; }
if ! curl -s -m 3 -o /dev/null http://127.0.0.1:3300/; then
  setsid nohup npm start >> app.log 2>&1 < /dev/null &
  sleep 5
fi
curl -s -o /dev/null -w "app http://127.0.0.1:3300 -> %{http_code}\n" http://127.0.0.1:3300/
curl -s -m 10 http://127.0.0.1:3300/api/products | head -c 80; echo
