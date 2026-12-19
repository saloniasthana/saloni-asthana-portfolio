import { useEffect, type ReactNode } from 'react';
import { Mail, ScrollText, Sparkles } from 'lucide-react';
import { placeById, profile } from '../data';
import {
  AboutSection,
  AchievementsSection,
  ContactSection,
  ExperienceSection,
  ProjectsSection,
  SkillsSection,
} from '../sections/Sections';
import { VariantContext } from '../sections/variant';
import { CrystalMark } from '../ui/icons';
import type { PlaceId } from '../types/content';

const ORDER: { id: string; place: PlaceId; el: ReactNode }[] = [
  { id: 'about', place: 'hall', el: <AboutSection /> },
  { id: 'experience', place: 'stairs', el: <ExperienceSection /> },
  { id: 'projects', place: 'archives', el: <ProjectsSection /> },
  { id: 'skills', place: 'crystals', el: <SkillsSection /> },
  { id: 'achievements', place: 'achievements', el: <AchievementsSection /> },
  { id: 'contact', place: 'owl', el: <ContactSection /> },
];

/**
 * The same content as the 3D world, as a fast, accessible ordinary page.
 * Also shown automatically when the browser can't render WebGL.
 */
export function PlainPage({ noWebGL }: { noWebGL: boolean }) {
  useEffect(() => {
    document.title = 'Saloni Asthana · Software Engineer';
    window.scrollTo(0, 0);
  }, []);

  const jump = (id: string) =>
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <VariantContext.Provider value="plain">
      <div className="min-h-full bg-night bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,#1d1a4a_0%,transparent_70%)]">
        <header className="mx-auto max-w-3xl px-5 pb-8 pt-10 sm:pt-16">
          {noWebGL && (
            <p className="mb-6 rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-parchment/85">
              Your browser can't display the 3D academy, so here is the plain version of my portfolio.
            </p>
          )}
          <div className="flex items-center gap-3">
            <CrystalMark size={40} />
            <p className="eyebrow">Portfolio · plain version</p>
          </div>
          <h1 className="mt-5 font-display text-4xl font-bold text-gold-light sm:text-5xl">{profile.name}</h1>
          <p className="mt-3 text-lg text-parchment/85">
            {profile.title}. {profile.tagline}
          </p>
          <p className="mt-1 text-sm text-parchment/55">{profile.location}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a className="btn btn-gold" href={profile.resume} download>
              <ScrollText size={16} aria-hidden="true" /> Résumé
            </a>
            <a className="btn" href={`mailto:${profile.email}`}>
              <Mail size={16} aria-hidden="true" /> {profile.email}
            </a>
            {!noWebGL && (
              <a className="btn" href="#/">
                <Sparkles size={16} aria-hidden="true" /> Enter the 3D academy
              </a>
            )}
          </div>
          <nav className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-gold/15 pt-5" aria-label="Sections">
            {ORDER.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => jump(s.id)}
                className="text-sm text-parchment/70 underline-offset-4 hover:text-gold-light hover:underline"
              >
                {placeById[s.place].section}
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-3xl space-y-16 px-5 pb-24">
          {ORDER.map((s) => (
            <section key={s.id} id={`section-${s.id}`} aria-labelledby={`h-${s.id}`} className="scroll-mt-6">
              <p className="eyebrow">{placeById[s.place].name}</p>
              <h2 id={`h-${s.id}`} className="mb-5 mt-1 font-display text-2xl font-semibold text-gold-light sm:text-3xl">
                {placeById[s.place].section}
              </h2>
              {s.el}
            </section>
          ))}
        </main>

        <footer className="border-t border-gold/10 py-8 text-center text-xs text-parchment/45">
          © {new Date().getFullYear()} {profile.name} · Built with React, Three.js and a little magic.
        </footer>
      </div>
    </VariantContext.Provider>
  );
}
