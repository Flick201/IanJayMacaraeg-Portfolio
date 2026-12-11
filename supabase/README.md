# Portfolio inbox (Supabase)

Contact-form messages are stored in a Supabase Postgres database and read in the private page `/admin.html`.

```
visitor ──► contact.html ──► Edge Function `submit-message` ──► table `messages`
                              (CORS allow-list, honeypot,          (only admins can read)
                               Cloudflare Turnstile check,
                               rate limit, validation)
admin.html ──► Supabase Auth (e-mail + password) ──► policies: only users listed in `admins`
```

EmailJS stays on as an e-mail alert for every message, and as a fallback if the inbox is unreachable.

## Files

| File | What it is |
|---|---|
| `schema.sql` | Tables `messages` and `admins`, Row Level Security, policies, live updates. Safe to re-run. |
| `functions/submit-message/index.ts` | The only way a message can be written. Deployed in the dashboard (Edge Functions) with **Verify JWT off**. |
| `../assets/js/config.js` | Public project URL and publishable key (safe to publish). |
| `../admin.html`, `../assets/js/admin.js`, `../assets/css/admin.css` | The private inbox page. Not linked from the site, `noindex`. |

## Keeping the free project awake

Supabase pauses free projects after about a week of inactivity. `.github/workflows/keep-supabase-awake.yml` calls the harmless `public.ping()` function every Monday and Thursday. GitHub switches scheduled workflows off after 60 days without repository activity, so make a commit or press **Run workflow** in the Actions tab now and then.

## Editing videos and web projects from the admin page

`content.sql` (run once in the SQL editor, after `schema.sql`) creates the `videos` and `web_projects` tables, their security rules and the public `portfolio` picture bucket. `seed.sql` fills them with the content the site shipped with (it only runs while the tables are empty).

- Public visitors can **read published rows only**. Only accounts listed in `admins` can add, change, reorder, hide or delete rows, or upload pictures.
- The home and Projects pages already contain this content as plain HTML. In the browser, `assets/js/main.js` asks the database for the live list and re-draws a list only when it differs, so the site still works if the database is unreachable. If the database answers with nothing at all, the built-in content is kept.
- In `admin.html` the **Videos** and **Web projects** tabs manage the rows. Pictures are resized in the browser and stored as WebP in the `portfolio` bucket.
- Pages in `build.py` and the database seed describe the same starting content; after the first edit in the admin page the database is the source of truth.

## Secrets (never commit these)

Set in **Supabase > Edge Functions > Secrets**:

* `TURNSTILE_SECRET`: the *secret* key of the Cloudflare Turnstile widget (required; the function refuses everything without it)
* `IP_SALT`: any random text, used to hash visitor IPs for rate limiting (optional)

## Admin access

1. **Authentication > Users > Add user**: create your admin login (tick *Auto Confirm User*).
2. Public sign-ups are switched **off** (Authentication > Sign In / Providers), so nobody else can create an account.
3. Allow that user to read the inbox (SQL editor):

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'YOUR-ADMIN-EMAIL'
on conflict do nothing;
```

## Moving to another Supabase project

Run `schema.sql`, deploy the function, set the secrets, create the admin user and run the insert above, then update `assets/js/config.js` and the `ALLOWED_ORIGINS` list in the function if the site address changes.
