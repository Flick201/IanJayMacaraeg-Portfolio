// Edge Function: submit-message
// Public endpoint for the portfolio contact form. It
//   1. answers CORS only for the portfolio's own origins,
//   2. silently drops honeypot hits,
//   3. validates the fields,
//   4. verifies the Cloudflare Turnstile token on the server,
//   5. rate-limits per visitor (3 messages / 10 minutes, by hashed IP),
//   6. inserts the message with the service role (the table is closed to everyone else).
//
// Secrets (Edge Functions > Secrets):  TURNSTILE_SECRET   (required)
//                                      IP_SALT            (optional, any random text)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
// Deploy with "Verify JWT" switched OFF: visitors are anonymous, Turnstile is the gate.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const TURNSTILE_SECRET = Deno.env.get('TURNSTILE_SECRET') ?? '';
const IP_SALT = Deno.env.get('IP_SALT') ?? 'portfolio-inbox';

const ALLOWED_ORIGINS = [
  'https://macaraegianjay.dpdns.org',
  'https://www.macaraegianjay.dpdns.org',
  'https://flick201.github.io',
];
const MAX_PER_WINDOW = 3;
const WINDOW_MINUTES = 10;

function corsHeaders(origin: string | null): Record<string, string> {
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
  });
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// service-role headers (works with both the legacy JWT key and the newer sb_secret_ keys)
function dbHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { apikey: SERVICE_KEY, 'Content-Type': 'application/json', ...extra };
  if (SERVICE_KEY.startsWith('eyJ')) h['Authorization'] = 'Bearer ' + SERVICE_KEY;
  return h;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

Deno.serve(async (req: Request): Promise<Response> => {
  const origin = req.headers.get('origin');

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, origin);
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return json({ ok: false, error: 'origin_not_allowed' }, 403, origin);
  if (!SUPABASE_URL || !SERVICE_KEY || !TURNSTILE_SECRET) return json({ ok: false, error: 'not_configured' }, 500, origin);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400, origin);
  }

  // 1. honeypot: pretend it worked, store nothing
  if (typeof body.website === 'string' && body.website.trim() !== '') return json({ ok: true }, 200, origin);

  // 2. validate
  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim();
  const subject = String(body.subject ?? '').trim();
  const message = String(body.message ?? '').trim();
  const token = String(body.turnstileToken ?? '');
  if (name.length < 1 || name.length > 100) return json({ ok: false, error: 'invalid_name' }, 400, origin);
  if (email.length < 3 || email.length > 150 || !EMAIL_RE.test(email)) return json({ ok: false, error: 'invalid_email' }, 400, origin);
  if (subject.length > 150) return json({ ok: false, error: 'invalid_subject' }, 400, origin);
  if (message.length < 1 || message.length > 3000) return json({ ok: false, error: 'invalid_message' }, 400, origin);
  if (!token) return json({ ok: false, error: 'verification_required' }, 400, origin);

  const ip = (req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();

  // 3. Turnstile (server-side)
  try {
    const form = new URLSearchParams({ secret: TURNSTILE_SECRET, response: token });
    if (ip) form.set('remoteip', ip);
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const result = await v.json();
    if (!result.success) return json({ ok: false, error: 'verification_failed' }, 403, origin);
  } catch {
    return json({ ok: false, error: 'verification_unavailable' }, 502, origin);
  }

  // 4. rate limit by hashed IP
  const ipHash = ip ? await sha256(IP_SALT + ':' + ip) : null;
  if (ipHash) {
    const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
    const r = await fetch(
      SUPABASE_URL + '/rest/v1/messages?select=id&ip_hash=eq.' + ipHash + '&created_at=gte.' + encodeURIComponent(since) + '&limit=' + MAX_PER_WINDOW,
      { headers: dbHeaders() },
    );
    if (r.ok) {
      const rows = await r.json();
      if (Array.isArray(rows) && rows.length >= MAX_PER_WINDOW) return json({ ok: false, error: 'rate_limited' }, 429, origin);
    }
  }

  // 5. store
  const ins = await fetch(SUPABASE_URL + '/rest/v1/messages', {
    method: 'POST',
    headers: dbHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({ name, email, subject: subject || null, message, ip_hash: ipHash }),
  });
  if (!ins.ok) return json({ ok: false, error: 'storage_failed' }, 500, origin);

  return json({ ok: true }, 200, origin);
});
