import { type PropsWithChildren } from "react"
import { createRootRoute, Link, Outlet, useRouterState } from "@tanstack/react-router"
import { FileText, FirstAidKit, House, Question, TextAlignLeft } from "@phosphor-icons/react"

import { recordKindsByRouteSegment, toolsById, type ToolId } from "@/domain/tools"

const primaryNavigation = [
  { label: "Home", icon: House, toolId: null },
  { label: "Explain", icon: TextAlignLeft, toolId: "explain" },
  { label: "Review", icon: FileText, toolId: "document" },
  { label: "Questions", icon: Question, toolId: "questions" },
] as const

function AppShell({ children }: PropsWithChildren) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const segments = pathname.split("/").filter(Boolean)
  const toolId = segments[0] === "tools" && segments[1] in toolsById ? segments[1] as ToolId : null
  const recordKind = segments[2] ? recordKindsByRouteSegment[segments[2]] : null
  const pageTitle = recordKind
    ? "Explain Text"
    : toolId
      ? toolsById[toolId].shortLabel
      : "Home"

  return (
    <div className="site-frame">
      <div className="app-shell">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="topbar">
          <Link to="/" className="brand-mark" aria-label="Carez Care home"><FirstAidKit aria-hidden="true" weight="fill" /></Link>
          <div><strong>Carez Care</strong><span>{pageTitle}</span></div>
        </header>

        <main id="main-content" tabIndex={-1}>{children}</main>

        <nav className="bottom-nav" aria-label="Primary navigation">
          {primaryNavigation.map(({ label, icon: Icon, toolId: destinationToolId }) => (
            destinationToolId ? (
              <Link
                key={destinationToolId}
                to="/tools/$toolId"
                params={{ toolId: destinationToolId }}
                className="bottom-nav-link"
                activeProps={{ "aria-current": "page", className: "bottom-nav-link bottom-nav-link-active" }}
              >
                <span className="bottom-nav-icon"><Icon aria-hidden="true" weight="bold" /></span>
                <span className="bottom-nav-label">{label}</span>
              </Link>
            ) : (
              <Link key="home" to="/" activeOptions={{ exact: true }} className="bottom-nav-link" activeProps={{ "aria-current": "page", className: "bottom-nav-link bottom-nav-link-active" }}>
                <span className="bottom-nav-icon"><Icon aria-hidden="true" weight="bold" /></span>
                <span className="bottom-nav-label">{label}</span>
              </Link>
            )
          ))}
        </nav>
      </div>
    </div>
  )
}

function RootComponent() {
  return <AppShell><Outlet /></AppShell>
}

export const Route = createRootRoute({ component: RootComponent })
