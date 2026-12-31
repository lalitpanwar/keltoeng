// Cloudflare Pages Function: POST /api/contact
// Receives the contact and careers forms, checks them for spam, validates them again on the
// server, and sends the email through Resend. Secrets live only here (Cloudflare environment).
//
// Environment variables (Cloudflare Pages -> Settings -> Environment variables):
//   RESEND_API_KEY    required  secret, resend.com -> API Keys
//   MAIL_FROM         required  sender on a domain verified in Resend, e.g. "Kelto Website <noreply@keltoengineering.com>"
//   MAIL_TO           required  inbox for messages, e.g. sales@keltoengineering.com (comma separated for several)
//   MAIL_TO_CAREERS   optional  separate inbox for career applications (defaults to MAIL_TO)
//   TURNSTILE_SECRET  strongly recommended  Cloudflare Turnstile secret key (bot check; needs PUBLIC_TURNSTILE_SITE_KEY at build)
//   RATE_LIMIT        recommended  KV namespace binding for per-visitor limits that hold across servers
//
// Spam defence, in order: same-site Origin only, honeypot + too-fast check, per-IP rate limit,
// full server validation, Turnstile bot check, content filter, duplicate filter.

interface KV { get(key: string): Promise<string | null>; put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void> }
interface Env {
  RESEND_API_KEY?: string; MAIL_FROM?: string; MAIL_TO?: string; MAIL_TO_CAREERS?: string;
  TURNSTILE_SECRET?: string; RATE_LIMIT?: KV;
}
interface Ctx { request: Request; env: Env }

type Kind = 'contact' | 'career';
type Payload = Record<string, unknown>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max + 1) : '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ');

