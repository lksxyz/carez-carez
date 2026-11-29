# Devpost submission

## Project description

Carez Care helps patients turn dense health records into reviewable, plain-language information without replacing the original record or professional advice. It is designed for people recovering from a visit or procedure who need to organize discharge instructions, medication lists, lab lines, bills, symptom notes, preventive-care reminders, and follow-up questions.

Every generative inference request runs through Firebase AI Logic. The Web/Chrome app configures `InferenceMode.PREFER_ON_DEVICE`, initializes Gemini Nano from the user's action, and uses local inference when the device supports the request. Firebase AI Logic falls back to Gemini in the cloud when the local model is unavailable or cannot handle the input. The interface displays `On device` or `Firebase cloud` on every result so users and judges can verify the path used.

Short text tasks benefit from private, low-latency on-device processing. Longer documents and supported file uploads can use the cloud path while preserving the same workflow and structured result. Firebase App Check protects AI Logic requests. Cloudflare Workers and D1 provide optional workspace persistence, with browser storage as an offline-safe fallback.

The app includes ten bounded tools. Each result contains a plain-language summary, prioritized findings, practical follow-up steps, and source-preserving details. Users must compare the generated explanation with the original record before saving it. The prompts prohibit diagnosis, treatment recommendations, medication changes, emergency triage, medical-image interpretation, and unsupported claims.

Carez Care addresses a common gap between receiving a medical record and understanding what to review or ask next. Hybrid inference keeps suitable sensitive text on the user's device while preserving access to more capable cloud inference for larger tasks.

## Firebase AI Logic implementation

- Platform: Web/Chrome.
- Hybrid mode: `InferenceMode.PREFER_ON_DEVICE`.
- Local model: Gemini Nano through Firebase AI Logic and Chrome Prompt API.
- Cloud model: `gemini-3.5-flash-lite` through Firebase AI Logic.
- Protection: Firebase App Check with a local debug provider and reCAPTCHA Enterprise in production.
- Runtime evidence: `src/lib/hybrid-ai.ts` initializes Firebase AI Logic, initializes the device model, calls `generateContent`, validates structured JSON, and exposes `inferenceSource` in the UI.

## Work completed during the submission period

Carez Care was created during the hackathon submission period. The application architecture, ten patient-support workflows, Firebase AI Logic hybrid inference, App Check integration, structured-output validation, review gate, Cloudflare Worker API, D1 persistence, responsive interface, documentation, and deployment configuration were implemented during that period. Libraries and framework components are disclosed in `package.json` and used under their respective licenses.

## Three-minute demo plan

### 0:00–0:25: Problem and audience

Show the service catalog. Explain that patients often leave a visit with records that are hard to review, and that Carez Care turns patient-provided text into a structured review aid without diagnosing or changing instructions.

### 0:25–1:10: On-device inference

Open **Care instructions** in supported Chrome with Gemini Nano ready. Paste a short synthetic discharge instruction. Run the tool. Show the structured result, the `On device` source label, the safety boundary, and the required review checkbox.

### 1:10–1:55: Cloud fallback

Open **Document organizer**. Upload a synthetic PDF or use an input that the local model cannot process. Run the tool. Show the same result structure with the `Firebase cloud` source label. State that both paths use Firebase AI Logic and that no other model API is called.

### 1:55–2:30: Product completeness

Show the service catalog, one additional tool, empty/loading/error behavior, the source-preserving details, and saving a reviewed explanation. Mention browser-local persistence and the Cloudflare D1 workspace.

### 2:30–2:55: Architecture and impact

Show `src/lib/hybrid-ai.ts` briefly at the Firebase imports, `PREFER_ON_DEVICE`, `initializeDeviceModel`, `generateContent`, and `inferenceSource`. Close with the patient benefit: suitable sensitive tasks stay local while cloud fallback keeps larger tasks available.

## Recording checklist

- Use only synthetic health information.
- Record in English or add accurate English subtitles.
- Show the app running in Chrome.
- Show both `On device` and `Firebase cloud` labels.
- Keep the public YouTube video at or below three minutes.
- Avoid third-party patient data, logos, and copyrighted records.
