# ServeFlow

ServeFlow brings guest ordering, reservations, kitchen preparation and staff operations into one restaurant workspace. Customers can follow an order through a private link while staff manage the menu, stock and requests in PostgreSQL.

[Customer website](#customer-website) · [Admin dashboard](#admin-dashboard)

## Run locally

Use Node.js 24 and an empty PostgreSQL database. Configure `.env` using the [setup guide](SETUP.md), then run these commands in PowerShell.

```powershell
npm ci
npm run generate
npm run migrate
$env:ADMIN_EMAIL = Read-Host 'Owner email'
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host -AsSecureString 'Owner password (16–128 characters)')).Password
try { npm run setup } finally { Remove-Item Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL }
node --import tsx scripts/menu.ts
npm run dev
```

Open http://localhost:5180. On subsequent starts, run only `npm run dev`.

## Customer website

![Olive & Ember homepage with house favourites, table reservations, kitchen photography and visitor information](homepage.jpg)

## Admin dashboard

Restaurant staff can check daily sales, follow orders from the kitchen to pickup, and spot low stock. The preview uses sample data.

![ServeFlow admin dashboard showing daily revenue in MAD, order statuses, best sellers and stock alerts](admin-dashboard.png)
