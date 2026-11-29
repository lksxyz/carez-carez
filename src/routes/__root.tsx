import { useEffect, useState, type PropsWithChildren } from "react"
import { createRootRoute, Link, Outlet, useRouterState } from "@tanstack/react-router"
import { FileText, FirstAidKit, House, Question, ShieldCheck, TextAlignLeft } from "@phosphor-icons/react"

import { toolDefinitions, toolsById, type ToolId } from "@/domain/tools"
import { cn } from "@/lib/utils"
import { isFirebaseConfigured } from "@/lib/hybrid-ai"

const workflowIcons = {
  explain: TextAlignLeft,
  document: FileText,
  questions: Question,
}

function NavigationLink({ to, label, icon: Icon }: { to: string; label: string; icon: typeof House }) {
  return (
    <Link to={to} className="nav-link" activeProps={{ "aria-current": "page", className: "nav-link nav-link-active" }}>
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </Link>
  )
}

function MobileNavigationLink({ to, label, icon: Icon }: { to: string; label: string; icon: typeof House }) {
  return (
    <Link to={to} className="mobile-nav-link" activeProps={{ "aria-current": "page", className: "mobile-nav-link mobile-nav-link-active" }}>
      <Icon aria-hidden="true" weight="bold" />
      <span>{label}</span>
    </Link>
  )
}

function WorkflowNavigation() {
  return (
    <>
      <NavigationLink to="/" label="Workflow overview" icon={House} />
      <h2>Patient review</h2>
      {toolDefinitions.map((tool) => (
        <NavigationLink key={tool.id} to={`/tools/${tool.id}`} label={tool.shortLabel} icon={workflowIcons[tool.id]} />
      ))}
    </>
  )
}

function AppShell({ children }: PropsWithChildren) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const currentId = pathname.startsWith("/tools/") ? pathname.split("/").at(-1) as ToolId : null
  const currentTool = currentId ? toolsById[currentId] : null
  const [apiStatus, setApiStatus] = useState<"checking" | "connected" | "local">("checking")

  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/workspace", { signal: controller.signal })
      .then((response) => setApiStatus(response.ok ? "connected" : "local"))
      .catch(() => setApiStatus("local"))
    return () => controller.abort()
  }, [])


  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to workspace</a>
      <aside className="desktop-nav" aria-label="Primary navigation">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true"><FirstAidKit weight="fill" /></span>
          <div><strong>Carez Care</strong><span>Patient review workspace</span></div>
        </div>
        <WorkflowNavigation />
        <div className="privacy-note">
          <ShieldCheck aria-hidden="true" weight="fill" />
          <div><strong>Source first</strong><span>Review every generated result</span></div>
        </div>
      </aside>

      <div className="workspace-frame">
        <header className="topbar">
          <div><span className="mobile-brand">Carez Care</span><strong>{currentTool?.label ?? "Workflow overview"}</strong></div>
          <div className="system-status" aria-label="System status">
            <span className={cn("status-dot", apiStatus === "connected" && "status-connected")} aria-hidden="true" />
            <span>{apiStatus === "checking" ? "Checking storage" : apiStatus === "connected" ? "Cloudflare connected" : "Browser storage"}</span>
            <span className="status-divider" aria-hidden="true" />
            <span>{isFirebaseConfigured ? "Hybrid AI ready" : "AI configuration required"}</span>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>{children}</main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        <MobileNavigationLink to="/" label="Overview" icon={House} />
        {toolDefinitions.map((tool) => (
          <MobileNavigationLink key={tool.id} to={`/tools/${tool.id}`} label={tool.shortLabel} icon={workflowIcons[tool.id]} />
        ))}
      </nav>

    </div>
  )
}

function RootComponent() {
  return <AppShell><Outlet /></AppShell>
}

export const Route = createRootRoute({ component: RootComponent })
