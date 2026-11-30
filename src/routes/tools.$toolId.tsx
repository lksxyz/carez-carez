import { createRoute, Link, Navigate, useParams } from "@tanstack/react-router"
import { ClipboardText, Files, Pill, Receipt, TestTube } from "@phosphor-icons/react"

import { ToolWorkspace } from "@/components/tool-workspace"
import { recordKindDefinitions, type RecordKind, toolDefinitions, type ToolId } from "@/domain/tools"
import { Route as rootRoute } from "@/routes/__root"

const VALID_TOOL_IDS: Readonly<Record<string, true>> = Object.fromEntries(toolDefinitions.map((tool) => [tool.id, true]))

const recordKindIcons: Record<RecordKind, typeof ClipboardText> = {
  "care-instructions": ClipboardText,
  "lab-result": TestTube,
  medication: Pill,
  "medical-bill": Receipt,
  other: Files,
}

function ExplainTextMenu() {
  return (
    <div className="explain-menu-page">
      <header className="page-heading">
        <h1>What kind of record is this?</h1>
        <p>Choose the closest match. Each option opens an explanation form with boundaries specific to that record.</p>
      </header>

      <nav className="record-kind-menu" aria-label="Choose a record type">
        {recordKindDefinitions.map((recordKind) => {
          const Icon = recordKindIcons[recordKind.id]
          return (
            <Link
              className="record-kind-link"
              key={recordKind.id}
              to="/tools/explain/$recordKind"
              params={{ recordKind: recordKind.routeSegment }}
            >
              <span className="record-kind-icon" aria-hidden="true"><Icon weight="duotone" /></span>
              <span><strong>{recordKind.label}</strong><small>{recordKind.purpose}</small></span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

function ToolRoute() {
  const { toolId: rawToolId } = useParams({ strict: false }) as { toolId: string }
  if (!VALID_TOOL_IDS[rawToolId]) return <Navigate to="/tools/$toolId" params={{ toolId: "explain" }} replace />
  const toolId = rawToolId as ToolId
  return toolId === "explain" ? <ExplainTextMenu /> : <ToolWorkspace toolId={toolId} />
}

export const Route = createRoute({ getParentRoute: () => rootRoute, path: "/tools/$toolId", component: ToolRoute })
