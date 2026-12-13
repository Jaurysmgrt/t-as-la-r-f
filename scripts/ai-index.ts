import "../src/server/heavy/ai-runtime";
/* Calcule les embeddings manquants de tout le catalogue (npm run ai:index). */
import { embedPendingRefs } from "../src/server/ai/embeddings";
import { db } from "../src/server/db";

(async () => {
  let total = 0;
  for (;;) {
    const r = await embedPendingRefs(64);
    if (r.skipped) { console.log(r.skipped); break; }
    total += r.embedded;
    if (!r.embedded) break;
  }
  console.log(`${total} références indexées.`);
  await db().end();
})();
