import { useEffect, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import { toast } from "@ui-sdk/react/toast"
import { ArrowLeft, Check, CheckCircle, Cloud, DeviceMobile, FilePdf, FloppyDisk, Image, Info, SpinnerGap, WarningCircle, X } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  createInitialWorkspace,
  recordKindsById,
  toolsById,
  type GeneratedResult,
  type InferenceSource,
  type RecordKind,
  type ToolId,
  type WorkspaceSnapshot,
} from "@/domain/tools"
import { runTool } from "@/lib/hybrid-ai"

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

type WorkspaceDestination = "workspace" | "browser"

async function persistWorkspace(workspace: WorkspaceSnapshot): Promise<WorkspaceDestination> {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
  try {
    const response = await fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace }),
    })
    if (!response.ok) throw new Error("Workspace storage rejected the update.")
    return "workspace"
  } catch {
    // Local storage remains the visible fallback when the optional Worker API is unavailable.
    return "browser"
  }
}

type ToolWorkspaceProps = {
  toolId: ToolId
  fixedRecordKind?: RecordKind
}

function ToolWorkspace({ toolId, fixedRecordKind }: ToolWorkspaceProps) {
  const tool = toolsById[toolId]
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null)
  const [input, setInput] = useState("")
  const [recordKind, setRecordKind] = useState<RecordKind | null>(fixedRecordKind ?? null)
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
      const belongsToRoute = !fixedRecordKind || record.recordKind === fixedRecordKind
      setWorkspace(snapshot)
      setInput(belongsToRoute ? record.input : "")
      setRecordKind(fixedRecordKind ?? record.recordKind)
      setResult(belongsToRoute ? record.result : null)
      setSource(belongsToRoute ? record.source : null)
      setReviewed(belongsToRoute && record.reviewed)
      setStatus("ready")
    }).catch(() => {
      if (!active) return
      setError("The workspace could not be loaded. Reload the page to try again.")
      setStatus("error")
    })
    return () => { active = false }
  }, [fixedRecordKind, toolId])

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
    try {
      const destination = await persistWorkspace(next)
      setWorkspace(next)
      setStatus("ready")
      toast.success("Reviewed result saved", {
        description: destination === "workspace" ? "Saved to your workspace." : "Saved in this browser.",
      })
    } catch {
      setStatus("ready")
      toast.error("The result could not be saved", { description: "Try saving again." })
    }
  }

  function clearWorkspace() {
    setInput("")
    clearFile()
    setResult(null)
    setSource(null)
    setReviewed(false)
    setError("")
    setRecordKind(fixedRecordKind ?? null)
  }

  const SourceIcon = source === "IN_CLOUD" ? Cloud : DeviceMobile
  const activeRecordKind = recordKind ? recordKindsById[recordKind] : null
  const title = activeRecordKind?.label ?? tool.label
  const purpose = activeRecordKind?.purpose ?? tool.purpose

  return (
    <div className="tool-page">
      <section className="tool-sheet" aria-labelledby="tool-title">
        {fixedRecordKind && <Link className="back-link" to="/tools/$toolId" params={{ toolId: "explain" }}><ArrowLeft aria-hidden="true" />All record types</Link>}
        <div className="tool-heading">
          <div><h1 id="tool-title">{title}</h1><p>{purpose}</p></div>
          <Badge variant="outline">{tool.acceptsFile ? "Text, image, or PDF" : "Source text"}</Badge>
        </div>

        <details className="safety-details">
          <summary>Safety and processing</summary>
          <div>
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
    </div>
  )
}

function ResultItems({ items }: { items: string[] }) {
  return <ul className="generated-list">{items.map((item) => <li key={item}><Check aria-hidden="true" weight="bold" /><span>{item}</span></li>)}</ul>
}

function ResultGroup({ title, items }: { title: string; items: string[] }) {
  return <section className="result-group"><h3>{title}</h3><ResultItems items={items} /></section>
}

export { ToolWorkspace }
