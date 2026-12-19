import { z } from 'zod';

/**
 * The owl-post letter. One schema checks the form in the browser and the
 * request on the server (api/owl.ts), so both agree on what is allowed.
 */
export const letterSchema = z.object({
  name: z.string().trim().min(1, 'Please tell me your name.').max(80, 'That name is a little long (80 characters at most).'),
  email: z.string().trim().max(200).email('That email address doesn’t look quite right.'),
  message: z
    .string()
    .trim()
    .min(10, 'A few more words, please (at least 10 characters).')
    .max(2000, 'That’s a long letter! Please keep it under 2000 characters.'),
});

export type Letter = z.infer<typeof letterSchema>;

/** What the browser sends: the letter plus two quiet spam checks. */
export const owlRequestSchema = letterSchema.extend({
  /** a hidden field people never see; bots tend to fill it in */
  website: z.string().max(200).optional().default(''),
  /** milliseconds between the form appearing and being sent */
  elapsed: z.number().int().nonnegative().max(1e9),
});

export type OwlRequest = z.infer<typeof owlRequestSchema>;

/** Anything faster than this is almost certainly not a person typing. */
export const MIN_ELAPSED_MS = 3000;

export type OwlResponse =
  | { ok: true }
  | { ok: false; reason: 'invalid' | 'rate-limited' | 'not-configured' | 'error'; message?: string };
