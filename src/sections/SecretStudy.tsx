import { navigate, useWorld } from '../store/useWorld';
import { secretFavourites } from '../data/secret';

const SPELLS: [string, string][] = [
  ['lumos', 'lights every room more brightly'],
  ['nox', 'dims it again'],
  ['revelio', 'shows everything you can click'],
  ['accio resume', 'summons my résumé'],
];

/** The secret study's panel: how the academy was made, the spells, and a hint about the moth. */
export function SecretStudy() {
  const mothFound = useWorld((s) => s.mothFound);
  return (
    <div id="secret" className="space-y-4">
      <div className="parchment">
        <p className="eyebrow !text-[#7a5a3a]">You found the hidden study</p>
        <h3 className="mt-1 font-display text-lg font-semibold text-[#3b2412]">How this academy was made</h3>
        <ul className="mt-3 space-y-2 text-[0.9rem] leading-relaxed text-[#4a3220]">
          <li>
            Built with React 19, TypeScript and Vite. The 3D world runs on three.js through React Three Fiber, with
            GSAP and Motion for the animation.
          </li>
          <li>
            Every tower, book, crystal and owl is made in code: there isn’t a single downloaded 3D model. The stone,
            banners and book covers are painted on a canvas the first time a room opens.
          </li>
          <li>The music and sound effects are synthesised live in your browser with the Web Audio API.</li>
          <li>
            Every place is a plain link (try copying the address bar), and the contact form is a serverless function
            backed by MongoDB.
          </li>
        </ul>
      </div>
      <div className="rounded-2xl border border-gold/25 bg-white/[0.03] p-4">
        <p className="eyebrow">Spells that work here</p>
        <p className="mt-1 text-[0.85rem] text-parchment/70">Type one anywhere outside a text box.</p>
        <ul className="mt-3 space-y-1.5">
          {SPELLS.map(([word, what]) => (
            <li key={word} className="flex flex-wrap items-baseline gap-x-2 text-[0.9rem] text-parchment/85">
              <code className="rounded bg-gold/10 px-1.5 py-0.5 font-mono text-gold-light">{word}</code>
              <span>{what}</span>
            </li>
          ))}
        </ul>
      </div>
      {secretFavourites.length > 0 && (
        <div className="rounded-2xl border border-gold/25 bg-white/[0.03] p-4">
          <p className="eyebrow">A few favourite things</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {secretFavourites.map((f) => (
              <li key={f} className="chip">
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-[0.88rem] italic text-parchment/70">
        {mothFound
          ? '✓ You’ve already caught the golden clockwork moth. A true explorer.'
          : 'One more secret: a golden clockwork moth hides somewhere in the academy, in a different place each visit.'}
      </p>
      <button type="button" className="btn text-xs" onClick={() => navigate('archives')}>
        Close the bookcase
      </button>
    </div>
  );
}
