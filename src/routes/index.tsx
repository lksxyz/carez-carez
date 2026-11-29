import { createRoute, Link } from "@tanstack/react-router"
import { ArrowRight, FileText, Question, TextAlignLeft, WarningCircle } from "@phosphor-icons/react"

import { toolDefinitions } from "@/domain/tools"
import { Route as rootRoute } from "@/routes/__root"

const workflowIcons = {
  explain: TextAlignLeft,
  document: FileText,
  questions: Question,
}

function WorkspaceHome() {
  return (
    <div className="service-home">
      <header className="service-home-heading">
        <h1>Understand the record. Keep the source in control.</h1>
        <p>Start with selected text or a complete document. Carez Care explains only what the source supports, then helps turn unresolved points into questions for a clinician.</p>
      </header>

      <nav className="workflow-picker" aria-label="Choose a patient review tool">
        {toolDefinitions.map((tool) => {
          const WorkflowIcon = workflowIcons[tool.id]
          return (
            <Link className="workflow-tab" key={tool.id} to="/tools/$toolId" params={{ toolId: tool.id }}>
              <span className="workflow-tab-icon" aria-hidden="true"><WorkflowIcon weight="bold" /></span>
              <span className="workflow-tab-copy">
                <strong>{tool.label}</strong>
                <span>{tool.purpose}</span>
              </span>
              <span className="workflow-tab-action">Choose <ArrowRight aria-hidden="true" /></span>
            </Link>
          )
        })}
      </nav>

      <aside className="boundary-callout home-boundary">
        <WarningCircle aria-hidden="true" weight="fill" />
        <div>
          <strong>Review aid, not medical advice</strong>
          <p>Carez Care does not diagnose, change medication directions, interpret medical images, or decide urgency. Compare every result with the original record.</p>
        </div>
      </aside>
    </div>
  )
}

export const Route = createRoute({ getParentRoute: () => rootRoute, path: "/", component: WorkspaceHome })
