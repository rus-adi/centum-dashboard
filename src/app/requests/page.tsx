import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { prisma } from "@/lib/prisma";
import { requireActiveSchool } from "@/lib/tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, THead, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

function statusBadge(status: string) {
  if (status === "COMPLETED") return <Badge variant="success">Completed</Badge>;
  if (status === "IN_PROGRESS") return <Badge variant="info">In progress</Badge>;
  return <Badge variant="warning">Submitted</Badge>;
}

function decisionBadge(decision: string) {
  if (decision === "APPROVED") return <Badge variant="success">Approved</Badge>;
  if (decision === "DENIED") return <Badge variant="danger">Denied</Badge>;
  return <Badge variant="neutral">Pending</Badge>;
}

export default async function RequestsPage() {
  const { schoolId } = await requireActiveSchool();

  const requests = await prisma.request.findMany({
    where: { schoolId },
    include: { assignedTo: true, submittedBy: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <PageShell title="Requests">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">{requests.length} requests</div>
        <Link href="/requests/new">
          <Button variant="primary">New Request</Button>
        </Link>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Request queue</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <tr>
                <TH>Type</TH>
                <TH>Kind</TH>
                <TH>Status</TH>
                <TH>Decision</TH>
                <TH>Assigned</TH>
                <TH>Created</TH>
                <TH></TH>
              </tr>
            </THead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <TD className="font-medium text-gray-900">{r.type}</TD>
                  <TD className="text-gray-600">{r.kind}</TD>
                  <TD>{statusBadge(r.status)}</TD>
                  <TD>{decisionBadge(r.decision)}</TD>
                  <TD className="text-gray-600">{r.assignedTo?.name ?? "—"}</TD>
                  <TD className="text-gray-600">{formatDate(r.createdAt)}</TD>
                  <TD className="text-right">
                    <Link className="text-sm font-medium text-blue-700 hover:underline" href={`/requests/${r.id}`}>
                      View →
                    </Link>
                  </TD>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <TD colSpan={7} className="text-center text-gray-500">
                    No requests yet.
                  </TD>
                </tr>
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </PageShell>
  );
}
