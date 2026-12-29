# The Geneva MUN — Backend, Admin & Vercel Setup Guide

This guide walks you through connecting **Supabase Auth + PostgreSQL**, enabling the **Admin Dashboard (`/admin`)**, seeding the **120-country topic dataset**, configuring **Google Form sync**, and enabling **Visitor Analytics**.

All existing branding, fonts, colors, logo, Home page, Committees page, and `conferenceConfig.json` details remain intact.

---

## 1. Create a Free Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor** → **New query**.
3. Copy the entire contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

This creates:
- `admin_users` — allowlist of authorized admin accounts (Row Level Security enforced).
- `site_settings` — live switches for `matrix_public` (default `false`), `registration_open` (default `false`), `google_form_url`, and `google_sheet_csv_url`.
- `country_allocations` — full delegate & country allocation table with **strict one-person, one-country unique indexes** (unique country code/name + unique email among `Assigned` seats).
- `public_country_matrix` — **PII-free** SQL view returning rows *only* when `matrix_public = true` (never exposes delegate names, emails, phones, schools, or notes).
- `page_visits` — anonymous insert-only visitor analytics table (readable only by admins).

---

## 2. Create Your Admin Login (No Hardcoded Passwords)

1. In Supabase Dashboard, go to **Authentication → Users → Add User → Create new user**.
2. Enter your admin email (e.g., `geneva.model.un@gmail.com`) and a strong password, and check **Auto Confirm User**.
3. Optionally disable public sign-ups under **Authentication → Providers → Email → Enable Sign Ups (OFF)**.
4. Back in **SQL Editor**, allowlist your user as an admin (replace the email if different):

```sql
insert into public.admin_users (user_id, email, role)
select id, email, 'admin'
from auth.users
where email = 'geneva.model.un@gmail.com'
on conflict (user_id) do nothing;
```

---

## 3. Add Environment Variables in Vercel

1. In Supabase Dashboard, go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon public key** (never expose the `service_role` key in the browser!)
2. In **Vercel → Your Project (`geneva-mun-live`) → Settings → Environment Variables**, add:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://your-project-ref.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `your-supabase-anon-public-key` |
| `VITE_GOOGLE_FORM_URL` *(optional fallback)* | `https://docs.google.com/forms/d/e/.../viewform` |

3. Trigger a **Redeploy** in Vercel so Vite bundles the new environment variables.

For local development, copy `.env.example` to `.env.local` and fill in the same values.

---

## 4. First Login & Seeding 120 Countries

1. Open `https://geneva-mun-live.vercel.app/admin` (or click **Secretariat Admin** in the footer).
2. Sign in with your Supabase Auth email and password.
3. Open the **Allocations** tab and click **Seed 120 Countries**.
   - Loads all 120 unique real countries from [`src/data/countriesByTopic.json`](src/data/countriesByTopic.json) (`DISEC: 35`, `UNHRC: 35`, `UNCSW: 35`, `IP: 15`) with logical real-world topic groupings.
4. From **Overview & Controls**, use the single-click switches to toggle:
   - **Country Matrix Visibility** (`Private` ↔ `Public`)
   - **Public Registration Page** (`Closed` ↔ `Open`)

---

## 5. Google Form Integration & Sync

1. Open **`/admin` → Google Form & CSV**.
2. Paste your Google Form URL and click **Save Form Settings**.
3. **Syncing Responses (CSV Upload — built in):**
   - In Google Forms → **Responses** → **Link to Sheets**.
   - In Google Sheets → **File → Download → Comma Separated Values (.csv)**.
   - Upload the `.csv` file inside **Admin Dashboard → Google Form & CSV**.
   - Verify the auto-mapped columns (`Name`, `Email`, `Committee`, `Country`, `Institution`, `Notes`) and click **Import**.
   - Duplicate delegate emails and already-taken countries are automatically skipped and reported.
4. **Optional Automated Sync:** You can add a Google Apps Script `onFormSubmit` trigger that sends a POST request to a Vercel Serverless Function (`/api/form-webhook`) using your server-side Supabase `service_role` key to insert new rows automatically while preserving the same unique constraints.

---

## 6. Visitor Tracking

- **Vercel Analytics** (`@vercel/analytics/react`) is already mounted in [`src/App.jsx`](src/App.jsx). Enable it inside **Vercel → Project → Analytics → Enable**.
- **Supabase Visitor Log** automatically records anonymous route visits (`path`, `referrer`, `device_type`, `browser`, `screen_size`, `timezone`, `visited_at`) excluding `/admin`, viewable and exportable under **`/admin` → Visitor Analytics**.

---

## 7. Easy Future Editing

- **Branding, venue, email, tagline, committees, schedule:** [`src/config/conferenceConfig.json`](src/config/conferenceConfig.json)
- **120-country topic catalog:** [`src/data/countriesByTopic.json`](src/data/countriesByTopic.json)
- **Background Guides:** [`src/data/prepHubData.js`](src/data/prepHubData.js)
- **Legacy registration page:** [`src/pages/RegisterPage.jsx`](src/pages/RegisterPage.jsx) (kept intact behind `registration_open`)
- **Database schema & RLS policies:** [`supabase/schema.sql`](supabase/schema.sql)
