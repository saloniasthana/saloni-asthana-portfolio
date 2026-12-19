import { MIN_ELAPSED_MS, owlRequestSchema, type OwlResponse } from '../src/lib/schema.js';
import { getDb } from './_lib/db.js';
import { allowLetter, visitorKey } from './_lib/rateLimit.js';
import { sendLetter } from './_lib/mail.js';

/*
 * Owl Post: the contact form's endpoint (a Vercel function).
 *   1. validate with the same schema as the form
 *   2. quietly drop bots (honeypot field, sent too fast)
 *   3. rate limit: 5 letters an hour per visitor
 *   4. store the letter in MongoDB, then email it via Resend
 * Secrets come only from environment variables: MONGODB_URI, RESEND_API_KEY, OWL_TO.
 */

function reply(body: OwlResponse, status = 200): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.MONGODB_URI || !process.env.RESEND_API_KEY || !process.env.OWL_TO) {
    return reply({ ok: false, reason: 'not-configured' }, 503);
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return reply({ ok: false, reason: 'invalid' }, 415);
  }
  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > 10_000) return reply({ ok: false, reason: 'invalid' }, 413);
    raw = JSON.parse(text);
  } catch {
    return reply({ ok: false, reason: 'invalid' }, 400);
  }
  const parsed = owlRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return reply({ ok: false, reason: 'invalid', message: parsed.error.issues[0]?.message }, 400);
  }
  const { website, elapsed, ...letter } = parsed.data;

  // a bot: answer as if all went well, so it learns nothing, but send nothing
  if (website || elapsed < MIN_ELAPSED_MS) return reply({ ok: true });

  try {
    const db = await getDb();
    if (!(await allowLetter(db, visitorKey(request)))) {
      return reply({ ok: false, reason: 'rate-limited' }, 429);
    }
    const messages = db.collection('messages');
    const { insertedId } = await messages.insertOne({ ...letter, at: new Date(), emailed: false });
    await sendLetter(letter);
    await messages.updateOne({ _id: insertedId }, { $set: { emailed: true } });
    return reply({ ok: true });
  } catch (err) {
    console.error('[owl]', err);
    return reply({ ok: false, reason: 'error' }, 502);
  }
}

export function GET(): Response {
  return reply({ ok: false, reason: 'invalid', message: 'Send a POST with a letter.' }, 405);
}
