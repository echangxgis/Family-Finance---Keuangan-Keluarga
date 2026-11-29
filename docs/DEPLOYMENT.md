# Deployment Guide

## Prerequisites
- Node.js 20+
- PostgreSQL 14+
- HTTPS domain

## Steps
1. Clone repository and install dependencies:
   ```bash
   npm ci
   ```
2. Configure environment variables (see `.env.example`).
3. Generate Prisma client:
   ```bash
   npx prisma generate
   ```
4. Run migrations:
   ```bash
   npx prisma migrate deploy
   ```
5. Build:
   ```bash
   npm run build
   ```
6. Start:
   ```bash
   npm start
   ```

## WhatsApp Webhook
- Set webhook URL in Meta Developer Dashboard to `https://<domain>/api/whatsapp/webhook`.
- Verify token must match `WHATSAPP_VERIFY_TOKEN`.
- Subscribe to `messages` field.

## Backup
Run `scripts/backup.ps1` periodically (cron/Task Scheduler).

## Monitoring
- Check `/api/whatsapp/webhook` logs for failed events (`WebhookEvent.status = FAILED`).
- Review `AuditLog` for sensitive actions.
