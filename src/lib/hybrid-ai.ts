import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app"
import { CustomProvider, initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check"
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  Schema,
  type InlineDataPart,
} from "firebase/ai"

import { recordKindsById, type GeneratedResult, type InferenceSource, type RecordKind, type ToolDefinition } from "@/domain/tools"


const supportedFileTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"])
const maxInlineFileBytes = 15 * 1024 * 1024
const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY
let appCheckInitialized = false

const hasFirebaseConfig = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
  import.meta.env.VITE_FIREBASE_PROJECT_ID &&
  import.meta.env.VITE_FIREBASE_APP_ID,
)

const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const resultSchema = Schema.object({
  properties: {
    summary: Schema.string(),
    keyFindings: Schema.array({ items: Schema.string() }),
    nextSteps: Schema.array({ items: Schema.string() }),
    details: Schema.array({ items: Schema.string() }),
  },
})

export type ToolRunResult = {
  result: GeneratedResult
  source: InferenceSource
}

export async function runTool(
  tool: ToolDefinition,
  input: string,
  file?: File,
  recordKind: RecordKind | null = null,
): Promise<ToolRunResult> {
  if (!hasFirebaseConfig) {
    throw new Error("AI is not configured. Add the Firebase web configuration and reload the app.")
  }

  if (!input && !file) {
    throw new Error("Add text or select an image or PDF.")
  }

  if (file && !supportedFileTypes.has(file.type)) {
    throw new Error("Select a PDF, JPEG, PNG, or WebP file.")
  }

  if (file && file.size > maxInlineFileBytes) {
    throw new Error("The file must be 15 MB or smaller.")
  }
  const recordContext = recordKind ? recordKindsById[recordKind] : null
  if (tool.requiresRecordKind && !recordContext) {
    throw new Error("Choose the type of health record.")
  }

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
  initializeFirebaseAppCheck(app)
  const ai = getAI(app, { backend: new GoogleAIBackend() })
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      model: import.meta.env.VITE_FIREBASE_CLOUD_MODEL || "gemini-3.5-flash-lite",
      generationConfig: {
        maxOutputTokens: 2_048,
        responseMimeType: "application/json",
        responseSchema: resultSchema,
      },
    },
    onDeviceParams: {
      promptOptions: { responseConstraint: resultSchema },
      createOptions: {
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
        initialPrompts: [
          {
            role: "system",
            content: [
              {
                type: "text",
                value: "You organize patient-provided records for patient review. Preserve source facts, numbers, dates, names, and directions exactly. Lead with a plain-language summary of what the record says, then key findings, practical review or follow-up steps, and detailed extracted information. Base every statement on the supplied record. State uncertainty or missing context. Compare values only with reference ranges printed in the source. Never diagnose, recommend treatment, change medication directions, interpret medical images, decide urgency, or claim a charge is invalid. Do not repeat the same fact across sections. Return JSON matching the response schema.",
              },
            ],
          },
        ],
      },
    },
  }, {
    timeout: 10 * 60 * 1_000,
  })
  await model.initializeDeviceModel()

  const prompt = `${tool.purpose}\nTask: ${file ? tool.cloudTask : tool.localTask}${recordContext ? `\nRecord type: ${recordContext.label}\nRecord purpose: ${recordContext.purpose}\nRecord safety boundary: ${recordContext.safetyNote}\nRecord output focus: ${recordContext.outputGuidance}` : ""}\nOutput focus: ${tool.outputGuidance}\nSafety boundary: ${tool.safetyNote}\nWrite summary as one clear paragraph of two to four sentences. Keep keyFindings and nextSteps short and prioritized. Put complete source-preserving extraction in details. Use an empty array when a section has no supported content.\n${input ? `User context:\n${input}` : "Read the attached document."}`
  const request: Array<string | InlineDataPart> = file
    ? [await fileToInlineData(file), prompt]
    : [prompt]
  let response
  try {
    response = await model.generateContent(request)
  } catch (error) {
    if (error instanceof Error && error.message.includes("App Check token is invalid")) {
      throw new Error("Register the Firebase App Check debug token printed in the browser console, then try again.")
    }
    throw error
  }
  let parsed: Partial<GeneratedResult>
  try {
    parsed = JSON.parse(response.response.text()) as Partial<GeneratedResult>
  } catch {
    throw new Error("The AI response was incomplete. Run the tool again.")
  }
  const listFields = [parsed.keyFindings, parsed.nextSteps, parsed.details]
  if (
    typeof parsed.summary !== "string" || !parsed.summary.trim() ||
    !listFields.every((items) => Array.isArray(items) && items.every((item) => typeof item === "string"))
  ) {
    throw new Error("The model returned an invalid result shape.")
  }

  const source = response.response.inferenceSource
  if (source !== "on_device" && source !== "in_cloud") {
    throw new Error("The model did not report an inference source.")
  }

  return {
    result: {
      summary: parsed.summary,
      keyFindings: parsed.keyFindings as string[],
      nextSteps: parsed.nextSteps as string[],
      details: parsed.details as string[],
    },
    source: source === "on_device" ? "ON_DEVICE" : "IN_CLOUD",
  }
}


function initializeFirebaseAppCheck(app: FirebaseApp) {
  if (appCheckInitialized) return

  const debugGlobal = globalThis as typeof globalThis & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }
  if (import.meta.env.DEV) debugGlobal.FIREBASE_APPCHECK_DEBUG_TOKEN = true

  const provider = appCheckSiteKey
    ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
    : new CustomProvider({
        getToken: async () => {
          throw new Error("VITE_FIREBASE_APPCHECK_SITE_KEY is required in production.")
        },
      })

  initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true })
  appCheckInitialized = true
}

async function fileToInlineData(file: File): Promise<InlineDataPart> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const chunkSize = 0x8000
  const chunks: string[] = []
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + chunkSize)))
  }

  return {
    type: "inlineData",
    inlineData: { data: btoa(chunks.join("")), mimeType: file.type },
  }
}
export const isFirebaseConfigured = hasFirebaseConfig
