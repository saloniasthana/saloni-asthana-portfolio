import { useId, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Feather, Mail, RotateCcw } from 'lucide-react';
import { profile } from '../data';
import { letterSchema, type Letter, type OwlResponse } from '../lib/schema';
import { useWorld } from '../store/useWorld';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { sfx } from '../audio/sound';

type Field = keyof Letter;
type Errors = Partial<Record<Field, string>>;
type Status =
  | { kind: 'writing' }
  | { kind: 'sealing' }
  | { kind: 'sent' }
  | { kind: 'failed'; reason: Exclude<OwlResponse, { ok: true }>['reason']; message?: string };

const EMPTY: Letter = { name: '', email: '', message: '' };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function fieldErrors(letter: Letter): Errors {
  const res = letterSchema.safeParse(letter);
  if (res.success) return {};
  const out: Errors = {};
  for (const issue of res.error.issues) {
    const f = issue.path[0] as Field;
    out[f] ??= issue.message;
  }
  return out;
}

/** The red wax seal pressed onto the letter, with Saloni's initials. */
function WaxSeal({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="wax" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#d2473f" />
          <stop offset="0.6" stopColor="#9c1f22" />
          <stop offset="1" stopColor="#5e0e12" />
        </radialGradient>
      </defs>
      <path
        d="M50 4c7 0 9 5 15 6s11-2 15 3 0 10 3 15 8 7 8 14-6 9-6 15 4 11-1 15-10 1-15 4-7 9-14 10-10-4-16-5-11 3-15-2 0-10-4-15-9-7-9-14 6-9 6-15-4-11 1-15 10-1 15-4 7-9 14-10z"
        fill="url(#wax)"
      />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#f0a49a" strokeOpacity="0.45" strokeWidth="2" />
      <text x="50" y="59" textAnchor="middle" fontSize="26" fontFamily="'Cinzel Variable', Georgia, serif" fontWeight="700" fill="#f6b8ae" fillOpacity="0.85">
        SA
      </text>
    </svg>
  );
}

/**
 * Owl post: a letter form on parchment. On send it is sealed with wax and, once
 * the server confirms, the tower's owl carries it off. If the owlery cannot
 * take it, the visitor gets the address and a copy of their letter instead.
 */
