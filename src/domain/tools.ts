export type ToolId = "explain" | "document" | "questions"

export type RecordKind = "care-instructions" | "lab-result" | "medication" | "medical-bill" | "other"
export type InferenceSource = "ON_DEVICE" | "IN_CLOUD"

export type GeneratedResult = {
  summary: string
  keyFindings: string[]
  nextSteps: string[]
  details: string[]
}

export type ToolRecord = {
  input: string
  recordKind: RecordKind | null
  result: GeneratedResult | null
  source: InferenceSource | null
  reviewed: boolean
  updatedAt: string | null
}

export type WorkspaceSnapshot = {
  version: 3
  records: Record<ToolId, ToolRecord>
  journey: {
    completed: ToolId[]
    activeTool: ToolId
  }
  updatedAt: string
}

export type RecordKindDefinition = {
  id: RecordKind
  routeSegment: string
  label: string
  purpose: string
  safetyNote: string
  outputGuidance: string
}

export type ToolDefinition = {
  id: ToolId
  label: string
  shortLabel: string
  purpose: string
  inputLabel: string
  placeholder: string
  action: string
  localTask: string
  cloudTask: string
  safetyNote: string
  outputGuidance: string
  acceptsFile: boolean
  requiresRecordKind: boolean
}

export const recordKindDefinitions: RecordKindDefinition[] = [
  {
    id: "care-instructions",
    routeSegment: "care-instruction",
    label: "Care instructions",
    purpose: "Explain printed discharge or after-care directions without changing them.",
    safetyNote: "The original care instructions remain the source of truth.",
    outputGuidance: "Preserve every direction, restriction, date, and follow-up instruction exactly.",
  },
  {
    id: "lab-result",
    routeSegment: "lab-result",
    label: "Lab result",
    purpose: "Explain abbreviations, units, and printed reference ranges without interpreting a diagnosis.",
    safetyNote: "A reference-range comparison is not a diagnosis or treatment recommendation.",
    outputGuidance: "Preserve every value, unit, flag, and reference interval; compare only with ranges printed in the source.",
  },
  {
    id: "medication",
    routeSegment: "medication-directions",
    label: "Medication directions",
    purpose: "Organize a printed prescription without changing its directions.",
    safetyNote: "Never change doses or decide whether medicines can be combined.",
    outputGuidance: "Preserve the medicine name, printed dose, timing, purpose, and prescriber exactly.",
  },
  {
    id: "medical-bill",
    routeSegment: "medical-bill",
    label: "Medical bill",
    purpose: "Translate a printed charge and identify questions for the billing office.",
    safetyNote: "Explain the printed line without deciding whether a charge is legally valid.",
    outputGuidance: "Preserve each code, charge, adjustment, and balance; describe duplicates or unclear lines only as questions.",
  },
  {
    id: "other",
    routeSegment: "other-health-record",
    label: "Other health record",
    purpose: "Explain a selected health-record excerpt using only the supplied text.",
    safetyNote: "Do not infer missing clinical context or replace professional advice.",
    outputGuidance: "Preserve names, numbers, dates, and source wording that affect meaning.",
  },
]

export const recordKindsById = Object.fromEntries(
  recordKindDefinitions.map((recordKind) => [recordKind.id, recordKind]),
) as Record<RecordKind, RecordKindDefinition>

export const recordKindsByRouteSegment = Object.fromEntries(
  recordKindDefinitions.map((recordKind) => [recordKind.routeSegment, recordKind.id]),
) as Record<string, RecordKind>

export const toolDefinitions: ToolDefinition[] = [
  {
    id: "explain",
    label: "Explain selected text",
    shortLabel: "Explain text",
    purpose: "Turn one confusing health-record excerpt into a plain-language review aid.",
    inputLabel: "Selected record text",
    placeholder: "Paste the exact excerpt you want to understand.",
    action: "Explain selected text",
    localTask: "Explain a short excerpt privately on this device when supported.",
    cloudTask: "Use Firebase cloud when local inference is unavailable.",
    safetyNote: "The explanation must stay bounded to the selected record type and source text.",
    outputGuidance: "Lead with the meaning of the excerpt, then preserve all details needed to verify it against the source.",
    acceptsFile: false,
    requiresRecordKind: true,
  },
  {
    id: "document",
    label: "Review a document",
    shortLabel: "Review document",
    purpose: "Review a pasted or uploaded health document and identify its patient actions.",
    inputLabel: "Document context",
    placeholder: "Paste document text or add a short note about the file.",
    action: "Review document",
    localTask: "Review pasted text or a supported image on device when available.",
    cloudTask: "Review a PDF, image, or long document with Firebase cloud fallback.",
    safetyNote: "Classification and extraction do not replace reading the complete original document.",
    outputGuidance: "Identify the document purpose, patient actions, dates, missing context, and source-preserving details.",
    acceptsFile: true,
    requiresRecordKind: false,
  },
  {
    id: "questions",
    label: "Prepare doctor questions",
    shortLabel: "Doctor questions",
    purpose: "Turn concerns or a reviewed explanation into a short, prioritized visit list.",
    inputLabel: "Concerns or reviewed explanation",
    placeholder: "Paste the points you want to discuss at the next visit.",
    action: "Prepare doctor questions",
    localTask: "Rewrite a short set of concerns as clear questions on device when supported.",
    cloudTask: "Use Firebase cloud when local inference is unavailable.",
    safetyNote: "Use these questions to support, not replace, a conversation with a clinician.",
    outputGuidance: "Summarize the discussion goals, prioritize concrete questions, and retain the supporting context.",
    acceptsFile: false,
    requiresRecordKind: false,
  },
]

export const toolsById = Object.fromEntries(
  toolDefinitions.map((tool) => [tool.id, tool]),
) as Record<ToolId, ToolDefinition>

export const createInitialWorkspace = (): WorkspaceSnapshot => {
  const records = {} as Record<ToolId, ToolRecord>
  for (const tool of toolDefinitions) {
    records[tool.id] = {
      input: "",
      recordKind: tool.id === "explain" ? "care-instructions" : null,
      result: null,
      source: null,
      reviewed: false,
      updatedAt: null,
    }
  }

  return {
    version: 3,
    records,
    journey: { completed: [], activeTool: "explain" },
    updatedAt: new Date(0).toISOString(),
  }
}
