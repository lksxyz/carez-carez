import * as Alchemy from "alchemy"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Effect from "effect/Effect"

export default Alchemy.Stack(
  "carez-care",
  { providers: Cloudflare.providers(), state: Cloudflare.state() },
  Effect.gen(function* () {
    const website = yield* Cloudflare.Website.Vite("CarezCare", {
      name: "carezcare",
      main: "./src/worker.ts",
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: ["/api/*"],
      },
      dev: { port: 3000 },
    })
    return { url: website.url }
  }),
)
