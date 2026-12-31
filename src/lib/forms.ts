// Shared form logic: field validation, spam protection and email sending.
//
// Forms POST to /api/contact (functions/api/contact.ts, a Cloudflare Pages Function) which
// validates again and sends the email through Resend. If that endpoint does not exist
// (local `astro dev` / preview, or not deployed yet) the form falls back to the visitor's
// email app (mailto) so a message can still be sent.

const ENDPOINT = '/api/contact';
// Cloudflare Turnstile (bot check). Set PUBLIC_TURNSTILE_SITE_KEY at build time to enable.
const SITE_KEY = (import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined) || '';
const COOLDOWN_MS = 60_000; // one send per minute per browser

declare global { interface Window { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void } } }
let tsLoad: Promise<void> | null = null;
function loadTurnstile() {
  tsLoad ??= new Promise<void>((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.onload = () => res(); s.onerror = () => rej();
    document.head.appendChild(s);
  });
  return tsLoad;
}

type Check = (value: string) => string; // returns an error message, or '' when valid

const checks: Record<string, { label: string; max: number; test?: Check }> = {
  name: {
    label: 'Full name', max: 80,
    test: (v) => (v.length < 2 ? 'Please enter your full name.' : /^[\p{L}][\p{L}\p{M}'’.\- ]*$/u.test(v) ? '' : 'Name can only contain letters, spaces, apostrophes, dots and hyphens.'),
  },
  company: { label: 'Company', max: 100 },
  email: {
    label: 'Email', max: 254,
    test: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Please enter a valid email address, like name@company.com.'),
  },
  phone: {
    label: 'Phone', max: 25,
    test: (v) => (/^[2-9]\d{9}$/.test(v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')) ? '' : 'Please enter a 10-digit US phone number, like (307) 555-0123.'),
  },
  link: {
    label: 'Resume or LinkedIn link', max: 300,
    test: (v) => {
      try { const u = new URL(v); return u.protocol === 'http:' || u.protocol === 'https:' ? '' : 'Link must start with http:// or https://'; }
      catch { return 'Please enter a full link, like https://linkedin.com/in/your-name'; }
    },
  },
  message: {
    label: 'Message', max: 2000,
    test: (v) => (v.length < 10 ? 'Please write at least 10 characters so we can help properly.'
      : /<\/?[a-z][^>]*>/i.test(v) ? 'Please remove HTML or code from your message.'
      : (v.match(/https?:\/\/|www\./gi) || []).length > 2 ? 'Please include at most two links.' : ''),
  },
};

// US phone mask: types as (307) 555-0123. A leading +1 or 1 is dropped.
function formatUsPhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('1')) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length < 4) return d.length ? `(${d}` : '';
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function validateField(f: Field): string {
  const value = f.value.trim();
  const rule = checks[f.name];
  if (!value) return f.required ? `${rule?.label ?? 'This field'} is required.` : '';
  if (rule) {
    if (value.length > rule.max) return `${rule.label} must be ${rule.max} characters or fewer.`;
    if (rule.test) return rule.test(value);
  }
  return '';
}

function setError(f: Field, msg: string) {
  const id = `${f.form!.id}-${f.name}-error`;
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('p');
    el.id = id;
    el.className = 'field-error';
    f.closest('label')!.appendChild(el);
  }
  el.textContent = msg;
  el.hidden = !msg;
  if (msg) { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', id); }
  else { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); }
}

export function initForm(form: HTMLFormElement) {
  const fields = [...form.querySelectorAll<Field>('input[name], select[name], textarea[name]')].filter((f) => f.name !== 'botcheck');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const buttonHtml = button.innerHTML;
  const opened = Date.now();

  const status = document.createElement('p');
  status.className = 'mt-4 text-sm font-medium';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.hidden = true;
  button.before(status);
  const say = (msg: string, ok = false) => {
    status.hidden = !msg;
    status.textContent = msg;
    status.className = `mt-4 text-sm font-medium ${ok ? 'text-green-700' : 'text-red-700'}`;
  };

  // Turnstile widget (renders only when a site key is configured; Cloudflare shows it only if it needs to)
  let tsToken = '', tsId = '';
  if (SITE_KEY) {
    const box = document.createElement('div');
    box.className = 'mt-4';
    button.before(box);
    const mount = () => loadTurnstile().then(() => {
      if (tsId || !window.turnstile) return;
      tsId = window.turnstile.render(box, {
        sitekey: SITE_KEY, theme: 'light', appearance: 'interaction-only',
        callback: (t: string) => { tsToken = t; }, 'expired-callback': () => { tsToken = ''; }, 'error-callback': () => { tsToken = ''; },
      });
    }).catch(() => {});
    form.addEventListener('focusin', mount, { once: true });
  }

  const phone = form.querySelector<HTMLInputElement>('[name="phone"]');
  phone?.addEventListener('input', () => { phone.value = formatUsPhone(phone.value); });

  // Validate when leaving a field, re-validate while typing once an error is showing
  fields.forEach((f) => {
    f.addEventListener('blur', () => setError(f, validateField(f)));
    f.addEventListener('input', () => { if (f.getAttribute('aria-invalid')) setError(f, validateField(f)); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    say('');
    let firstBad: Field | null = null;
    fields.forEach((f) => { const m = validateField(f); setError(f, m); if (m && !firstBad) firstBad = f; });
    if (firstBad) { (firstBad as Field).focus(); say('Please fix the highlighted fields and try again.'); return; }

    const data: Record<string, string> = {};
    fields.forEach((f) => { if (f.value.trim()) data[checks[f.name]?.label ?? f.name] = f.value.trim(); });
    const fromName = form.querySelector<Field>('[name="name"]')!.value.trim();
    const fromEmail = form.querySelector<Field>('[name="email"]')!.value.trim();
    const subject = `${form.dataset.subject ?? 'Website message'}: ${fromName}`;

    // Spam check: hidden honeypot field filled in. Pretend success so bots learn nothing.
    const honeypot = form.querySelector<HTMLInputElement>('[name="botcheck"]');
    if (honeypot && honeypot.checked) { done(fromName); return; }

    const wait = COOLDOWN_MS - (Date.now() - Number(localStorage.getItem('kelto-sent') || 0));
    if (wait > 0) { say(`Please wait ${Math.ceil(wait / 1000)} seconds before sending another message.`); return; }
    if (SITE_KEY && !tsToken) { say('Please wait a moment while we verify you are human, then press send again.'); void loadTurnstile(); return; }

    const mailto = () => {
      const body = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join('\n');
      location.href = `mailto:${form.dataset.fallback}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say('Opening your email app. Please press send there to finish.', true);
    };

    const val = (n: string) => form.querySelector<Field>(`[name="${n}"]`)?.value.trim() ?? '';
    const payload = {
      type: form.dataset.type === 'career' ? 'career' : 'contact',
      name: val('name'), email: val('email'), phone: val('phone'), company: val('company'),
      topic: val('service') || val('area'), link: val('link'), message: val('message'),
      botcheck: honeypot?.checked ?? false, turnstile: tsToken, elapsed: Date.now() - opened,
    };

    button.disabled = true;
    button.textContent = 'Sending…';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      if (res.status === 404 || res.status === 405) { // mail function not available here
        button.disabled = false; button.innerHTML = buttonHtml; mailto(); return;
      }
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) { localStorage.setItem('kelto-sent', String(Date.now())); done(fromName); return; }
      if (res.status === 429) { say('Too many messages from your connection. Please try again later, or email us directly at ' + form.dataset.fallback + '.'); button.disabled = false; button.innerHTML = buttonHtml; return; }
      if (json.error === 'captcha_failed') { tsToken = ''; window.turnstile?.reset(tsId); say('Verification failed. Please try again.'); button.disabled = false; button.innerHTML = buttonHtml; return; }
      if (res.status === 400 && json.errors) {
        Object.entries(json.errors as Record<string, string>).forEach(([n, m]) => { const f = form.querySelector<Field>(`[name="${n === 'topic' ? 'service' : n}"]`) ?? form.querySelector<Field>('[name="area"]'); if (f) setError(f, m); });
        throw new Error('invalid');
      }
      throw new Error(json.error || `Request failed (${res.status})`);
    } catch {
      say(`We could not send your message. Please try again, or email us directly at ${form.dataset.fallback}.`);
      button.disabled = false;
      button.innerHTML = buttonHtml;
    } finally {
      clearTimeout(timer);
    }
  });

  function done(name: string) {
    const first = name.split(' ')[0];
    form.innerHTML = `
      <div class="py-6 text-center" tabindex="-1" id="${form.id}-done">
        <span class="mx-auto grid size-14 place-items-center rounded-full bg-mist text-blue-500">
          <svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        </span>
        <h2 class="mt-5 text-2xl md:text-3xl"></h2>
        <p class="mx-auto mt-3 max-w-md text-[16px] text-ink-500">${form.dataset.success ?? 'Your message has been sent. We will reply within one business day.'}</p>
      </div>`;
    form.querySelector('h2')!.textContent = `Thank you, ${first}`;
    (document.getElementById(`${form.id}-done`) as HTMLElement).focus();
  }
}
