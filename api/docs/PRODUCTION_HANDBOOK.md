# BigGift Production Operations Handbook

## Deployment Strategy
We recommend **Blue/Green Deployment** to ensure zero downtime and safe rollbacks.

### Rollback Procedure
1. **Identify Failure**: Monitor `/health` and error rates in structured logs.
2. **Shift Traffic**: Immediate shift load balancer back to the 'Green' (previous) environment.
3. **Database Rollback**: Only perform `alembic downgrade` if absolutely necessary and data loss is controlled. Prefer fixing forward.

## Scaling
- **Horizontal**: The API is stateless; add more instances as needed behind a Load Balancer.
- **Database**: Use Read Replicas for catalog and history lookups to reduce load on the Primary.

## Maintenance
- **Backups**: Verified daily via `scripts/backup_db.py`.
- **Security**: Monthly audits of `X-Request-ID` logs for anomalous patterns.
- **Idempotency**: Monitor for `already_processed` responses in logs to identify duplicate submission attempts.
