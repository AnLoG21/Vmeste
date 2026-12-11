#!/usr/bin/env bash
# One-shot disk recovery for low-RAM/low-disk VPS (safe for named app volumes).
set -euo pipefail

echo "[free-disk] $(date -Is)"
echo "[free-disk] before:"
df -h / /var/lib/docker 2>/dev/null || df -h /
docker system df 2>/dev/null || true

echo "[free-disk] pruning Docker (containers/images/build-cache; NOT volumes)..."
docker container prune -f >/dev/null 2>&1 || true
docker image prune -af >/dev/null 2>&1 || true
docker builder prune -af >/dev/null 2>&1 || true
# BuildKit cache can linger separately on some installs.
docker buildx prune -af >/dev/null 2>&1 || true

echo "[free-disk] trimming journals / apt (if present)..."
journalctl --vacuum-size=50M >/dev/null 2>&1 || true
apt-get clean >/dev/null 2>&1 || true
rm -rf /var/cache/apt/archives/*.deb /var/cache/apt/archives/partial/* 2>/dev/null || true
rm -rf /var/tmp/* /tmp/* 2>/dev/null || true

# Old docker logs from long-running containers.
if [[ -d /var/lib/docker/containers ]]; then
  find /var/lib/docker/containers -name '*-json.log' -size +20M -print -exec truncate -s 0 {} \; 2>/dev/null || true
fi

# Asterisk / app logs in any docker volume.
if [[ -d /var/lib/docker/volumes ]]; then
  find /var/lib/docker/volumes -type f \( -name 'messages.log' -o -name 'messages' -o -name 'queue_log' -o -name 'full' \) \
    -size +20M -print -exec truncate -s 0 {} \; 2>/dev/null || true
  find /var/lib/docker/volumes -type f -name '*.log' -size +50M -print -exec truncate -s 0 {} \; 2>/dev/null || true
fi

# Build junk that must not live on the tiny VPS
if [[ -d /opt/vmeste ]]; then
  rm -rf /opt/vmeste/frontend/node_modules /opt/vmeste/tmp-apk \
    /opt/vmeste/frontend/android/.gradle /opt/vmeste/frontend/android/app/build \
    /opt/vmeste/frontend/android/build 2>/dev/null || true
fi

echo "[free-disk] after:"
df -h / /var/lib/docker 2>/dev/null || df -h /
docker system df 2>/dev/null || true
echo "[free-disk] done — then: cd /opt/vmeste && ./scripts/deploy-prod.sh"
