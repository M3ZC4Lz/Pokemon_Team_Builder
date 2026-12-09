#!/usr/bin/env bash
# local PostgreSQL 16 สำหรับโปรเจกต์ — ทำซ้ำได้ ไม่พึ่ง temp ของ session
# ใช้: bash scripts/db-local.sh up | bootstrap | status | stop | destroy
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${PG_VERSION:-16.4}"
ROOT="${CHAMPS_PG_ROOT:-$HOME/.champs-pg}"
PORT="${PGPORT:-55432}"
DATA="$ROOT/pg16data"
ZIP="$ROOT/postgresql-${VERSION}-windows-x64-binaries.zip"
URL="https://get.enterprisedb.com/postgresql/postgresql-${VERSION}-1-windows-x64-binaries.zip"
ENV_FILE=".env.db"

pg_bin() {
  if [ -x "$ROOT/pgsql/bin/$1" ]; then echo "$ROOT/pgsql/bin/$1"
  elif [ -x "$ROOT/pgsql/bin/$1.exe" ]; then echo "$ROOT/pgsql/bin/$1.exe"
  else echo ""; fi
}

ensure_bins() {
  [ -n "$(pg_bin psql)" ] && [ -n "$(pg_bin initdb)" ] && return 0
  mkdir -p "$ROOT"
  [ -f "$ZIP" ] || curl -fL --retry 2 -o "$ZIP" "$URL"
  rm -rf "$ROOT/pgsql.unpack"
  mkdir -p "$ROOT/pgsql.unpack"
  unzip -q "$ZIP" -d "$ROOT/pgsql.unpack"
  rm -rf "$ROOT/pgsql"
  mv "$ROOT/pgsql.unpack/pgsql" "$ROOT/pgsql"
  rmdir "$ROOT/pgsql.unpack"
}

write_env() {
  cat > "$ENV_FILE" <<EOF
export DB_MODE=local
export PGHOST=127.0.0.1
export PGPORT=$PORT
export PGUSER=champs
export PGDATABASE=champs
export PSQL_BIN="$(pg_bin psql)"
EOF
  echo "wrote $ENV_FILE"
}

is_up() {
  local psql; psql="$(pg_bin psql)"
  [ -n "$psql" ] && "$psql" -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -tAc "select 1" >/dev/null 2>&1
}

cmd_up() {
  ensure_bins
  local psql initdb pg_ctl
  psql="$(pg_bin psql)"; initdb="$(pg_bin initdb)"; pg_ctl="$(pg_bin pg_ctl)"

  if [ ! -f "$DATA/PG_VERSION" ]; then
    echo "initdb $DATA"
    "$initdb" -D "$DATA" -U postgres -A trust -E UTF8 --locale=C >/dev/null
  fi

  if ! is_up; then
    echo "starting postgres on 127.0.0.1:$PORT"
    "$pg_ctl" -D "$DATA" -l "$ROOT/pg.log" -o "-p $PORT -c listen_addresses=127.0.0.1" start >/dev/null
    for _ in $(seq 1 30); do is_up && break; sleep 1; done
  fi

  "$psql" -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -tAc \
    "select 1 from pg_roles where rolname='champs'" | grep -q 1 ||
    "$psql" -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -c \
      "create role champs login password 'champs_dev_pw'" >/dev/null

  "$psql" -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -tAc \
    "select 1 from pg_database where datname='champs'" | grep -q 1 ||
    "$psql" -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -c \
      "create database champs owner champs" >/dev/null

  write_env
  echo "postgres $( "$psql" -h 127.0.0.1 -p "$PORT" -U champs -d champs -tAc 'show server_version' ) at 127.0.0.1:$PORT"
}

cmd_status() {
  local psql; psql="$(pg_bin psql)"
  if [ -n "$psql" ] && is_up; then
    "$psql" -h 127.0.0.1 -p "$PORT" -U champs -d champs -tAc \
      "select 'up: ' || current_database() || ' / server ' || current_setting('server_version')"
  else
    echo "down"
  fi
}

cmd_stop() {
  local pg_ctl; pg_ctl="$(pg_bin pg_ctl)"
  [ -n "$pg_ctl" ] && "$pg_ctl" -D "$DATA" stop -m fast
}

cmd_destroy() {
  cmd_stop || true
  rm -rf "$DATA"
  echo "removed $DATA (binaries kept in $ROOT/pgsql)"
}

case "${1:-up}" in
  up)        cmd_up ;;
  bootstrap) cmd_up; . ./.env.db; bash scripts/db-migrate.sh; bash scripts/db-seed.sh ;;
  status)    cmd_status ;;
  stop)      cmd_stop ;;
  destroy)   cmd_destroy ;;
  env)       [ -f "$ENV_FILE" ] && cat "$ENV_FILE" ;;
  *) echo "usage: $0 {up|bootstrap|status|stop|destroy|env}"; exit 1 ;;
esac
