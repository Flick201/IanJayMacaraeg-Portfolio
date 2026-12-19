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

## Gallery, testimonials and visitor statistics

`extras.sql` (run once in the SQL editor, after `content.sql`) adds three tables, and `seed-gallery.sql` (run after it) loads the 33 pictures the site shipped with (only while the table is empty).

- **Gallery** (`gallery_items`): the 2D art, photography, graphics, logos and certificates. Add many pictures at once in the admin **Gallery** tab; each is stored in three sizes.
- **Testimonials** (`testimonials`): visitors choose *Leave a testimonial* on the contact form. It arrives in the Inbox like any message (subject `Testimonial | role`), tagged. Nothing is public until you press **Add to testimonials** and save it as visible. The home page section stays hidden while there are none.
- **Statistics** (`stats`, `public.track()`): anonymous daily counters for page views, video plays and project previews. No cookies, no personal data; visitors with Do Not Track and the admin's own browser are skipped. Read them in the admin **Insights** tab; only admins can read the table.
- The site works even if these tables do not exist yet. The admin shows a "setup needed" card until `extras.sql` has been run.
- Admin shortcuts: `Ctrl+K` search and commands, `?` list of shortcuts, `g` then `d i v p l t s` to jump between tabs, `n` new item, `/` search.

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

## Credentials

Run `credentials.sql` after the base `schema.sql` in the same Supabase project. This creates a private `portfolio-credentials` bucket and a `credentials` table, but uploads nothing and publishes no entries. Do not use the existing public images bucket for certificates.

In Admin → Credentials, enter a title and issuer, plus a PDF/JPG/PNG file (up to 5 MB) and/or an HTTPS issuer verification link. An issue date is optional. Save private draft, review the file for private information, then use Publish. About shows the section only when at least one published entry has a usable download or issuer link. Unpublish blocks new downloads but cannot retrieve copies visitors already saved.

Release QA: separately verify that a logged-out visitor sees no section when empty, cannot fetch a draft file, can download a deliberately published test file, and cannot start a fresh download after unpublishing. Use a disposable fixture, not personal records. A verification link opens the issuer page; the portfolio does not attest to authenticity.