export function OwlForm() {
  const ids = useId();
  const reduced = useReducedMotion();
  const sendOwl = useWorld((s) => s.sendOwl);
  const [letter, setLetter] = useState<Letter>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<Status>({ kind: 'writing' });
  const [copied, setCopied] = useState<'address' | 'letter' | null>(null);
  const shownAt = useRef(Date.now());
  const honey = useRef<HTMLInputElement>(null);

  const errors = fieldErrors(letter);
  const show = (f: Field) => (touched[f] ? errors[f] : undefined);
  const set = (f: Field) => (e: { target: { value: string } }) => setLetter((l) => ({ ...l, [f]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    if (Object.keys(errors).length) {
      document.getElementById(`${ids}-${Object.keys(errors)[0]}`)?.focus();
      return;
    }
    setStatus({ kind: 'sealing' });
    // the thunk lands as the seal presses into the wax
    window.setTimeout(() => sfx('seal'), reduced ? 0 : 420);
    const request = fetch('/api/owl', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...letter, website: honey.current?.value ?? '', elapsed: Date.now() - shownAt.current }),
    })
      .then(async (r) => ((await r.json().catch(() => null)) as OwlResponse | null) ?? { ok: false as const, reason: 'error' as const })
      .catch((): OwlResponse => ({ ok: false, reason: 'error' }));
    // let the seal land before the letter goes, however fast the server is
    const [res] = await Promise.all([request, wait(reduced ? 0 : 1300)]);
    if (res.ok) {
      setStatus({ kind: 'sent' });
      sendOwl();
    } else {
      setStatus({ kind: 'failed', reason: res.reason, message: res.message });
    }
  };

  const copy = async (what: 'address' | 'letter') => {
    const text = what === 'address' ? profile.email : `${letter.message}\n\n— ${letter.name} <${letter.email}>`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard blocked: the mail link below still works */
    }
  };

  if (status.kind === 'sent') {
    return (
      <div className="letter text-center" role="status">
        <WaxSeal className="mx-auto size-16" />
        <p className="mt-3 font-display text-xl text-[#3b2412]">Your owl is on its way.</p>
        <p className="mt-1 text-sm text-[#5a3d22]">
          Thank you, {letter.name.split(' ')[0]}. I read every letter and will write back to {letter.email}.
        </p>
        <button
          type="button"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-[#7a4b1e] underline-offset-4 hover:underline"
          onClick={() => {
            setLetter(EMPTY);
            setTouched({});
            shownAt.current = Date.now();
            setStatus({ kind: 'writing' });
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Write another letter
        </button>
      </div>
    );
  }

  if (status.kind === 'failed' && status.reason !== 'invalid') {
    const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(`Hello from ${letter.name}`)}&body=${encodeURIComponent(letter.message)}`;
    return (
      <div className="letter" role="alert">
        <p className="font-display text-lg text-[#3b2412]">
          {status.reason === 'rate-limited' ? 'The owls need a rest.' : 'The owl couldn’t take off just now.'}
        </p>
        <p className="mt-1 text-sm text-[#5a3d22]">
          {status.reason === 'rate-limited'
            ? 'You’ve sent several letters this hour. Please write to me directly instead:'
            : 'Your letter is safe. Please send it straight to my inbox instead:'}
        </p>
        <p className="mt-3 break-all font-mono text-sm text-[#3b2412]">{profile.email}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="letter-btn letter-btn--ink" href={mailto}>
            <Mail size={15} aria-hidden="true" /> Open in my email app
          </a>
          <button type="button" className="letter-btn" onClick={() => copy('address')}>
            {copied === 'address' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied === 'address' ? 'Copied' : 'Copy address'}
          </button>
          <button type="button" className="letter-btn" onClick={() => copy('letter')}>
            {copied === 'letter' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied === 'letter' ? 'Copied' : 'Copy my letter'}
          </button>
        </div>
        <button type="button" className="mt-3 text-sm text-[#7a4b1e] underline-offset-4 hover:underline" onClick={() => setStatus({ kind: 'writing' })}>
          Back to the letter
        </button>
      </div>
    );
  }

  const sealing = status.kind === 'sealing';
  const input = (f: Field) => ({
    id: `${ids}-${f}`,
    name: f,
    value: letter[f],
    onChange: set(f),
    onBlur: () => setTouched((t) => ({ ...t, [f]: true })),
    'aria-invalid': show(f) ? true : undefined,
    'aria-describedby': show(f) ? `${ids}-${f}-err` : undefined,
    disabled: sealing,
    className: 'letter-input',
  });
  const error = (f: Field) =>
    show(f) ? (
      <p id={`${ids}-${f}-err`} className="mt-1 text-[0.8rem] text-[#9c1f22]">
        {show(f)}
      </p>
    ) : null;

  return (
    <form className={`letter ${sealing ? 'letter--sealing' : ''}`} onSubmit={submit} noValidate aria-busy={sealing}>
      <p className="font-display text-lg text-[#3b2412]">Owl post</p>
      <p className="text-[0.85rem] text-[#5a3d22]">Write your letter, seal it, and an owl will carry it to me.</p>
      {status.kind === 'failed' && status.reason === 'invalid' && (
        <p className="mt-2 text-[0.85rem] text-[#9c1f22]" role="alert">
          {status.message ?? 'Something in the letter needs another look.'}
        </p>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${ids}-name`} className="letter-label">
            Your name
          </label>
          <input {...input('name')} autoComplete="name" maxLength={80} />
          {error('name')}
        </div>
        <div>
          <label htmlFor={`${ids}-email`} className="letter-label">
            Your email
          </label>
          <input {...input('email')} type="email" autoComplete="email" inputMode="email" maxLength={200} />
          {error('email')}
        </div>
      </div>
      <div className="mt-3">
        <label htmlFor={`${ids}-message`} className="letter-label">
          Your message
        </label>
        <textarea {...input('message')} rows={5} maxLength={2000} />
        <div className="flex justify-between gap-3">
          {error('message') ?? <span />}
          <span className="mt-1 shrink-0 font-mono text-[0.7rem] text-[#7a5a3a]">{letter.message.trim().length}/2000</span>
        </div>
      </div>
      {/* a field only bots see and fill in */}
      <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
        <label htmlFor={`${ids}-website`}>Website</label>
        <input ref={honey} id={`${ids}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="submit" className="letter-btn letter-btn--ink" disabled={sealing}>
          <Feather size={15} aria-hidden="true" /> {sealing ? 'Sealing…' : 'Seal & send'}
        </button>
        <WaxSeal className={`letter-seal size-14 ${sealing ? 'letter-seal--down' : ''}`} />
      </div>
    </form>
  );
}
