import { motion } from 'motion/react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useVariant } from './variant';

interface Props {
  text: string;
  delay?: number;
  /** start with a large illuminated capital */
  dropCap?: boolean;
}

/**
 * Text that writes itself in ink: each word bleeds in from a soft blot, one after
 * another. Screen readers get the whole sentence at once; reduced motion and the plain
 * page (built to be light and fast) show it plainly.
 */
export function InkText({ text, delay = 0, dropCap = false }: Props) {
  const prefersStill = useReducedMotion();
  const variant = useVariant();
  const reduced = prefersStill || variant === 'plain';
  const cap = dropCap ? text[0] : '';
  const rest = dropCap ? text.slice(1) : text;
  const capEl = dropCap && (
    <motion.span
      aria-hidden="true"
      className="drop-cap"
      initial={reduced ? false : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, delay }}
    >
      {cap}
    </motion.span>
  );

  if (reduced) {
    return (
      <p aria-label={text}>
        {capEl}
        <span aria-hidden="true">{rest}</span>
      </p>
    );
  }
  const words = rest.split(' ');
  return (
    <p aria-label={text}>
      {capEl}
      {words.map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          aria-hidden="true"
          className="inline-block"
          initial={{ opacity: 0, filter: 'blur(5px)', y: 2 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{ duration: 0.5, delay: delay + 0.15 + i * 0.028, ease: 'easeOut' }}
        >
          {w}
          {i < words.length - 1 ? '\u00a0' : ''}
        </motion.span>
      ))}
    </p>
  );
}
