# GoGreen

React Router with server-side rendering.

```sh
npm install
npm run dev
```

## Supabase

1. Open the project's [SQL editor](https://supabase.com/dashboard/project/lbzxytpsdzatdlhfggwp/sql/new), paste `supabase/schema.sql`, and run it once.
2. Copy `.env.example` to `.env`.
3. Add the project's publishable key from **Settings → API Keys** as `SUPABASE_PUBLISHABLE_KEY`, then restart the dev server.

The database has one `transactions` table linked to Supabase Auth users. Amounts use cents or øre: `-4500` means a purchase of `45.00`. Bank account and transaction IDs prevent duplicate imports. The streak can be calculated from completed, flagged transactions instead of stored separately.

Signed-in users can read only their own transactions. Writes are reserved for a trusted server integration or the SQL editor. Never put a secret or service-role key in the browser.

`app/lib/supabase.server.ts` creates a request-scoped client for loaders and actions. Return its `headers` with the response so refreshed session cookies are saved. Production hosting must provide the same environment variables.

This prepares storage and the server client. The page still uses sample data; sign-in, bank syncing, and transfers are not connected yet. Set-aside fields record transfer status but do not move money.

## Checks

```sh
npm run typecheck
npm run build
```

Run the production build with `npm start`.
