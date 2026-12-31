# ServeFlow

ServeFlow brings guest ordering, reservations, kitchen preparation and staff operations into one restaurant workspace. Customers can follow an order through a private link while staff manage the menu, stock and requests in PostgreSQL.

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

![Olive & Ember homepage with house favourites, table reservations, kitchen photography and visitor information](homepage.jpg)
