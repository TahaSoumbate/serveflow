# Configuration

Use a dedicated PostgreSQL database. Copy .env.example to .env. Keep environment files private. Set DATABASE_URL to your PostgreSQL connection URI. Use DIRECT_URL for migrations if DATABASE_URL uses a pooler. Set BUSINESS_SLUG to a stable unique identifier. Generate BETTER_AUTH_SECRET with a password manager (at least 32 random bytes). BETTER_AUTH_URL must be the exact origin without a trailing slash. Use https in production so cookies are Secure. Local HTTP is only for localhost.

After npm ci, npm run generate and npm run migrate, provision the first administrator once in PowerShell.

```powershell
$env:ADMIN_EMAIL = Read-Host 'Owner email'
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host -AsSecureString 'Owner password (16–128 characters)')).Password
try { npm run setup } finally { Remove-Item Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL }
```

This creates a sample business, permissions and owner. It does not reset existing owners. Optionally run node --import tsx scripts/menu.ts once for illustrative dishes and tables. Set actual hours, name, currency, policies, contact information and menu before use. Keep the storage directory writable on a persistent private disk. Uploaded images are served publicly. Use one persistent Node host for local file storage.

Sign in at /admin/login. Assign permissions in Staff. Kitchen staff only see the production queue by default. The sample uses one day schedule repeated daily, 90-minute tables, pay at counter and promotional announcements. Changing currency does not convert menu prices. Cancellation after preparation leaves consumed stock deducted. Archive retains historical order data.

## Supabase

Use a dedicated Supabase project with an empty public schema. Disable the Data API before migrating. Use Supabase Postgres connection URIs above, with the direct migration connection and a server role that can access tables with RLS. Apply prisma/supabase.sql from the SQL editor after migrations. It restricts all public schema tables, so never apply this script to a shared project. Disable public Realtime access. Keep anonymous and authenticated users denied on realtime.messages. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY only in server secrets and restart. The server listens to private Broadcast topics over WebSockets and relays empty invalidation signals through /api/live after checking the business and request. Allow unbuffered event streams through the proxy. Without credentials, the app refreshes server reads every five seconds. With subscriptions, it also refreshes periodically and after reconnect. Run two independent browser sessions and verify menu changes and order progression within the subscription interval. Check for ready and change signals in the stream to distinguish WebSockets from polling.

## Verification

npm test runs validation. In an isolated, disposable local database with the sample menu and open hours set TEST_DATABASE=local to exercise checkout, permissions and recipe deductions. These integration tests insert records. Never run them against production. Run npm run build and npm start for a production preview. Use migrations on an empty database for a fresh demo.

## Optional n8n contract

The database notification outbox records order.created with orderId, order.status with orderId and status, and reservation.created with reservationId. Each JSON POST contains version 1, id, businessId, event, at (ISO UTC) and payload. No guest contact details or private tracking links are required.

After configuring a trusted n8n HTTPS endpoint, set N8N_WEBHOOK_URL and N8N_WEBHOOK_TOKEN in server secrets. Configure Header Auth for Authorization with Bearer followed by a space and that token. Deduplicate by Idempotency-Key before processing. Return 2xx only after acceptance. Run node --import tsx scripts/deliver.ts from a single scheduled worker. Each run processes up to 50 events oldest first. Failed delivery leaves the event pending for retry on the next run. No worker runs automatically. Review pending demo events before connecting a real endpoint.
