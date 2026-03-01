import { PageShell } from "@/components/layout/page-shell";
import { prisma } from "@/lib/prisma";
import { requireActiveSchool } from "@/lib/tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { directToggleSchoolTool, requestSchoolToolChange } from "@/app/actions/tools";
import { canManageToolsDirect } from "@/lib/rbac";

export default async function ToolsPage() {
  const { session, schoolId } = await requireActiveSchool();
  const role = session.user.role as any;
  const canDirect = canManageToolsDirect(role);

  const tools = await prisma.schoolTool.findMany({
    where: { schoolId },
    include: { tool: true },
    orderBy: { tool: { name: "asc" } }
  });

  return (
    <PageShell title="Tools">
      <Card>
        <CardHeader>
          <CardTitle>Tool Access & Provisioning</CardTitle>
          <p className="mt-2 text-sm text-gray-600">
            Manage which tools are enabled at the school level. If you cannot directly change a tool, submit a request.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {tools.map((st) => (
              <div key={st.id} className="rounded-lg border border-[var(--border)] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-gray-900">{st.tool.name}</div>
                      {st.enabled ? <Badge variant="success">Enabled</Badge> : <Badge variant="danger">Disabled</Badge>}
                    </div>
                    <div className="mt-1 text-sm text-gray-600">{st.tool.description}</div>
                    <div className="mt-2 text-xs text-gray-500">Eligible: {st.eligible}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <form action={canDirect ? directToggleSchoolTool : requestSchoolToolChange}>
                      <input type="hidden" name="toolId" value={st.toolId} />
                      <input type="hidden" name="enabled" value={st.enabled ? "false" : "true"} />
                      <Button variant={st.enabled ? "secondary" : "primary"} type="submit">
                        {st.enabled ? (canDirect ? "Disable" : "Request disable") : (canDirect ? "Enable" : "Request enable")}
                      </Button>
                    </form>
                  </div>
                </div>
              </div>
            ))}

            {tools.length === 0 && <div className="text-sm text-gray-500">No tools configured.</div>}
          </div>

          <div className="mt-6 rounded-lg border border-[var(--border)] bg-gray-50 px-4 py-3 text-sm text-gray-700">
            <div className="font-medium">Usage logs (placeholder)</div>
            <div className="mt-1 text-xs text-gray-600">
              The database includes a <span className="font-mono">ToolUsageLog</span> model for future integrations (Google / Gemini / LMS telemetry).
            </div>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
