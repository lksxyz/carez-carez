import { useEffect, useRef, useState } from "react"
import { createRoute, useParams } from "@tanstack/react-router"
import { Check, CheckCircle, Cloud, DeviceMobile, FilePdf, FloppyDisk, Image, Info, SpinnerGap, WarningCircle, X } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  createInitialWorkspace,
  recordKindDefinitions,
  recordKindsById,
  toolDefinitions,
  toolsById,
  type GeneratedResult,
  type InferenceSource,
  type RecordKind,
  type ToolId,
  type WorkspaceSnapshot,
} from "@/domain/tools"
import { runTool } from "@/lib/hybrid-ai"
import { Route as rootRoute } from "@/routes/__root"

const VALID_TOOL_IDS: Readonly<Record<string, true>> = Object.fromEntries(toolDefinitions.map((tool) => [tool.id, true]))
const STORAGE_KEY = "carez-workspace-v3"


function isWorkspaceSnapshot(value: unknown): value is WorkspaceSnapshot {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<WorkspaceSnapshot>
  return candidate.version === 3 && Boolean(candidate.records?.explain && candidate.records.document && candidate.records.questions)
}

function readLocalWorkspace(): WorkspaceSnapshot {
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (!stored) return createInitialWorkspace()
  try {
    const parsed: unknown = JSON.parse(stored)
    return isWorkspaceSnapshot(parsed) ? parsed : createInitialWorkspace()
  } catch {
    return createInitialWorkspace()
  }
}

async function loadWorkspace(): Promise<WorkspaceSnapshot> {
  try {
    const response = await fetch("/api/workspace")
    if (!response.ok) return readLocalWorkspace()
    const body = await response.json() as { workspace: unknown }
    return isWorkspaceSnapshot(body.workspace) ? body.workspace : readLocalWorkspace()
  } catch {
    return readLocalWorkspace()
  }
}

async function persistWorkspace(workspace: WorkspaceSnapshot) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
  try {
    const response = await fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace }),
    })
    if (!response.ok) throw new Error("Workspace storage rejected the update.")
  } catch {
    // Local storage remains the user-visible fallback when the optional Worker API is unavailable.
  }
}

