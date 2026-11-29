# Carez Care

Patient-support platform using Firebase AI Logic hybrid inference across three focused workflows: explain selected text, review a document, and prepare doctor questions. It does not ship deterministic or mocked AI output.

## Stack

- React 19, TypeScript, Vite
- TanStack Router file-based routing
- shadcn preset `bNR1WRpKM` with Base UI primitives
- Firebase AI Logic with `PREFER_ON_DEVICE`
- Cloudflare Worker, static assets, and D1
- Alchemy infrastructure as code

## Hackathon entry

Carez Care is a Web/Chrome entry for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/). Every generative inference request runs through Firebase AI Logic. The app initializes the on-device model from the user's action, prefers local inference, and falls back to the configured Firebase cloud model when local inference is unavailable or cannot handle the request.

See [`SUBMISSION.md`](SUBMISSION.md) for the Devpost description and three-minute demo plan.

## Local setup

Requirements: Node.js 24.11.1 or newer, pnpm, a Cloudflare account, a configured Firebase AI Logic web app, and desktop Chrome 139+ for on-device inference.

```sh
cd carez-care
cp .env.example .env
pnpm install
pnpm alchemy profile edit --add Cloudflare
pnpm dev
```

Firebase configuration is required. Without it, AI actions fail with a configuration error; the app never substitutes canned output. D1 falls back to browser local storage when the Worker API is unavailable.

## Firebase AI Logic

Create a Firebase web app, enable AI Logic, and configure App Check. Put only public Firebase web configuration values in `.env`:

```dotenv
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_CLOUD_MODEL=gemini-3.5-flash-lite
VITE_FIREBASE_APPCHECK_SITE_KEY=...
```

Do not commit App Check debug tokens or service credentials. On-device web inference requires a supported Chrome desktop installation and the downloaded local model. The first AI action initializes that model and may take several minutes while Chrome downloads it. Each successful response exposes `ON_DEVICE` or `IN_CLOUD` in the interface.

The document-review workflow accepts pasted text or a PDF, JPEG, PNG, or WebP file up to 15 MB and sends file input directly to Firebase AI Logic as inline multimodal input. Medical images such as X-rays and CT scans are explicitly out of scope.

All three workflows return the same patient-facing structure: a plain-language summary, prioritized findings, practical review steps, and complete extracted details. The selected-text workflow applies distinct safety boundaries for care instructions, lab results, medication directions, medical bills, and other health records.

Firebase AI Logic enforces App Check. Local development enables the debug provider automatically: copy the debug token printed in the browser console, then register it under Firebase Console → App Check → Apps → your Web app → Manage debug tokens. Production requires a score-based reCAPTCHA Enterprise site key in `VITE_FIREBASE_APPCHECK_SITE_KEY`.

## Cloudflare deployment

Set the production origin so the Worker does not emit permissive CORS headers:

```sh
export CAREZ_ALLOWED_ORIGIN="https://your-domain.example"
pnpm infra:plan
pnpm deploy
```

Alchemy provisions:

- one Vite website Worker with SPA asset fallback;
- `/api/*` Worker-first routing;
- one D1 database;
- ordered SQL migrations from `migrations/`;
- typed `DB` and `ALLOWED_ORIGIN` bindings.

Preview resource deletion with `pnpm destroy:plan`. Do not run the non-preview destroy command without reviewing the plan.

## Safety boundary

Carez Care organizes patient-provided records. It does not diagnose, change medication directions, interpret medical images, perform emergency triage, calculate clinical eligibility, or make healthcare decisions. Generated results must be compared with the original record before saving.

## Architecture

```text
Browser
  ├─ TanStack Router + shadcn/Base UI
  ├─ Firebase AI Logic
  │    ├─ on-device short tasks
  │    └─ cloud fallback and long tasks
  └─ /api/workspace
       └─ Cloudflare Worker
            └─ D1 workspace
```

The D1 API accepts only the three known workflow records, rejects requests over 256 KiB, uses parameterized statements, and stores one fixed workspace. Version 3 intentionally starts a clean workspace instead of importing the earlier ten-tool draft. This boundary is a single-workspace design, not multi-user production authentication.

