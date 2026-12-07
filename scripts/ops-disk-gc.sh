#!/usr/bin/env bash
# Safe VPS disk GC for Vmeste. Removes only reclaimable Docker/journal/tmp junk.
# Usage:
#   ./scripts/ops-disk-gc.sh            # prune if free < MIN_FREE_MB
#   ./scripts/ops-disk-gc.sh --force    # prune always
#   ./scripts/ops-disk-gc.sh --report   # print df only
#   ./scripts/ops-disk-gc.sh --install-cron
set -euo pipefail

MIN_FREE_MB="${DISK_GC_MIN_FREE_MB:-2500}"
JOURNAL_MAX="${DISK_GC_JOURNAL_MAX:-80M}"
CRON_PATH="/etc/cron.d/vmeste-disk-gc"
INSTALL_PATH="/usr/local/sbin/vmeste-disk-gc.sh"
LOG_PATH="/var/log/vmeste-disk-gc.log"

free_mb() { df -Pm / | awk 'NR==2 {print $4}'; }

report() {
  echo "[disk-gc] $(date -Is) host=$(hostname)"
  df -h /
  if command -v docker >/dev/null 2>&1; then
    docker system df 2>/dev/null || true
  fi
  echo "[disk-gc] free_mb=$(free_mb)"
}

prune() {
  echo "[disk-gc] pruning…"
  if command -v docker >/dev/null 2>&1; then
    # Keep named volumes (Postgres data). Drop unused images/containers/networks/build cache.
    docker container prune -f >/dev/null 2>&1 || true
    docker image prune -af >/dev/null 2>&1 || true
    docker network prune -f >/dev/null 2>&1 || true
    docker builder prune -af >/dev/null 2>&1 || true
    # Dangling volumes only — never -a (would wipe named DB volume if unused briefly).
    docker volume prune -f >/dev/null 2>&1 || true
  fi
  journalctl --vacuum-size="$JOURNAL_MAX" >/dev/null 2>&1 || true
  rm -rf /var/tmp/* /tmp/* 2>/dev/null || true
  if [[ -d /opt/vmeste/.git ]]; then
    git -C /opt/vmeste gc --prune=now >/dev/null 2>&1 || true
    rm -f /opt/vmeste/.git/objects/pack/tmp_pack_* /opt/vmeste/.git/objects/tmp_* 2>/dev/null || true
  fi
  # Truncate huge app logs if any (keep last 2MB)
  for f in /var/log/vmeste-disk-gc.log; do
    [[ -f "$f" ]] || continue
    local sz
    sz=$(wc -c <"$f" 2>/dev/null || echo 0)
    if [[ "${sz:-0}" -gt 5242880 ]]; then
      tail -c 2097152 "$f" >"${f}.tmp" && mv "${f}.tmp" "$f" || true
    fi
  done
  report
}

install_cron() {
  local src
  src="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
  install -m 755 "$src" "$INSTALL_PATH"
  cat >"$CRON_PATH" <<EOF
# Vmeste: reclaim Docker/journal junk when the root disk gets tight.
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
17 4 * * * root $INSTALL_PATH >>$LOG_PATH 2>&1
EOF
  chmod 644 "$CRON_PATH"
  echo "[disk-gc] installed cron $CRON_PATH → $INSTALL_PATH (daily 04:17)"
}

MODE="${1:-}"
case "$MODE" in
  --report) report; exit 0 ;;
  --install-cron) install_cron; exit 0 ;;
  --force) report; prune; exit 0 ;;
  "")
    report
    cur="$(free_mb)"
    if [[ "${cur:-0}" -lt "$MIN_FREE_MB" ]]; then
      echo "[disk-gc] free ${cur}MiB < ${MIN_FREE_MB}MiB — running prune"
      prune
    else
      echo "[disk-gc] free ${cur}MiB ≥ ${MIN_FREE_MB}MiB — skip prune"
    fi
    ;;
  *)
    echo "usage: $0 [--report|--force|--install-cron]" >&2
    exit 2
    ;;
esac
