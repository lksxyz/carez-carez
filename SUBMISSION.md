# Devpost submission

## Project description

Carez Care helps patients understand confusing health-record text while keeping the original source in control. It focuses on one sequence: explain a selected excerpt, review a complete document when more context is needed, and turn unresolved points into questions for a clinician.

Every generative inference request runs through Firebase AI Logic. The Web/Chrome app configures `InferenceMode.PREFER_ON_DEVICE`, initializes Gemini Nano from the user's action, and uses local inference when the device supports the request. Firebase AI Logic falls back to Gemini in the cloud when the local model is unavailable or cannot handle the input. The interface displays `On device` or `Firebase cloud` on every result so users and judges can verify the path used.

Short selected-text tasks benefit from private, low-latency on-device processing. Complete documents and supported file uploads can use the cloud path while preserving the same review structure. Firebase App Check protects AI Logic requests. Cloudflare Workers and D1 provide optional workspace persistence, with browser storage as a fallback.

The selected-text workflow covers care instructions, lab results, medication directions, medical bills, and other health records through record-specific prompts and safety boundaries. The document workflow handles broader context. The final workflow prepares prioritized doctor questions. Users must compare every generated explanation with the original source before saving it.

Carez Care addresses the gap between receiving a medical record and knowing what it says or what to ask next. The app never diagnoses, recommends treatment, changes medication directions, interprets medical images, decides urgency, or makes unsupported claims.

## Firebase AI Logic implementation

- Platform: Web/Chrome.
- Hybrid mode: `InferenceMode.PREFER_ON_DEVICE`.
- Local model: Gemini Nano through Firebase AI Logic and Chrome Prompt API.
- Cloud model: `gemini-3.5-flash-lite` through Firebase AI Logic.
- Protection: Firebase App Check with a local debug provider and reCAPTCHA Enterprise in production.
- Runtime evidence: `src/lib/hybrid-ai.ts` initializes Firebase AI Logic, initializes the device model, calls `generateContent`, validates structured JSON, and exposes `inferenceSource` in the UI.

## Work completed during the submission period

Carez Care was created during the hackathon submission period. The three-workflow product, record-specific safety boundaries, Firebase AI Logic hybrid inference, App Check integration, structured-output validation, review gate, Cloudflare Worker API, D1 persistence, responsive interface, documentation, and deployment configuration were implemented during that period. Libraries and framework components are disclosed in `package.json` and used under their respective licenses.

## Three-minute demo plan

### 0:00–0:25: Problem and audience

Show the workflow overview. Explain that patients often receive records that are hard to understand and that Carez Care keeps each explanation tied to the original source.

### 0:25–1:10: On-device inference

Open **Explain selected text** in supported Chrome with Gemini Nano ready. Choose **Care instructions**, paste a short synthetic discharge excerpt, and run it. Show the structured result, the `On device` source label, the record-specific safety boundary, and the required review checkbox.

### 1:10–1:55: Cloud fallback

Open **Review a document**. Upload a synthetic PDF or use an input that the local model cannot process. Show the same result structure with the `Firebase cloud` source label. State that both paths use Firebase AI Logic and that no other model API is called.

### 1:55–2:30: Product completeness

Paste one unresolved point into **Prepare doctor questions** and show the prioritized output. Then show empty, loading, and error behavior, the source-preserving details, and saving a reviewed result. Mention browser-local persistence and the Cloudflare D1 workspace.

### 2:30–2:55: Architecture and impact

Show `src/lib/hybrid-ai.ts` briefly at the Firebase imports, `PREFER_ON_DEVICE`, `initializeDeviceModel`, `generateContent`, and `inferenceSource`. Close with the patient benefit: suitable sensitive tasks stay local while cloud fallback keeps larger tasks available.

## Recording checklist

- Use only synthetic health information.
- Record in English or add accurate English subtitles.
- Show the app running in Chrome.
- Show both `On device` and `Firebase cloud` labels.
- Keep the public YouTube video at or below three minutes.
- Avoid third-party patient data, logos, and copyrighted records.
