# ServeFlow

The workspace previously contained two React/Vite sites and an Angular site. None supplies a Next.js server or shared database. ServeFlow is an independent Next.js App Router application.

## Boundaries

Public server components read published data through Prisma. Browser components handle the basket, interactive forms and change notifications. Server endpoints validate with Zod and derive the business from server configuration. Better Auth handles staff sessions. The data access layer checks active staff membership and permissions on every request. Guest orders use opaque tracking identifiers. Administration URLs are excluded from indexing. Unknown URLs return 404.

## Records

A business owns settings, staff, menu, guests, orders, seating, stock and offers. Roles carry permissions. Orders retain immutable item names, selected options and decimal prices. Transactions serialize order changes and append status history. Recipes connect ingredients to products. Stock movements record changes. Audit logs and notifications support operational review and later integrations.

## Delivery order and routes

1. Foundation with database migrations, staff provisioning, /admin/login, protected /admin/dashboard, layouts and error handling.
2. Public /, /menu, /menu/[slug], /cart, /checkout, /order-confirmation/[id], /track/[id], /about, /contact, /terms and /privacy.
3. Staff /admin/orders, /admin/orders/[id], /admin/menu, /admin/menu/products, /admin/menu/categories, /admin/customers and /admin/settings.
4. Supabase change notifications, authorized staff updates, tracking and /admin/kitchen. Re-read canonical data after changes and reconnects. Poll when disconnected.
5. /reservations plus /admin/inventory, /admin/reservations, /admin/promotions, /admin/analytics and /admin/staff.
6. Integration, permissions, browser, responsive and production checks.
7. Document webhook contracts and independent n8n delivery.

Use local PostgreSQL for development. Hosted Supabase configuration is separate. Never expose a service role key.
