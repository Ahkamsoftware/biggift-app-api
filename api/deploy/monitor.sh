#!/usr/bin/env bash
# Health monitor. Cron: */10 * * * * /opt/biggift/deploy/monitor.sh >> /var/log/biggift-monitor.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."

SITE_URL="${SITE_URL:-https://biggift.in}"
HEALTH_URL="${HEALTH_URL:-https://api.biggift.in/health/ready}"
ALERT_WEBHOOK_URL="${ALERT_WEBHOOK_URL:-}"
WINDOW="${WINDOW:-10m}"
MAX_5XX="${MAX_5XX:-10}" MAX_AUTH_FAIL="${MAX_AUTH_FAIL:-50}" MAX_429="${MAX_429:-100}"
MIN_CERT_DAYS="${MIN_CERT_DAYS:-14}" MAX_DISK_PCT="${MAX_DISK_PCT:-85}"
LOG_CMD="${LOG_CMD-docker compose -f docker-compose.prod.yml logs --no-log-prefix --since $WINDOW nginx}"

alerts=()
curl -sf --max-time 10 "$SITE_URL" >/dev/null 2>&1 || alerts+=("Site unreachable: $SITE_URL")
curl -sf --max-time 10 "$HEALTH_URL" >/dev/null 2>&1 || alerts+=("Backend health check failed: $HEALTH_URL")

for url in "$SITE_URL" "$HEALTH_URL"; do
    [[ "$url" == https://* ]] || continue
    host="${url#https://}"; host="${host%%/*}"
    name="${host%%:*}"; [[ "$host" == *:* ]] || host="$host:443"
    cert=$(openssl s_client -servername "$name" -connect "$host" </dev/null 2>/dev/null) || cert=""
    if ! openssl x509 -noout -checkend $((MIN_CERT_DAYS * 86400)) <<<"$cert" >/dev/null 2>&1; then
        alerts+=("TLS certificate for $name is missing or expires within $MIN_CERT_DAYS days")
    fi
done

disk=$(df -P / | awk 'NR==2 {gsub(/%/,""); print $5}')
[[ "$disk" -le "$MAX_DISK_PCT" ]] || alerts+=("Disk usage at ${disk}%")

if logs=$($LOG_CMD 2>/dev/null); then
    # nginx access log: ... "METHOD /path HTTP/x" STATUS bytes ...
    count() { grep -cE "HTTP/[0-9.]+\" ($1) " <<<"$logs" || true; }
    n=$(count '5[0-9][0-9]'); [[ "$n" -le "$MAX_5XX" ]] || alerts+=("$n server errors (5xx) in $WINDOW")
    n=$(count '401|403'); [[ "$n" -le "$MAX_AUTH_FAIL" ]] || alerts+=("$n auth failures in $WINDOW")
    n=$(count '429'); [[ "$n" -le "$MAX_429" ]] || alerts+=("$n rate-limited requests in $WINDOW")
else
    alerts+=("Could not read access logs")
fi

if [[ ${#alerts[@]} -eq 0 ]]; then
    echo "[OK] $(date -u +%FT%TZ) all checks passed"
    exit 0
fi
message=$(printf '• %s\n' "${alerts[@]}")
echo "[ALERT] $(date -u +%FT%TZ)"$'\n'"$message"
if [[ -n "$ALERT_WEBHOOK_URL" ]]; then
    payload=$(python3 -c 'import json,sys; print(json.dumps({"text": sys.argv[1], "content": sys.argv[1]}))' "[$(hostname)] BigGift alert"$'\n'"$message")
    curl -sf --max-time 10 -H 'Content-Type: application/json' -d "$payload" "$ALERT_WEBHOOK_URL" >/dev/null || echo "Alert delivery failed" >&2
fi
exit 1
