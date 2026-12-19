import { MongoClient, type Db } from 'mongodb';

/*
 * One MongoDB connection per warm serverless instance: the client is kept on
 * globalThis so later requests reuse it instead of reconnecting.
 */
const g = globalThis as unknown as { __owlMongo?: Promise<MongoClient>; __owlIndexes?: Promise<unknown> };

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  g.__owlMongo ??= new MongoClient(uri, { maxPoolSize: 3, serverSelectionTimeoutMS: 6000 }).connect();
  const client = await g.__owlMongo.catch((err) => {
    g.__owlMongo = undefined; // try again on the next request
    throw err;
  });
  const db = client.db(process.env.MONGODB_DB || 'arcane');
  // rate-limit entries delete themselves an hour after they are written
  g.__owlIndexes ??= Promise.all([
    db.collection('owl_rate').createIndex({ at: 1 }, { expireAfterSeconds: 3600 }),
    db.collection('owl_rate').createIndex({ ip: 1, at: -1 }),
  ]).catch(() => (g.__owlIndexes = undefined));
  await g.__owlIndexes;
  return db;
}
