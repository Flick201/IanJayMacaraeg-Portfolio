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
