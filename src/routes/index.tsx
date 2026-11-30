import { createRoute, Link } from "@tanstack/react-router"
import { FileText, Question, ShieldCheck, TextAlignLeft } from "@phosphor-icons/react"

import { toolDefinitions } from "@/domain/tools"
import { Route as rootRoute } from "@/routes/__root"

const toolIcons = {
  explain: TextAlignLeft,
  document: FileText,
  questions: Question,
}

function Home() {
  return (
    <div className="home-page">
      <header className="home-heading">
        <h1>Make sense of a health record.</h1>
        <p>Choose what you need. Carez Care stays within the text you provide and keeps the original record in control.</p>
      </header>

      <nav className="tool-launchers" aria-label="Choose a review tool">
        {toolDefinitions.map((tool) => {
          const Icon = toolIcons[tool.id]
          return (
            <Link className="tool-launcher" key={tool.id} to="/tools/$toolId" params={{ toolId: tool.id }}>
              <span className="tool-launcher-icon" aria-hidden="true"><Icon weight="duotone" /></span>
              <span><strong>{tool.shortLabel}</strong><small>{tool.purpose}</small></span>
            </Link>
          )
        })}
      </nav>

      <aside className="source-note">
        <ShieldCheck aria-hidden="true" weight="fill" />
        <div><strong>Source first</strong><p>Carez Care does not diagnose, change medication directions, interpret medical images, or decide urgency. Compare every result with the original record.</p></div>
      </aside>
    </div>
  )
}

export const Route = createRoute({ getParentRoute: () => rootRoute, path: "/", component: Home })
