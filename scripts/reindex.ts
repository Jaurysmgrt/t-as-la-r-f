import { reindexAll } from "../src/server/catalog/indexing";
import { db } from "../src/server/db";
reindexAll().then(async (n) => { console.log(`${n} références réindexées.`); await db().end(); });
