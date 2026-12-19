import { describe, expect, it } from 'vitest';
import { letterSchema, owlRequestSchema } from '../../src/lib/schema';

const ok = { name: 'Ada', email: 'ada@example.com', message: 'Hello there, a short note.' };

describe('owl letter schema', () => {
  it('accepts a normal letter and trims it', () => {
    const r = letterSchema.parse({ ...ok, name: '  Ada  ' });
    expect(r.name).toBe('Ada');
  });

  it('rejects empty names, bad emails and short or long messages', () => {
    expect(letterSchema.safeParse({ ...ok, name: '   ' }).success).toBe(false);
    expect(letterSchema.safeParse({ ...ok, email: 'not-an-email' }).success).toBe(false);
    expect(letterSchema.safeParse({ ...ok, message: 'hi' }).success).toBe(false);
    expect(letterSchema.safeParse({ ...ok, message: 'x'.repeat(2001) }).success).toBe(false);
  });

  it('needs the timing field and defaults the honeypot to empty', () => {
    expect(owlRequestSchema.safeParse(ok).success).toBe(false);
    expect(owlRequestSchema.parse({ ...ok, elapsed: 5000 }).website).toBe('');
  });
});


