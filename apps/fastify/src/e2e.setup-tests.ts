import process from "node:process"
import { sql } from "drizzle-orm"
import { afterAll } from "vitest"

import { createConfig, readEnv } from "./config/index.js"
import { createDb } from "./persistence/index.js"
import { createLogger } from "./services/index.js"

const config = createConfig(readEnv(process.env))
const logger = createLogger(config)
const db = createDb({ appConfig: config, logger })

// As per https://stackoverflow.com/a/12082038/3917988
const truncateAllTables = sql`
  DO
    $do$
  BEGIN
    -- dangerous, test before you execute!
    -- RAISE NOTICE '%',  -- once confident, comment this line ...
   EXECUTE         -- ... and uncomment this one
   (SELECT 'TRUNCATE TABLE ' || string_agg(oid::regclass::text, ', ') || ' CASCADE'
    FROM   pg_class
    WHERE  relkind = 'r'  -- only tables
    AND    relnamespace = 'public'::regnamespace
   );
  END
  $do$;
`

afterAll(async () => {
  import.meta.env.VITEST_MODE === "WATCH" && (await db.execute(truncateAllTables))
})