// ---------------------------------------------------------------- validation
const DISPOSABLE = ['mailinator.com', 'guerrillamail.com', 'sharklasers.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'yopmail.com', 'trashmail.com', 'getnada.com', 'dispostable.com', 'throwawaymail.com', 'maildrop.cc', 'fakeinbox.com'];

function validate(kind: Kind, d: Payload) {
  const errors: Record<string, string> = {};
  const name = str(d.name, 80), email = str(d.email, 254).toLowerCase(), phone = str(d.phone, 25), company = str(d.company, 100);
  const message = str(d.message, 2000), link = str(d.link, 300), topic = str(d.topic, 80);

  if (name.length < 2 || name.length > 80 || !/^[\p{L}][\p{L}\p{M}'’.\- ]*$/u.test(name)) errors.name = 'Please enter a valid name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) errors.email = 'Please enter a valid email address.';
  else if (DISPOSABLE.includes(email.split('@')[1])) errors.email = 'Please use an email address you check regularly.';
  if (phone && (phone.length > 25 || !/^[2-9]\d{9}$/.test(phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')))) errors.phone = 'Please enter a 10-digit US phone number.';
  if (company.length > 100 || /https?:|www\./i.test(company)) errors.company = 'Please enter a valid company name.';
  if (message.length < 10 || message.length > 2000) errors.message = 'Message must be between 10 and 2000 characters.';
  else if (/<\/?[a-z][^>]*>/i.test(message)) errors.message = 'Please remove HTML or code from your message.';
  if (topic.length > 80) errors.topic = 'Invalid selection.';
  if (kind === 'career' || link) {
    let ok = false;
    try { const u = new URL(link); ok = (u.protocol === 'http:' || u.protocol === 'https:') && link.length <= 300; } catch { /* invalid */ }
    if (!ok) errors.link = 'Please enter a valid link.';
  }
  return { errors, clean: { name, email, phone, company, message, link, topic } };
}

// ---------------------------------------------------------------- spam content filter
const SPAM_WORDS = /\b(viagra|cialis|casino|porn|xxx|forex|crypto ?(airdrop|invest)|bitcoin (invest|doubl)|backlinks?|guest post|buy (followers|traffic)|rank (#?1|first) on google|loan approv|click here|telegram|whatsapp \+?\d|dating|escort|payday)\b/i;
function looksLikeSpam(message: string): boolean {
  const links = (message.match(/https?:\/\/|www\./gi) || []).length;
  if (links > 2) return true;
  if (SPAM_WORDS.test(message)) return true;
  if (/(.)\1{14,}/.test(message)) return true;                       // aaaaaaaaaaaaaaa
  const letters = message.replace(/[^\p{L}]/gu, '');
  if (letters.length > 25 && new Set(letters.toLowerCase()).size < 6) return true; // very low variety
  if (letters.length > 40 && letters === letters.toUpperCase()) return true;      // SHOUTING
  return false;
}

// Bots fill random strings: "wVXQUBmHYAGvRioaktQlB", gmail addresses like "l.utzt.ere.n.s3.9@gmail.com"
function looksLikeBot(c: ReturnType<typeof validate>['clean']): boolean {
  const caseFlips = (w: string) => (w.match(/[a-z][A-Z]/g) || []).length;
  for (const field of [c.name, c.company]) {
    for (const word of field.split(/\s+/)) {
      if (word.length >= 10 && caseFlips(word) >= 3) return true;           // random mixed case
      if (word.length >= 12 && !/[aeiouyAEIOUY]/.test(word)) return true;   // no vowels
    }
    if (/[bcdfghjklmnpqrstvwxz]{7,}/i.test(field)) return true;             // long consonant run
  }
  const local = c.email.split('@')[0];
  if ((local.match(/\./g) || []).length >= 4) return true;                  // dotted-gmail trick
  if (local.replace(/[^0-9]/g, '').length >= 8) return true;                // mostly digits
  return false;
}

// ---------------------------------------------------------------- rate limiting
// Uses the RATE_LIMIT KV namespace when bound (shared across all servers), otherwise a
// best-effort in-memory counter that only protects one server instance.
const memory = new Map<string, { n: number; exp: number }>();
async function hit(env: Env, key: string, ttl: number): Promise<number> {
  const now = Date.now();
  if (env.RATE_LIMIT) {
    const n = (parseInt((await env.RATE_LIMIT.get(key)) || '0', 10) || 0) + 1;
    await env.RATE_LIMIT.put(key, String(n), { expirationTtl: Math.max(60, ttl) });
    return n;
  }
  const cur = memory.get(key);
  const rec = cur && cur.exp > now ? cur : { n: 0, exp: now + ttl * 1000 };
  rec.n++; memory.set(key, rec);
  if (memory.size > 5000) for (const [k, v] of memory) if (v.exp < now) memory.delete(k);
  return rec.n;
}
async function sha(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function turnstileOk(secret: string, token: string, ip: string): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  const form = new FormData();
  form.append('secret', secret); form.append('response', token); if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const j = (await r.json()) as { success?: boolean };
    return j.success === true;
  } catch { return false; }
}

// ---------------------------------------------------------------- email
function buildEmail(kind: Kind, c: ReturnType<typeof validate>['clean'], page: string, ip: string) {
  const isCareer = kind === 'career';
  const rows = ([
    ['Name', c.name], ['Email', c.email], ['Phone', c.phone], ['Company', c.company],
    [isCareer ? 'Area of interest' : 'Service of interest', c.topic],
    [isCareer ? 'Resume / LinkedIn' : 'Link', c.link],
  ] as [string, string][]).filter(([, v]) => v);

  const subject = `${isCareer ? 'Career application' : 'Website inquiry'}: ${oneLine(c.name)}`;
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nMessage:\n${c.message}\n\nSent from: ${page}`;
  const html = `
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1b2430;max-width:640px">
  <h2 style="margin:0 0 16px;color:#062a5c">${isCareer ? 'New career application' : 'New website inquiry'}</h2>
  <table style="border-collapse:collapse;width:100%">
    ${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#5a6066;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0"><strong>${esc(v)}</strong></td></tr>`).join('')}
  </table>
  <p style="margin:20px 0 6px;color:#5a6066">Message</p>
  <div style="white-space:pre-wrap;border-left:3px solid #1f86cb;padding:4px 0 4px 14px">${esc(c.message)}</div>
  <p style="margin-top:24px;font-size:12px;color:#8a9097">Sent from ${esc(page)}${ip ? ` · IP ${esc(ip)}` : ''}</p>
</div>`;
  return { subject, text, html };
}

// ---------------------------------------------------------------- handler
export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  // 1. Only this site may post here (browsers always send Origin on a cross-site or fetch POST)
  const origin = request.headers.get('Origin');
  if (origin !== new URL(request.url).origin) return json({ ok: false, error: 'forbidden' }, 403);
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'bad_request' }, 400);

  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.MAIL_TO) {
    console.error('contact function: RESEND_API_KEY, MAIL_FROM and MAIL_TO must be set');
    return json({ ok: false, error: 'not_configured' }, 500);
  }

  let data: Payload;
  try {
    const raw = await request.text();
    if (raw.length > 20_000) return json({ ok: false, error: 'too_large' }, 413);
    data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('shape');
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  const kind: Kind = data.type === 'career' ? 'career' : 'contact';
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0].trim() || '';

  // 2. Honeypot filled, or submitted faster than a person can type: pretend success, send nothing
  const elapsed = typeof data.elapsed === 'number' ? data.elapsed : 0;
  if (data.botcheck || elapsed < 3000) return json({ ok: true });

  // 3. Rate limit per visitor: 5 requests / 15 min and 15 / day
  if (ip) {
    const [short, day] = await Promise.all([hit(env, `rl:15m:${ip}`, 900), hit(env, `rl:day:${ip}`, 86400)]);
    if (short > 5 || day > 15) return json({ ok: false, error: 'rate_limited' }, 429);
  }

  // 4. Full server-side validation
  const { errors, clean } = validate(kind, data);
  if (Object.keys(errors).length) return json({ ok: false, error: 'invalid', errors }, 400);

  // 5. Bot check (Cloudflare Turnstile). Required whenever TURNSTILE_SECRET is configured.
  if (env.TURNSTILE_SECRET) {
    if (!(await turnstileOk(env.TURNSTILE_SECRET, str(data.turnstile, 2048), ip))) return json({ ok: false, error: 'captcha_failed' }, 400);
  } else {
    console.warn('contact function: TURNSTILE_SECRET is not set, bot check is OFF');
  }

  // 6. Spam content, and the same message repeated: pretend success, send nothing
  if (looksLikeBot(clean) || looksLikeSpam(clean.message)) return json({ ok: true });
  const dupKey = `dup:${await sha(`${clean.email}|${clean.message}`)}`;
  if ((await hit(env, dupKey, 86400)) > 1) return json({ ok: true });
  // at most 3 real messages per email address per day
  if ((await hit(env, `rl:email:${await sha(clean.email)}`, 86400)) > 3) return json({ ok: false, error: 'rate_limited' }, 429);

  // 7. Send
  const page = (() => { try { return new URL(request.headers.get('Referer') || request.url).href.slice(0, 200); } catch { return request.url; } })();
  const mail = buildEmail(kind, clean, page, ip);
  const to = (kind === 'career' && env.MAIL_TO_CAREERS ? env.MAIL_TO_CAREERS : env.MAIL_TO).split(',').map((s) => s.trim()).filter(Boolean);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, reply_to: clean.email, subject: mail.subject, html: mail.html, text: mail.text }),
  }).catch((e) => { console.error('Resend request failed', e); return null; });

  if (!res || !res.ok) {
    console.error('Resend error', res ? res.status : 'network', res ? await res.text().catch(() => '') : '');
    return json({ ok: false, error: 'send_failed' }, 502);
  }
  return json({ ok: true });
};

// Anything other than POST
export const onRequest = async ({ request }: Ctx): Promise<Response> =>
  request.method === 'POST' ? json({ ok: false, error: 'unreachable' }, 500) : json({ ok: false, error: 'method_not_allowed' }, 405);
