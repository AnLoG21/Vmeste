#!/usr/bin/env bash
# Safe VPS disk GC for Vmeste. Removes only reclaimable Docker/journal/tmp/log junk.
# Usage:
#   ./scripts/ops-disk-gc.sh            # prune if free < MIN_FREE_MB
#   ./scripts/ops-disk-gc.sh --force    # prune always
#   ./scripts/ops-disk-gc.sh --report   # print df (+ prune if free < MIN_FREE_MB)
#   ./scripts/ops-disk-gc.sh --install-cron
set -euo pipefail

MIN_FREE_MB="${DISK_GC_MIN_FREE_MB:-2500}"
JOURNAL_MAX="${DISK_GC_JOURNAL_MAX:-50M}"
CRON_PATH="/etc/cron.d/vmeste-disk-gc"
INSTALL_PATH="/usr/local/sbin/vmeste-disk-gc.sh"
LOG_PATH="/var/log/vmeste-disk-gc.log"

free_mb() { df -Pm / | awk 'NR==2 {print $4}'; }

report() {
  echo "[disk-gc] $(date -Is) host=$(hostname)"
  df -h / || true
  if command -v docker >/dev/null 2>&1; then
    docker system df 2>/dev/null || true
    echo "[disk-gc] top volumes:"
    # Avoid pipefail SIGPIPE from `head` closing early.
    du -sh /var/lib/docker/volumes/* 2>/dev/null | sort -hr | head -15 | cat || true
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
    docker buildx prune -af >/dev/null 2>&1 || true
    # Dangling volumes only — never -a (would wipe named DB volume if unused briefly).
    docker volume prune -f >/dev/null 2>&1 || true

    # Truncate huge container JSON logs (images stay; free grows).
    if [[ -d /var/lib/docker/containers ]]; then
      find /var/lib/docker/containers -name '*-json.log' -size +20M -print -exec truncate -s 0 {} \; 2>/dev/null || true
    fi
    # Asterisk / app logs inside volumes (this volume alone was ~21G of messages)
    if [[ -d /var/lib/docker/volumes ]]; then
      find /var/lib/docker/volumes -type f \( -name 'messages.log' -o -name 'messages' -o -name 'queue_log' -o -name 'full' \) \
        -size +5M -print -exec truncate -s 0 {} \; 2>/dev/null || true
      find /var/lib/docker/volumes -type f -name '*.log' -size +20M -print -exec truncate -s 0 {} \; 2>/dev/null || true
      # Anything still huge under the asterisk_logs volume is log noise, not media.
      if [[ -d /var/lib/docker/volumes/vmeste_asterisk_logs ]]; then
        find /var/lib/docker/volumes/vmeste_asterisk_logs -type f -size +10M -print -exec truncate -s 0 {} \; 2>/dev/null || true
      fi
    fi
  fi

  journalctl --vacuum-size="$JOURNAL_MAX" >/dev/null 2>&1 || true
  apt-get clean >/dev/null 2>&1 || true
  rm -rf /var/cache/apt/archives/*.deb /var/cache/apt/archives/partial/* 2>/dev/null || true
  rm -rf /var/tmp/* /tmp/* 2>/dev/null || true

  if [[ -d /opt/vmeste ]]; then
    # Build junk must not live on the tiny VPS
    rm -rf /opt/vmeste/frontend/node_modules /opt/vmeste/tmp-apk \
      /opt/vmeste/frontend/android/.gradle /opt/vmeste/frontend/android/app/build \
      /opt/vmeste/frontend/android/build 2>/dev/null || true
    find /opt/vmeste -type d -name '__pycache__' -prune -exec rm -rf {} + 2>/dev/null || true
    if [[ -d /opt/vmeste/.git ]]; then
      git -C /opt/vmeste gc --prune=now >/dev/null 2>&1 || true
      rm -f /opt/vmeste/.git/objects/pack/tmp_pack_* /opt/vmeste/.git/objects/tmp_* 2>/dev/null || true
    fi
  fi

  # Truncate huge host logs (keep last 1–2MB)
  for f in /var/log/vmeste-disk-gc.log /var/log/syslog /var/log/auth.log /var/log/kern.log; do
    [[ -f "$f" ]] || continue
    local sz
    sz=$(wc -c <"$f" 2>/dev/null || echo 0)
    if [[ "${sz:-0}" -gt 5242880 ]]; then
      tail -c 2097152 "$f" >"${f}.tmp" && mv "${f}.tmp" "$f" || true
    fi
  done

  if command -v snap >/dev/null 2>&1; then
    snap list --all 2>/dev/null | awk '/disabled/{print $1, $3}' | while read -r name rev; do
      snap remove "$name" --revision="$rev" 2>/dev/null || true
    done
  fi

  report
}

trim_asterisk_logs() {
  # Always reclaim Asterisk log volume bloat (can grow to tens of GB).
  if [[ -d /var/lib/docker/volumes/vmeste_asterisk_logs ]]; then
    echo "[disk-gc] trimming vmeste_asterisk_logs…"
    find /var/lib/docker/volumes/vmeste_asterisk_logs -type f -size +10M -print -exec truncate -s 0 {} \; 2>/dev/null || true
  fi
}

maybe_prune() {
  local cur
  cur="$(free_mb)"
  # Cheap, always-on: Asterisk messages must not fill the disk again.
  trim_asterisk_logs
  if [[ "${cur:-0}" -lt "$MIN_FREE_MB" ]]; then
    echo "[disk-gc] free ${cur}MiB < ${MIN_FREE_MB}MiB — running prune"
    prune
  else
    echo "[disk-gc] free ${cur}MiB ≥ ${MIN_FREE_MB}MiB — skip full prune"
    report
  fi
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
  --report)
    report || true
    maybe_prune || true
    exit 0
    ;;
  --install-cron) install_cron; exit 0 ;;
  --force)
    report || true
    prune || true
    exit 0
    ;;
  "")
    report || true
    maybe_prune || true
    exit 0
    ;;
  *)
    echo "usage: $0 [--report|--force|--install-cron]" >&2
    exit 2
    ;;
esac
