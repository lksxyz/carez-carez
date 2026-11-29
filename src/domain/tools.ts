export type ToolId =
  | "instructions"
  | "questions"
  | "symptoms"
  | "labs"
  | "bills"
  | "medications"
  | "profile"
  | "prevention"
  | "recap"
  | "documents"

export type InferenceSource = "ON_DEVICE" | "IN_CLOUD"
export type GeneratedResult = {
  summary: string
  keyFindings: string[]
  nextSteps: string[]
  details: string[]
}


export type ToolRecord = {
  input: string
  result: GeneratedResult | string[]
  source: InferenceSource | null
  reviewed: boolean
  updatedAt: string | null
}

export type WorkspaceSnapshot = {
  version: 2
  records: Record<ToolId, ToolRecord>
  journey: {
    completed: ToolId[]
    activeTool: ToolId
  }
  updatedAt: string
}

export type ToolDefinition = {
  id: ToolId
  label: string
  shortLabel: string
  group: "Recovery" | "Documents" | "Health record"
  purpose: string
  inputLabel: string
  placeholder: string
  action: string
  localTask: string
  cloudTask: string
  safetyNote: string
  outputGuidance: string
}

export const toolDefinitions: ToolDefinition[] = [
  {
    id: "instructions",
    label: "Care instructions",
    shortLabel: "Instructions",
    group: "Recovery",
    purpose: "Turn one discharge section into a plain-language checklist while preserving every original instruction.",
    inputLabel: "Discharge instruction section",
    placeholder: "Paste one section from the discharge instructions.",
    action: "Build care checklist",
    localTask: "Simplify one short section privately.",
    cloudTask: "Structure a long document into a complete checklist.",
    safetyNote: "The original discharge instructions remain the source of truth.",
    outputGuidance: "Explain the overall care plan first. List the most important instructions, concrete patient actions, then every original direction and restriction in detail.",
  },
  {
    id: "questions",
    label: "Doctor questions",
    shortLabel: "Questions",
    group: "Recovery",
    purpose: "Convert worries and recovery notes into a short, prioritized visit list.",
    inputLabel: "Concerns for the next visit",
    placeholder: "Describe concerns, changes, and decisions you need help with.",
    action: "Prepare visit questions",
    localTask: "Rewrite concerns as clear questions.",
    cloudTask: "Prioritize questions using longer visit context.",
    safetyNote: "Use this list to support, not replace, a conversation with a clinician.",
    outputGuidance: "Summarize the main visit concerns first. Identify the themes that need discussion, then provide a short prioritized question list and retain the supporting context.",
  },
  {
    id: "symptoms",
    label: "Symptom diary",
    shortLabel: "Symptoms",
    group: "Recovery",
    purpose: "Record symptom patterns in consistent language for review at the next visit.",
    inputLabel: "Today’s symptom note",
    placeholder: "Include time, severity, trigger, duration, and what helped.",
    action: "Structure diary entry",
    localTask: "Structure one private diary entry.",
    cloudTask: "Summarize patterns across several weeks.",
    safetyNote: "If symptoms feel urgent or severe, use local emergency services instead of this diary.",
    outputGuidance: "Summarize only symptom patterns supported by the notes. Highlight timing, severity, duration, triggers, and changes; suggest what to record or discuss without diagnosing or deciding urgency.",
  },
  {
    id: "labs",
    label: "Lab terms",
    shortLabel: "Labs",
    group: "Documents",
    purpose: "Explain abbreviations and reference ranges without interpreting a diagnosis.",
    inputLabel: "Lab line",
    placeholder: "Example: Hgb 11.8 g/dL, reference 12.0–16.0",
    action: "Explain lab line",
    localTask: "Explain one value and its units.",
    cloudTask: "Organize a complete report for discussion.",
    safetyNote: "A reference-range comparison is not a diagnosis or treatment recommendation.",
    outputGuidance: "State the overall reference-range picture first. Put out-of-range values and near-limit values first, suggest clinician discussion points, then preserve every test value, unit, flag, and reference interval.",
  },
  {
    id: "bills",
    label: "Medical bill",
    shortLabel: "Bills",
    group: "Documents",
    purpose: "Translate a bill line and flag questions for the billing office.",
    inputLabel: "Bill line",
    placeholder: "Paste a description, code, charge, adjustment, and patient balance.",
    action: "Review bill line",
    localTask: "Explain one charge line.",
    cloudTask: "Compare an itemized bill for possible duplicate lines.",
    safetyNote: "This explains the printed line; it does not determine whether a charge is legally valid.",
    outputGuidance: "State the printed total, balance, and main charge pattern first. Highlight duplicates or unclear lines as questions rather than errors, list billing-office follow-ups, then preserve each charge and adjustment.",
  },
  {
    id: "medications",
    label: "Medication list",
    shortLabel: "Medications",
    group: "Health record",
    purpose: "Organize printed prescriptions by schedule and prescriber without changing directions.",
    inputLabel: "Medication instructions",
    placeholder: "List medication, printed dose, schedule, prescriber, and purpose.",
    action: "Organize medication list",
    localTask: "Normalize one printed schedule.",
    cloudTask: "Create a consolidated list for clinician review.",
    safetyNote: "Carez Care never changes doses or decides whether medications can be combined.",
    outputGuidance: "Summarize the printed medication schedule first. Highlight missing or conflicting printed information, list reconciliation questions, then preserve every medication, dose, timing, purpose, and prescriber exactly.",
  },
  {
    id: "profile",
    label: "Health profile",
    shortLabel: "Profile",
    group: "Health record",
    purpose: "Keep reusable history fields ready for patient-reviewed forms.",
    inputLabel: "History notes",
    placeholder: "List allergies, surgeries, conditions, medications, and care contacts.",
    action: "Structure health profile",
    localTask: "Extract fields from one short note.",
    cloudTask: "Map a complete profile to a new form.",
    safetyNote: "Auto-filled fields require patient review before submission.",
    outputGuidance: "Summarize how complete the reusable profile is. Highlight important recorded fields and missing information to verify, then preserve the structured history details.",
  },
  {
    id: "prevention",
    label: "Preventive care",
    shortLabel: "Prevention",
    group: "Health record",
    purpose: "Create questions about screenings and vaccines from an existing care-plan note.",
    inputLabel: "Preventive-care note",
    placeholder: "Paste reminders already provided by a clinic or care plan.",
    action: "Organize reminders",
    localTask: "Turn one care-plan note into reminders.",
    cloudTask: "Consolidate reminders from several records.",
    safetyNote: "Carez Care organizes existing reminders; it does not calculate clinical eligibility.",
    outputGuidance: "Summarize the existing preventive-care reminders first. Highlight dates and actions already stated, list questions for the care team, then preserve each reminder without calculating eligibility.",
  },
  {
    id: "recap",
    label: "Visit recap",
    shortLabel: "Visit recap",
    group: "Recovery",
    purpose: "Turn patient notes into a reviewable recap with decisions and open questions.",
    inputLabel: "Visit notes",
    placeholder: "Enter what was discussed, decided, and left unanswered.",
    action: "Draft visit recap",
    localTask: "Structure brief notes after a visit.",
    cloudTask: "Combine long notes with the care timeline.",
    safetyNote: "Compare the recap with the clinician’s official after-visit summary.",
    outputGuidance: "Summarize what the visit decided first. Highlight decisions, changes, and unresolved issues, list patient follow-ups, then preserve the supporting notes for comparison with the official summary.",
  },
  {
    id: "documents",
    label: "Document organizer",
    shortLabel: "Documents",
    group: "Documents",
    purpose: "Classify a health document and identify the patient action it contains.",
    inputLabel: "Document text",
    placeholder: "Paste a title and short excerpt from a health document.",
    action: "Organize document",
    localTask: "Classify one document privately.",
    cloudTask: "Extract actions across a larger document set.",
    safetyNote: "Classification does not replace reading the complete original document.",
    outputGuidance: "Identify the document type and its main purpose first. Highlight patient actions, dates, and missing pages or context, list concrete follow-ups, then preserve the classification details and source wording.",
  },
]

export const toolsById = Object.fromEntries(
  toolDefinitions.map((tool) => [tool.id, tool]),
) as Record<ToolId, ToolDefinition>

export const createInitialWorkspace = (): WorkspaceSnapshot => {
  const records = {} as Record<ToolId, ToolRecord>
  for (const tool of toolDefinitions) {
    records[tool.id] = { input: "", result: [], source: null, reviewed: false, updatedAt: null }
  }

  return {
    version: 2,
    records,
    journey: { completed: [], activeTool: "instructions" },
    updatedAt: new Date(0).toISOString(),
  }
}
