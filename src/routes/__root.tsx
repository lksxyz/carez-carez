import { useEffect, useMemo, useRef, useState, type PropsWithChildren } from "react"
import { createRootRoute, Link, Outlet, useRouterState } from "@tanstack/react-router"
import {
  FirstAidKit,
  FolderOpen,
  Heartbeat,
  House,
  List,
  ListChecks,
  Notebook,
  ShieldCheck,
  X,
} from "@phosphor-icons/react"

import { toolDefinitions, toolsById, type ToolId } from "@/domain/tools"
import { cn } from "@/lib/utils"
import { isFirebaseConfigured } from "@/lib/hybrid-ai"

const groups = [
  { name: "Recovery", icon: Heartbeat },
  { name: "Documents", icon: FolderOpen },
  { name: "Health record", icon: Notebook },
] as const

function NavigationLink({
  to,
  label,
  icon: Icon,
}: {
  to: string
  label: string
  icon: typeof House
}) {
  return (
    <Link
      to={to}
      className="nav-link"
      activeProps={{ "aria-current": "page", className: "nav-link nav-link-active" }}
    >
      <Icon aria-hidden="true" weight="regular" />
      <span>{label}</span>
    </Link>
  )
}

function AppShell({ children }: PropsWithChildren) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const currentId = pathname.startsWith("/tools/") ? pathname.split("/").at(-1) as ToolId : null
  const currentTool = currentId ? toolsById[currentId] : null
  const [apiStatus, setApiStatus] = useState<"checking" | "connected" | "local">("checking")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/workspace", { signal: controller.signal })
      .then((response) => setApiStatus(response.ok ? "connected" : "local"))
      .catch(() => setApiStatus("local"))
    return () => controller.abort()
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileMenuOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      setMobileMenuOpen(false)
      mobileMenuButtonRef.current?.focus()
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [mobileMenuOpen])

  const groupedTools = useMemo(
    () => groups.map((group) => ({ ...group, tools: toolDefinitions.filter((tool) => tool.group === group.name) })),
    [],
  )

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to workspace</a>
      <aside className="desktop-nav" aria-label="Primary navigation">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true"><FirstAidKit weight="fill" /></span>
          <div><strong>Carez Care</strong><span>Patient workspace</span></div>
        </div>
        <NavigationLink to="/" label="All services" icon={House} />
        {groupedTools.map(({ name, tools }) => (
          <section className="nav-group" key={name}>
            <h2>{name}</h2>
            {tools.map((tool) => (
              <NavigationLink key={tool.id} to={`/tools/${tool.id}`} label={tool.shortLabel} icon={name === "Recovery" ? ListChecks : name === "Documents" ? FolderOpen : Notebook} />
            ))}
          </section>
        ))}
        <div className="privacy-note">
          <ShieldCheck aria-hidden="true" weight="fill" />
          <div><strong>AI processing</strong><span>Review every generated result</span></div>
        </div>
      </aside>

      <div className="workspace-frame">
        <header className="topbar">
          <button ref={mobileMenuButtonRef} type="button" className="mobile-menu-trigger" aria-label="Open navigation" aria-expanded={mobileMenuOpen} aria-controls="mobile-tool-menu" onClick={() => setMobileMenuOpen(true)}><List aria-hidden="true" /></button>
          <div>
            <span className="mobile-brand">Carez Care</span>
            <strong>{currentTool?.label ?? "All services"}</strong>
          </div>
          <div className="system-status" aria-label="System status">
            <span className={cn("status-dot", apiStatus === "connected" && "status-connected")} aria-hidden="true" />
            <span>{apiStatus === "checking" ? "Checking storage" : apiStatus === "connected" ? "Cloudflare connected" : "Browser storage"}</span>
            <span className="status-divider" aria-hidden="true" />
            <span>{isFirebaseConfigured ? "Hybrid AI ready" : "AI configuration required"}</span>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>{children}</main>
      </div>

      <button className="mobile-menu-scrim" type="button" aria-label="Close navigation" data-open={mobileMenuOpen} tabIndex={mobileMenuOpen ? 0 : -1} onClick={() => { setMobileMenuOpen(false); mobileMenuButtonRef.current?.focus() }} />
      <aside id="mobile-tool-menu" className="mobile-tool-menu" aria-label="All services" aria-hidden={!mobileMenuOpen} data-open={mobileMenuOpen} inert={!mobileMenuOpen}>
        <div className="mobile-tool-menu-heading"><strong>Services</strong><button type="button" aria-label="Close navigation" onClick={() => { setMobileMenuOpen(false); mobileMenuButtonRef.current?.focus() }}><X aria-hidden="true" /></button></div>
        <nav>
          <NavigationLink to="/" label="All services" icon={House} />
          {groupedTools.map(({ name, tools }) => (
            <section key={name}>
              <h2>{name}</h2>
              {tools.map((tool) => <NavigationLink key={tool.id} to={`/tools/${tool.id}`} label={tool.label} icon={name === "Recovery" ? ListChecks : name === "Documents" ? FolderOpen : Notebook} />)}
            </section>
          ))}
        </nav>
      </aside>
    </div>
  )
}

function RootComponent() {
  return <AppShell><Outlet /></AppShell>
}

export const Route = createRootRoute({ component: RootComponent })
