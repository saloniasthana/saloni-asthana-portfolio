import { lazy, Suspense, useState, type ReactElement } from 'react';
import { Award, Check, ChevronRight, Copy, ExternalLink, Mail, Sparkles } from 'lucide-react';
import {
  achievements,
  disciplines,
  experience,
  profile,
  projects,
  resolveRef,
} from '../data';
import { navigate } from '../store/useWorld';
import { CrystalMark, Diamond, GitHubIcon } from '../ui/icons';
import { SocialLinks } from './SocialLinks';
import { InkText } from './InkText';
import { ArchDiagram } from './ArchDiagram';
import { SecretStudy } from './SecretStudy';
import { diagrams } from '../data/diagrams';
import { useGoTo, useVariant } from './variant';
import type { PlaceId } from '../types/content';

// the letter form (and its validation library) loads only when the contact section is shown
const OwlForm = lazy(() => import('./OwlForm').then((m) => ({ default: m.OwlForm })));

/* Shared content blocks: the same components fill the 3D panels and the plain page. */

function Bullets({ items, color }: { items: string[]; color?: string }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((b) => (
        <li key={b} className="flex gap-2.5 text-[0.9rem] leading-relaxed text-parchment/85">
          <span className="mt-[0.45rem] shrink-0">
            <Diamond color={color} size={7} />
          </span>
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Technologies">
      {items.map((t) => (
        <li key={t} className="chip">
          {t}
        </li>
      ))}
    </ul>
  );
}

/** The skills used in a project or role, each linking back to its crystal in the Crystal Chamber. */
function SkillLinks({ forId }: { forId: string }) {
  const goTo = useGoTo();
  const used = disciplines.flatMap((d) =>
    d.skills.filter((s) => s.usedIn?.includes(forId)).map((s) => ({ skill: s.name, d })),
  );
  if (!used.length) return null;
  return (
    <div className="mt-3">
      <p className="eyebrow">Crystals it drew on</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {used.map(({ skill, d }) => (
          <li key={skill}>
            <button
              type="button"
              className="chip transition-colors hover:text-white"
              style={{ borderColor: `${d.color}66`, background: `${d.color}14` }}
              onClick={() => goTo({ label: d.name, place: 'crystals', item: d.id })}
              title={`${d.name}: see it in the Crystal Chamber`}
            >
              <Diamond color={d.color} size={8} /> {skill}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function highlightClass(active: boolean) {
  return active
    ? 'border-gold-light/80 bg-gold/10 shadow-[0_0_30px_rgb(232_207_142/0.15)]'
    : 'border-white/10 bg-white/[0.03]';
}

/* ───────────────────────── About · The Great Hall ───────────────────────── */

export function AboutSection() {
  const variant = useVariant();
  return (
    <div className="space-y-5">
      <div className={`flex items-center gap-4 ${variant === 'plain' ? 'hidden' : ''}`}>
        <div className="grid size-16 shrink-0 place-items-center rounded-full border border-gold/50 bg-gradient-to-b from-[#1e2350] to-night shadow-[0_0_24px_rgb(91_184_255/0.25)]">
          <CrystalMark size={44} />
        </div>
        <div>
          <p className="font-display text-xl font-semibold text-parchment">{profile.name}</p>
          <p className="text-sm text-parchment/70">
            {profile.title} · {profile.location}
          </p>
        </div>
      </div>
      {variant === 'panel' ? (
        <div className="parchment">
          {profile.summary.map((p, i) => (
            <InkText key={p} text={p} delay={0.35 + i * 1.1} dropCap={i === 0} />
          ))}
        </div>
      ) : (
        profile.summary.map((p) => (
          <p key={p} className="text-[0.95rem] leading-relaxed text-parchment/85">
            {p}
          </p>
        ))
      )}
      <ul className="grid grid-cols-3 gap-2">
        {profile.facts.map((f) => (
          <li key={f.label} className="rounded-2xl border border-gold/20 bg-white/[0.03] p-3 text-center">
            <p className="font-display text-2xl font-semibold text-gold-light">{f.value}</p>
            <p className="mt-1 text-[0.7rem] leading-snug text-parchment/65">{f.label}</p>
          </li>
        ))}
      </ul>
      {variant === 'panel' && (
        <button type="button" className="btn btn-gold" onClick={() => navigate('stairs')}>
          Explore my journey <ChevronRight size={16} aria-hidden="true" />
        </button>
      )}
      <SocialLinks resume={variant === 'panel'} email={variant === 'panel'} />
    </div>
  );
}

/* ───────────────────────── Skills · The Crystal Chamber ───────────────────────── */

const LEVEL_LABEL = { daily: 'Daily', comfortable: 'Comfortable', learning: 'Learning' } as const;

export function SkillsSection({ item }: { item?: string | null }) {
  const goTo = useGoTo();
  const variant = useVariant();
  const [selected, setSelected] = useState<{ d: string; s: string } | null>(null);

  return (
    <div className="space-y-4">
      <p className="text-[0.9rem] leading-relaxed text-parchment/75">
        Five disciplines, each a crystal in the chamber. Pick a skill to see where I've used it.
        {variant === 'panel' && ' Touch a crystal to bring its discipline forward.'}
      </p>
      {disciplines.map((d) => {
        const sel = selected?.d === d.id ? d.skills.find((s) => s.name === selected.s) : undefined;
        const refs = (sel?.usedIn ?? []).map(resolveRef).filter((r) => r !== null);
        return (
          <section
            key={d.id}
            id={d.id}
            className="scroll-mt-4 rounded-2xl border p-4 transition-shadow duration-500"
            style={{
              borderColor: item === d.id ? d.color : `${d.color}45`,
              background: `linear-gradient(135deg, ${d.color}${item === d.id ? '30' : '17'}, transparent 65%)`,
              boxShadow: item === d.id ? `0 0 34px ${d.color}40` : undefined,
            }}
          >
            <div className="flex items-center gap-2">
              <Diamond color={d.color} size={11} />
              <h3 className="font-display text-base font-semibold text-parchment">{d.name}</h3>
            </div>
            <p className="mt-0.5 text-xs italic text-parchment/60">{d.motto}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {d.skills.map((s) => {
                const active = sel?.name === s.name;
                return (
                  <li key={s.name}>
                    <button
                      type="button"
                      className="chip transition-colors hover:text-white"
                      aria-pressed={active}
                      onClick={() => setSelected(active ? null : { d: d.id, s: s.name })}
                      style={
                        active
                          ? { borderColor: d.color, background: `${d.color}2e`, color: '#fff' }
                          : undefined
                      }
                    >
                      {s.name}
                    </button>
                  </li>
                );
              })}
            </ul>
            {sel && (sel.level || sel.note) && (
              <p className="mt-3 text-[0.82rem] text-parchment/80">
                {sel.level && <span className="chip mr-2 !py-0.5">{LEVEL_LABEL[sel.level]}</span>}
                {sel.note}
              </p>
            )}
            {sel && (
              <p className="mt-3 text-[0.82rem] text-parchment/80" aria-live="polite">
                <span className="text-parchment/55">{sel.name}: </span>
                {refs.length ? (
                  <>
                    used in{' '}
                    {refs.map((r, i) => (
                      <span key={r.item}>
                        {i > 0 && (i === refs.length - 1 ? ' and ' : ', ')}
                        <button
                          type="button"
                          onClick={() => goTo(r)}
                          className="font-medium text-gold-light underline decoration-gold/40 underline-offset-4 hover:decoration-gold-light"
                        >
                          {r.label}
                        </button>
                      </span>
                    ))}
                  </>
                ) : (
                  'practised through coursework, training and personal study.'
                )}
              </p>
            )}
          </section>
        );
      })}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <h3 className="font-display text-base font-semibold text-parchment">Foundations</h3>
        <p className="eyebrow mt-3">Languages</p>
        <Chips items={profile.languages} />
        <p className="eyebrow mt-4">Core computer science</p>
        <Chips items={profile.coreCS} />
      </section>
    </div>
  );
}

/* ───────────────────────── Experience · The Moving Staircase ───────────────────────── */

export function ExperienceSection({ item }: { item?: string | null }) {
  const variant = useVariant();
  const floors = [...experience].reverse(); // newest first
  return (
    <div className="space-y-4">
      <p className="text-[0.9rem] leading-relaxed text-parchment/75">
        Each landing of the staircase is a step in my journey, from the foundation to where I am now.
      </p>
      {variant === 'panel' && (
        <p className="rounded-xl border border-gold/25 bg-gold/5 px-3 py-2 text-xs text-parchment/80">
          Climb from the bottom: scroll up, or drag up on the staircase. Use ↑ ↓ on the keyboard.
        </p>
      )}
      <ol className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-gradient-to-b before:from-gold/60 before:to-gold/10">
        {floors.map((e) => (
          <li key={e.id} id={e.id} className="relative scroll-mt-4">
            <span className="absolute -left-6 top-5 grid size-[15px] place-items-center rounded-full border border-gold/70 bg-night">
              <span className="size-[5px] rounded-full bg-gold-light" />
            </span>
            <article className={`rounded-2xl border p-4 transition-colors ${highlightClass(item === e.id)}`}>
              <p className="eyebrow">
                {e.floor} · {e.hall}
              </p>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-parchment">{e.role}</h3>
              <p className="text-sm text-gold-light/90">{e.org}</p>
              <p className="mt-0.5 text-xs text-parchment/55">
                {e.period} · {e.location}
              </p>
              <Bullets items={e.bullets} />
              <Chips items={e.tech} />
              <SkillLinks forId={e.id} />
              {variant === 'panel' && item !== e.id && (
                <button type="button" className="btn mt-4 text-xs" onClick={() => navigate('stairs', e.id)}>
                  <ChevronRight size={14} aria-hidden="true" /> Climb to this landing
                </button>
              )}
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ───────────────────────── Projects · The Restricted Archives ───────────────────────── */

export function ProjectsSection({ item }: { item?: string | null }) {
  const variant = useVariant();
  if (variant === 'panel' && item === 'secret') return <SecretStudy />;
  return (
    <div className="space-y-4">
      <p className="text-[0.9rem] leading-relaxed text-parchment/75">
        Every book on these shelves is something I've built.
      </p>
      {projects.map((p) => (
        <article
          key={p.id}
          id={p.id}
          className={`scroll-mt-4 rounded-2xl border p-4 transition-colors ${highlightClass(item === p.id)}`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">{p.tome}</p>
            {p.kind === 'production' && (
              <span className="chip !border-emerald/40 !text-emerald">● In production</span>
            )}
          </div>
          <h3 className="mt-1.5 font-display text-lg font-semibold text-parchment">{p.name}</h3>
          <p className="text-sm text-gold-light/90">{p.tagline}</p>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-parchment/80">{p.summary}</p>
          <Bullets items={p.bullets} />
          <Chips items={p.tech} />
          <SkillLinks forId={p.id} />
          {diagrams[p.id] && <ArchDiagram diagram={diagrams[p.id]} id={`diagram-${p.id}`} />}
          {variant === 'panel' && item !== p.id && (
            <button type="button" className="btn mt-4 text-xs" onClick={() => navigate('archives', p.id)}>
              <ChevronRight size={14} aria-hidden="true" /> Open this book
            </button>
          )}
          {(p.links.github || p.links.demo) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {p.links.github && (
                <a className="btn text-xs" href={p.links.github} target="_blank" rel="noreferrer">
                  <GitHubIcon size={14} /> Source
                </a>
              )}
              {p.links.demo && (
                <a className="btn text-xs" href={p.links.demo} target="_blank" rel="noreferrer">
                  <ExternalLink size={14} aria-hidden="true" /> Visit
                </a>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

/* ───────────────────────── Achievements · The Hall of Achievements ───────────────────────── */

/** The certificate itself, when Saloni has added one: an image (loaded only when shown) or a PDF link. */
function Certificate({ src, title }: { src: string; title: string }) {
  if (src.toLowerCase().endsWith('.pdf')) {
    return (
      <a className="btn mt-3 text-xs" href={src} target="_blank" rel="noreferrer">
        <Award size={14} aria-hidden="true" /> View the certificate (PDF)
      </a>
    );
  }
  return (
    <a href={src} target="_blank" rel="noreferrer" className="mt-3 block overflow-hidden rounded-xl border border-gold/30">
      <img src={src} alt={`Certificate: ${title}`} loading="lazy" decoding="async" className="w-full" />
    </a>
  );
}

export function AchievementsSection({ item }: { item?: string | null }) {
  const variant = useVariant();
  return (
    <div className="space-y-4">
      <p className="text-[0.9rem] leading-relaxed text-parchment/75">
        Artefacts gathered along the way: milestones I'm proud of and the training behind them.
        {variant === 'panel' && ' Touch a case to lift its lid.'}
      </p>
      <ul className="space-y-3">
        {achievements.map((a) => {
          const Icon = a.kind === 'milestone' ? Sparkles : Award;
          const open = item === a.id;
          return (
            <li key={a.id} id={a.id} className={`scroll-mt-4 flex gap-3.5 rounded-2xl border p-4 transition-colors ${open ? highlightClass(true) : 'border-gold/20 bg-gradient-to-br from-gold/[0.08] to-transparent'}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold/50 bg-night text-gold-light shadow-[0_0_18px_rgb(232_207_142/0.25)]">
                <Icon size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="eyebrow">{a.artefact}</p>
                <h3 className="mt-1 font-display text-base font-semibold text-parchment">{a.title}</h3>
                {(a.issuer || a.date) && (
                  <p className="mt-0.5 text-xs text-gold-light/85">{[a.issuer, a.date].filter(Boolean).join(' · ')}</p>
                )}
                <p className="mt-1 text-[0.88rem] leading-relaxed text-parchment/75">{a.description}</p>
                {a.certificate && (open || variant === 'plain') && <Certificate src={a.certificate} title={a.title} />}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {a.link && (
                    <a className="inline-flex min-h-6 items-center gap-1 py-1 text-xs text-gold-light underline underline-offset-4" href={a.link} target="_blank" rel="noreferrer">
                      {a.kind === 'certification' ? 'Verify' : 'See it'} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                  {variant === 'panel' && !open && (
                    <button type="button" className="inline-flex items-center gap-1 text-xs text-parchment/70 hover:text-gold-light" onClick={() => navigate('achievements', a.id)}>
                      <ChevronRight size={12} aria-hidden="true" /> Open its case
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ───────────────────────── Contact · The Owl Tower ───────────────────────── */

export function ContactSection() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  return (
    <div className="space-y-5">
      <p className="font-display text-xl italic leading-snug text-gold-light">
        “Every great collaboration begins with a message.”
      </p>
      <p className="text-[0.95rem] leading-relaxed text-parchment/80">
        Whether it's a role, a project or a question about something I've built, I'd love to hear
        from you.
      </p>
      <Suspense fallback={<div className="letter min-h-[22rem] animate-pulse" aria-hidden="true" />}>
        <OwlForm />
      </Suspense>
      <div className="rounded-2xl border border-gold/30 bg-white/[0.04] p-4">
        <p className="eyebrow">Or write to me directly</p>
        <p className="mt-2 break-all font-mono text-sm text-parchment">{profile.email}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="btn btn-gold" href={`mailto:${profile.email}`}>
            <Mail size={16} aria-hidden="true" /> Write to me
          </a>
          <button type="button" className="btn" onClick={copy}>
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy address'}
          </button>
        </div>
      </div>
      <SocialLinks email={false} />
      <p className="text-xs text-parchment/50">Based in {profile.location} · IST (UTC+5:30)</p>
    </div>
  );
}

export const SECTION_BY_PLACE: Record<PlaceId, (props: { item?: string | null }) => ReactElement> = {
  hall: AboutSection,
  crystals: SkillsSection,
  stairs: ExperienceSection,
  archives: ProjectsSection,
  achievements: AchievementsSection,
  owl: ContactSection,
};
