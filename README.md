# Daily.

A personal planner with three pages:

- **To-Do**: tasks for each day, a month calendar that colours past days by how much got done, and carry-over of unfinished tasks.
- **Notes**: notes organised in folders.
- **Topics**: important topics for each subject, with a status and a ★ for important ones.

Built with Next.js, Tailwind CSS and Supabase (email sign-in and storage).

## Run it locally

1. Install dependencies:
   ```
   npm install
   ```
2. Create a Supabase project, open **SQL Editor**, and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.local.example` to `.env.local` and fill in the project URL and the **publishable** (or anon) key.
   Never use the `service_role` / secret key: this key is sent to the browser.
4. Start the app:
   ```
   npm run dev
   ```
   and open http://localhost:3000.

## How data is stored

Each signed-in user has one row per kind of data (tasks, notes, folders, topics, subjects)
in the `user_data` table. Row level security means a user can only read and change their own rows.
A copy is also kept in the browser so pages open instantly; it is removed on sign-out.

## Deploy (Vercel)

1. Push this repository to GitHub and import it in Vercel.
2. Add the two environment variables from `.env.local` in **Project → Settings → Environment Variables**.
3. In Supabase, open **Authentication → URL Configuration** and set **Site URL** to the Vercel URL.
   Also add it under **Redirect URLs**, so sign-up confirmation emails link to the live site.
