# Alerting and on-call routing (#46)

## What must page someone

| Signal | Source | Suggested threshold | Severity |
| --- | --- | --- | --- |
| API readiness fails | `GET /api/v1/health/ready` | 2 consecutive failures in 2 minutes | SEV-1 |
| API liveness fails | `GET /api/v1/health` | 1 failure | SEV-1 |
| HTTP 5xx rate | `/api/v1/metrics` `orpheo_http_requests_total{status=~"5.."}` | >2% of requests for 5 minutes | SEV-2 |
| High latency | `orpheo_http_request_duration_ms` p95 | >2s for 10 minutes on auth/rooms | SEV-2 |
| Redis/Postgres dependency error | readiness JSON `dependencies` | any `error` for 2 minutes | SEV-1 |
| Socket connect failures | API logs `socket.connect` with `ok:false` surge | sustained spike vs baseline | SEV-2 |

Never put tokens, passwords, cookies, uploaded media, emails, or chat bodies in alert payloads.

## Wire-up options

### 1. Uptime / synthetic checks (minimum)

Point an external monitor (Better Stack, UptimeRobot, Checkly, etc.) at:

- `https://api.your-domain.com/api/v1/health`
- `https://api.your-domain.com/api/v1/health/ready`

Route failures to Slack/PagerDuty/email. This covers process death and dependency outages without scraping metrics.

### 2. Cron + webhook (self-hosted Compose)

```bash
# every minute
* * * * * HEALTH_URL=https://api.your-domain.com/api/v1/health/ready ALERT_WEBHOOK_URL=https://hooks.slack.com/... ./scripts/health-alert.sh
```

`scripts/health-alert.sh` exits `0` when ready, `2` when alerting. It POSTs only status code, health URL, and a truncated readiness body.

### 3. Prometheus scrape (optional)

Protect `/api/v1/metrics` with `METRICS_TOKEN`. Scrape each API replica and alert on 5xx ratio / latency using the table above. Metrics are process-local — aggregate across replicas in the monitoring backend.

## Production verification checklist

- [ ] External monitor hits liveness + readiness over HTTPS
- [ ] A forced readiness failure (stop Redis briefly in staging) produces a human-visible alert
- [ ] Alert destination reaches the person on-call within the SEV-1 target
- [ ] Vercel deploy failures notify the same channel (platform native)
- [ ] Railway/host disk and Postgres automated backup failure alerts are enabled when using managed services
