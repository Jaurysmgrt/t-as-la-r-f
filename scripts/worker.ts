import "../src/server/heavy/ai-runtime";
import "../src/server/heavy/media-runtime";
/* Worker : planifie les automatisations et exécute la file de tâches en continu. Ctrl+C pour arrêter. */
import { tick } from "../src/server/jobs";
import { db } from "../src/server/db";

let stop = false;
process.on("SIGINT", () => (stop = true));
process.on("SIGTERM", () => (stop = true));

(async () => {
  console.log("Worker démarré.");
  while (!stop) {
    try {
      const r = await tick(50_000, 50);
      if (r.ran || r.scheduled) console.log(`${new Date().toISOString()} planifiées: ${r.scheduled}, exécutées: ${r.ran}`);
    } catch (e) {
      console.error("Passage en erreur", e);
    }
    await new Promise((res) => setTimeout(res, 15_000));
  }
  await db().end();
  console.log("Worker arrêté.");
})();
