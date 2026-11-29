# Family Finance — Keuangan Keluarga

Aplikasi pencatatan keuangan keluarga berbasis web, terintegrasi WhatsApp, dengan database PostgreSQL dan dashboard realtime.

## Tech Stack

- Next.js 16 (App Router, TypeScript)
- Tailwind CSS
- Prisma 6 + PostgreSQL
- JWT session (httpOnly cookie)
- WhatsApp Business Platform Cloud API (webhook)

## Setup Lokal

1. Install dependencies:
   ```bash
   npm install
   ```
2. Salin env:
   ```bash
   cp .env.example .env
   ```
   Isi `DATABASE_URL` dan secret lainnya.
3. Jalankan database PostgreSQL lokal (atau gunakan Prisma dev):
   ```bash
   npx prisma dev
   ```
4. Push schema:
   ```bash
   npx prisma db push
   ```
5. Jalankan app:
   ```bash
   npm run dev
   ```
6. Buka http://localhost:3000, daftar akun baru.

## Environment Variables

Lihat `.env.example`. Credential WhatsApp diperoleh dari Meta Developer Dashboard.

## WhatsApp Webhook

- Endpoint: `POST /api/whatsapp/webhook`
- Verifikasi: `GET /api/whatsapp/webhook` dengan hub.verify_token
- Atur webhook URL di Meta Dashboard ke `https://<domain>/api/whatsapp/webhook`.

## Testing

```bash
npm run test
npm run lint
npx tsc --noEmit
npm run build
```

## Deployment

Deploy ke Vercel/Node hosting. Set env vars. Jalankan `prisma migrate deploy` saat deploy.

## Backup & Restore

Gunakan `pg_dump` / `pg_restore` pada database PostgreSQL. Simpan bukti transaksi (folder uploads / object storage) secara berkala.

## Keamanan

- RLS tidak digunakan (single app DB); otorisasi dilakukan di server via family_id.
- Semua secret di env, tidak di source code.
- File bukti disimpan privat; akses via signed URL (implementasi produksi).
