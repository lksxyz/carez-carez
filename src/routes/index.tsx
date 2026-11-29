import { createRoute, Link } from "@tanstack/react-router"
import { FolderOpen, Heartbeat, Notebook } from "@phosphor-icons/react"

import { toolDefinitions } from "@/domain/tools"
import { Route as rootRoute } from "@/routes/__root"

const groups = ["Recovery", "Documents", "Health record"] as const
const groupIcons = { Recovery: Heartbeat, Documents: FolderOpen, "Health record": Notebook }

function ServiceCatalog() {
  return (
    <div className="service-home">
      <header className="service-home-heading">
        <h1>What do you need help with?</h1>
        <p>Choose a service. Each one explains the source first, keeps the original details, and asks you to review the result.</p>
      </header>
      <div className="service-groups">
        {groups.map((group) => {
          const GroupIcon = groupIcons[group]
          const tools = toolDefinitions.filter((tool) => tool.group === group)
          return (
            <section className="service-group" key={group} aria-labelledby={`group-${group.replace(" ", "-")}`}>
              <h2 id={`group-${group.replace(" ", "-")}`}><GroupIcon aria-hidden="true" />{group}</h2>
              <div className="service-list">
                {tools.map((tool) => (
                  <Link className="service-link" key={tool.id} to="/tools/$toolId" params={{ toolId: tool.id }}>
                    <strong>{tool.label}</strong>
                    <span>{tool.purpose}</span>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

export const Route = createRoute({ getParentRoute: () => rootRoute, path: "/", component: ServiceCatalog })
