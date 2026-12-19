import { createContext, useContext } from 'react';
import { navigate } from '../store/useWorld';
import type { RefTarget } from '../data';

/** Sections render inside a 3D-world panel or on the plain page; links behave differently. */
export const VariantContext = createContext<'panel' | 'plain'>('panel');

export function useVariant() {
  return useContext(VariantContext);
}

/** Follow a cross-link (skill → project, etc.) in whichever mode we're in. */
export function useGoTo() {
  const variant = useVariant();
  return (ref: RefTarget) => {
    if (variant === 'plain') {
      document.getElementById(ref.item)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate(ref.place, ref.item);
    }
  };
}
