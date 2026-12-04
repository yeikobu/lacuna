import { readdirSync, readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';

/** A fresh in-memory local D1 with migrations/*.sql applied in order. Call dispose() when done. */
export async function testDatabase() {
  const proxy = await getPlatformProxy({ configPath: 'wrangler.jsonc', persist: false });
  const db = (proxy.env as { DB: D1Database }).DB;
  for (const file of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/--.*$/gm, '');
    for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
      await db.prepare(statement).run();
    }
  }
  return { db, dispose: () => proxy.dispose() };
}