function ToolWorkspace() {
  const { toolId: rawToolId } = useParams({ strict: false }) as { toolId: string }
  const toolId = VALID_TOOL_IDS[rawToolId] ? rawToolId as ToolId : "explain"
  const tool = toolsById[toolId]
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null)
  const [input, setInput] = useState("")
  const [recordKind, setRecordKind] = useState<RecordKind | null>(tool.requiresRecordKind ? "care-instructions" : null)
  const [result, setResult] = useState<GeneratedResult | null>(null)
  const [source, setSource] = useState<InferenceSource | null>(null)
  const [reviewed, setReviewed] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "running" | "saving" | "error">("loading")
  const [error, setError] = useState("")

  function clearFile() {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  useEffect(() => {
    let active = true
    setStatus("loading")
    loadWorkspace().then((snapshot) => {
      if (!active) return
      const record = snapshot.records[toolId]
      setWorkspace(snapshot)
      setInput(record.input)
      setRecordKind(tool.requiresRecordKind ? record.recordKind ?? "care-instructions" : null)
      setResult(record.result)
      setSource(record.source)
      setReviewed(record.reviewed)
      setStatus("ready")
    }).catch(() => {
      if (!active) return
      setError("The workspace could not be loaded. Reload the page to try again.")
      setStatus("error")
    })
    return () => { active = false }
  }, [toolId, tool.requiresRecordKind])


  async function handleRun() {
    if (!input.trim() && !file) {
      setError(tool.acceptsFile ? "Add text or select an image or PDF." : "Paste the source text first.")
      return
    }
    if (tool.requiresRecordKind && !recordKind) {
      setError("Choose the type of health record.")
      return
    }
    setError("")
    setReviewed(false)
    setStatus("running")
    try {
      const generated = await runTool(tool, input.trim(), file ?? undefined, recordKind)
      setResult(generated.result)
      setSource(generated.source)
      setStatus("ready")
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The source could not be processed. Try again.")
      setStatus("error")
    }
  }

  async function handleSave() {
    if (!workspace || !result) return
    setStatus("saving")
    const updatedAt = new Date().toISOString()
    const completed = reviewed
      ? Array.from(new Set([...workspace.journey.completed, toolId]))
      : workspace.journey.completed.filter((id) => id !== toolId)
    const next: WorkspaceSnapshot = {
      ...workspace,
      records: { ...workspace.records, [toolId]: { input, recordKind, result, source, reviewed, updatedAt } },
      journey: { activeTool: toolId, completed },
      updatedAt,
    }
    await persistWorkspace(next)
    setWorkspace(next)
    setStatus("ready")
  }

  function clearWorkspace() {
    setInput("")
    clearFile()
    setResult(null)
    setSource(null)
    setReviewed(false)
    setError("")
    setRecordKind(tool.requiresRecordKind ? "care-instructions" : null)
  }

  const SourceIcon = source === "IN_CLOUD" ? Cloud : DeviceMobile
  const activeRecordKind = recordKind ? recordKindsById[recordKind] : null

  return (
    <div className="tool-layout">
      <section className="tool-sheet" aria-labelledby="tool-title">
        <div className="tool-heading">
          <div><h1 id="tool-title">{tool.label}</h1><p>{tool.purpose}</p></div>
          <Badge variant="outline">{tool.acceptsFile ? "Text, image, or PDF" : "Source text"}</Badge>
        </div>

        <details className="mobile-boundary">
          <summary>Safety and processing</summary>
          <div className="mobile-boundary-content">
            {activeRecordKind && <p><strong>{activeRecordKind.label}:</strong> {activeRecordKind.safetyNote}</p>}
            <p><strong>On device when supported:</strong> {tool.localTask}</p>
            <p><strong>Cloud fallback:</strong> {tool.cloudTask}</p>
            <p><strong>Safety boundary:</strong> {tool.safetyNote}</p>
          </div>
        </details>

        {status === "loading" ? (
          <div className="state-panel" role="status"><SpinnerGap className="spin" aria-hidden="true" /><div><strong>Loading workspace</strong><p>Preparing the last reviewed result.</p></div></div>
        ) : (
          <>
            <div className="input-section">
              {tool.requiresRecordKind && (
                <fieldset className="record-kind-fieldset">
                  <legend>What kind of record is this?</legend>
                  <div className="record-kind-options">
                    {recordKindDefinitions.map((kind) => (
                      <label key={kind.id} className="record-kind-option">
                        <input type="radio" name="record-kind" value={kind.id} checked={recordKind === kind.id} onChange={() => setRecordKind(kind.id)} />
                        <span><strong>{kind.label}</strong><small>{kind.purpose}</small></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="input-method">
                <Label htmlFor="tool-input">{tool.inputLabel}</Label>
                <Textarea id="tool-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder={tool.placeholder} rows={8} aria-describedby="input-note" />
              </div>

              {tool.acceptsFile && (
                <>
                  <div className="input-divider" aria-hidden="true"><span>or upload the source</span></div>
                  <div className="file-field">
                    <Label htmlFor="document-file">Image or PDF</Label>
                    <Input ref={fileInputRef} id="document-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} disabled={status === "running" || status === "saving"} />
                    {file && <div className="selected-file">{file.type === "application/pdf" ? <FilePdf aria-hidden="true" /> : <Image aria-hidden="true" />}<span><strong>{file.name}</strong><small>{(file.size / 1_048_576).toFixed(1)} MB</small></span><Button type="button" variant="ghost" size="icon-sm" aria-label="Remove selected file" onClick={clearFile}><X aria-hidden="true" /></Button></div>}
                  </div>
                </>
              )}

              <div id="input-note" className="field-note"><Info aria-hidden="true" /><span>{tool.acceptsFile ? "Use text, PDF, JPEG, PNG, or WebP up to 15 MB. Do not upload X-rays, CT scans, or other medical images." : "Paste only the excerpt needed for this review. Original numbers and directions stay unchanged."}</span></div>
              {error && <div className="error-message" role="alert"><WarningCircle aria-hidden="true" weight="fill" /><span>{error}</span></div>}
              <Button size="lg" onClick={handleRun} disabled={status === "running" || status === "saving"}>
                {status === "running" ? <><SpinnerGap className="spin" aria-hidden="true" />Processing with AI</> : tool.action}
              </Button>
            </div>

            <section className="result-section" aria-labelledby="result-title" aria-live="polite">
              <div className="result-heading"><h2 id="result-title">What the source says</h2>{source && <span className="source-stamp"><SourceIcon aria-hidden="true" weight="fill" />{source === "ON_DEVICE" ? "On device" : "Firebase cloud"}</span>}</div>
              {!result ? (
                <div className="empty-result"><CheckCircle aria-hidden="true" /><div><strong>No explanation yet</strong><p>Add the source above. The result will keep a plain-language summary beside the details you need to verify.</p></div></div>
              ) : (
                <div className="generated-result">
                  <section className="result-summary" aria-labelledby="summary-title"><h3 id="summary-title">Overall</h3><p>{result.summary}</p></section>
                  {result.keyFindings.length > 0 && <ResultGroup title="Key findings" items={result.keyFindings} />}
                  {result.nextSteps.length > 0 && <ResultGroup title="What to review next" items={result.nextSteps} />}
                  {result.details.length > 0 && <details className="result-details"><summary>Full extracted details</summary><ResultItems items={result.details} /></details>}
                  <p className="result-caveat">This explanation supports review. It does not replace the original record or professional advice.</p>
                </div>
              )}
              {result && <div className="review-row"><Checkbox id="reviewed" checked={reviewed} onCheckedChange={(value) => setReviewed(value === true)} /><Label htmlFor="reviewed">I compared this explanation with the original source.</Label></div>}
              <div className="tool-actions"><Button variant="outline" onClick={clearWorkspace}>Clear</Button><Button onClick={handleSave} disabled={!result || !reviewed || status === "saving"}><FloppyDisk aria-hidden="true" />{status === "saving" ? "Saving" : "Save reviewed result"}</Button></div>
            </section>
          </>
        )}
      </section>

      <aside className="context-rail" aria-label="Processing boundaries">
        <h2>Processing boundary</h2>
        {activeRecordKind && <div className="processing-item"><Info aria-hidden="true" /><div><strong>{activeRecordKind.label}</strong><p>{activeRecordKind.safetyNote}</p></div></div>}
        <div className="processing-item"><DeviceMobile aria-hidden="true" /><div><strong>On device when supported</strong><p>{tool.localTask}</p></div></div>
        <div className="processing-item"><Cloud aria-hidden="true" /><div><strong>Cloud fallback</strong><p>{tool.cloudTask}</p></div></div>
        <div className="boundary-callout compact"><WarningCircle aria-hidden="true" weight="fill" /><div><strong>Safety boundary</strong><p>{tool.safetyNote}</p></div></div>
      </aside>
    </div>
  )
}

function ResultItems({ items }: { items: string[] }) {
  return <ul className="generated-list">{items.map((item, index) => <li key={`${index}-${item}`}><Check aria-hidden="true" weight="bold" /><span>{item}</span></li>)}</ul>
}

function ResultGroup({ title, items }: { title: string; items: string[] }) {
  return <section className="result-group"><h3>{title}</h3><ResultItems items={items} /></section>
}

export const Route = createRoute({ getParentRoute: () => rootRoute, path: "/tools/$toolId", component: ToolWorkspace })
