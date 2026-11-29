import * as Alchemy from "alchemy"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Effect from "effect/Effect"

import { Database } from "./src/infra/database.ts"

const allowedOrigin = process.env.CAREZ_ALLOWED_ORIGIN || "http://localhost:3000"

export const Website = Cloudflare.Website.Vite("CarezCare", {
  main: "./src/worker.ts",
  assets: {
    notFoundHandling: "single-page-application",
    runWorkerFirst: ["/api/*"],
  },
  env: {
    DB: Database,
    ALLOWED_ORIGIN: allowedOrigin,
  },
  dev: { port: 3000 },
})

export type WebsiteEnv = Cloudflare.InferEnv<typeof Website>

export default Alchemy.Stack(
  "carez-care",
  { providers: Cloudflare.providers(), state: Cloudflare.state() },
  Effect.gen(function* () {
    const website = yield* Website
    return { url: website.url }
  }),
)
