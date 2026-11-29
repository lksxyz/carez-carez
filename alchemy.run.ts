import * as Alchemy from "alchemy"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Effect from "effect/Effect"

import type { WorkerEnv } from "./src/infra/types.ts"

const allowedOrigin = process.env.CAREZ_ALLOWED_ORIGIN || "http://localhost:3000"

export type WebsiteEnv = WorkerEnv

export default Alchemy.Stack(
  "carez-care",
  { providers: Cloudflare.providers(), state: Cloudflare.state() },
  Effect.gen(function* () {
    const database = yield* Cloudflare.D1.Database("Database", {
      migrations: "./migrations",
    })
    const website = yield* Cloudflare.Website.Vite("CarezCare", {
      name: "carezcare",
      main: "./src/worker.ts",
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*"],
      },
      env: {
        DB: database,
        ALLOWED_ORIGIN: allowedOrigin,
      },
      dev: { port: 3000 },
    })
    return { url: website.url }
  }),
)
