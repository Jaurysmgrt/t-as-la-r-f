/* Import et enrichissement depuis Wikidata + Wikipédia (npm run wikidata). Idempotent. */
import { db } from "../src/server/db";
import { runWikidataImport } from "../src/server/wikidata";

(async () => {
  try {
    await runWikidataImport({ limit: Number(process.env.WIKIDATA_LIMIT ?? 5000) });
  } finally {
    await db().end();
  }
})();
