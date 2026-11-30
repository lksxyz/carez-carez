import { createRoute, Navigate, useParams } from "@tanstack/react-router"

import { ToolWorkspace } from "@/components/tool-workspace"
import { recordKindsByRouteSegment } from "@/domain/tools"
import { Route as rootRoute } from "@/routes/__root"

function ExplainRecordRoute() {
  const { recordKind: routeSegment } = useParams({ strict: false }) as { recordKind: string }
  const recordKind = recordKindsByRouteSegment[routeSegment]
  if (!recordKind) return <Navigate to="/tools/$toolId" params={{ toolId: "explain" }} replace />
  return <ToolWorkspace toolId="explain" fixedRecordKind={recordKind} />
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/tools/explain/$recordKind",
  component: ExplainRecordRoute,
})
