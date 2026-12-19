import { createHash } from 'node:crypto';
import type { Db } from 'mongodb';

export const LIMIT_PER_HOUR = 5;

/** The visitor's IP, hashed so no raw address is ever stored. */
export function visitorKey(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = fwd || request.headers.get('x-real-ip') || 'unknown';
  const salt = process.env.OWL_IP_SALT || 'arcane-owl';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

/**
 * Counts this visitor's letters in the last hour and records this one.
 * Returns false once they have sent LIMIT_PER_HOUR. Old entries expire on
 * their own (a TTL index on `at`, see db.ts).
 */
export async function allowLetter(db: Db, key: string): Promise<boolean> {
  const rate = db.collection<{ ip: string; at: Date }>('owl_rate');
  const since = new Date(Date.now() - 3600_000);
  const recent = await rate.countDocuments({ ip: key, at: { $gte: since } });
  if (recent >= LIMIT_PER_HOUR) return false;
  await rate.insertOne({ ip: key, at: new Date() });
  return true;
}
