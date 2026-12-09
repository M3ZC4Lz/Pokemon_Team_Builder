#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env.db ] && . ./.env.db

if command -v docker >/dev/null 2>&1 && [ "${DB_MODE:-docker}" = "docker" ]; then
  psql_run() { docker compose exec -T db psql -v ON_ERROR_STOP=1 -U champs -d champs "$@"; }
else
  : "${PGHOST:=127.0.0.1}"; : "${PGPORT:=5432}"; : "${PGUSER:=champs}"; : "${PGDATABASE:=champs}"
  export PGHOST PGPORT PGUSER PGDATABASE
  PSQL_BIN="${PSQL_BIN:-psql}"
  psql_run() { "$PSQL_BIN" -v ON_ERROR_STOP=1 "$@"; }
fi

psql_run -q -c "create table if not exists seed_migrations (filename text primary key, applied_at timestamptz not null default now());"

for f in db/seeds/*.sql; do
  name="$(basename "$f")"
  applied="$(psql_run -tA -c "select 1 from seed_migrations where filename = '${name}'")"
  if [ -n "${applied}" ]; then
    echo "skip ${name} (already applied)"
    continue
  fi
  echo "apply ${name}"
  psql_run -q -f - < "${f}"
  psql_run -q -c "insert into seed_migrations (filename) values ('${name}')"
done

echo "seeds done"
