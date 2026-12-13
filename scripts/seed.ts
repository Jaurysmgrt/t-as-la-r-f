/* npm run seed — voir src/server/seed.ts */
import { db } from "../src/server/db";
import { runSeed } from "../src/server/seed";

runSeed()
  .then(async (r) => {
    console.log(`Catalogue : ${r.refs} références (${r.created} nouvelles).`);
    await db().end();
  })
  .catch(async (e) => {
    console.error(e);
    await db().end();
    process.exit(1);
  });
