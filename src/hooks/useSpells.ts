import { useEffect } from 'react';
import { useWorld } from '../store/useWorld';
import { sfx } from '../audio/sound';

/*
 * Typed spells: type a word anywhere (outside a text box) to cast it.
 *   lumos         lights every room more brightly
 *   nox           puts the light out again
 *   revelio       shows everything you can click, for a few seconds
 *   accio resume  summons the résumé scroll
 */
const SPELLS: Record<string, () => string> = {
  lumos: () => {
    useWorld.getState().setLumos(true);
    return '✦ Lumos! The academy brightens.';
  },
  nox: () => {
    useWorld.getState().setLumos(false);
    return '✦ Nox. The lights dim again.';
  },
  revelio: () => {
    useWorld.getState().revelio();
    return '✦ Revelio! Everything you can touch, revealed.';
  },
  'accio resume': () => {
    useWorld.getState().setScrollOpen(true);
    return '✦ Accio résumé!';
  },
};
const WORDS = Object.keys(SPELLS);

export function useSpells() {
  useEffect(() => {
    let typed = '';
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-16);
      // keep only the longest tail that could still become a spell
      let tail = '';
      for (let i = 0; i < typed.length; i++) {
        const t = typed.slice(i);
        if (WORDS.some((w) => w.startsWith(t))) {
          tail = t;
          break;
        }
      }
      typed = tail;
      if (!typed) return;
      // a spell in progress: its letters (like the "m" in lumos) don't trigger other shortcuts
      if (typed.length >= 2) e.stopImmediatePropagation();
      if (e.key === ' ') e.preventDefault();
      const word = WORDS.find((w) => w === typed);
      if (!word) return;
      typed = '';
      sfx('spell');
      useWorld.getState().showToast(SPELLS[word]());
    };
    // capture, so a spell's letters are seen before the keyboard shortcuts
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
}
