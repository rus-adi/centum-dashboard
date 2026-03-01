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
  return <Badge variant="warning">Open</Badge>;
}

export default async function SupportPage() {
  const { schoolId } = await requireActiveSchool();

  const tickets = await prisma.ticket.findMany({
    where: { schoolId },
    include: { assignedTo: true, submittedBy: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <PageShell title="Support">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">{tickets.length} tickets</div>
        <Link href="/support/new">
          <Button variant="primary">New Ticket</Button>
        </Link>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Support tickets</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <tr>
                <TH>Subject</TH>
                <TH>Category</TH>
                <TH>Status</TH>
                <TH>Assigned</TH>
                <TH>Created</TH>
                <TH></TH>
              </tr>
            </THead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <TD className="font-medium text-gray-900">{t.subject}</TD>
                  <TD className="text-gray-600">{t.category}</TD>
                  <TD>{statusBadge(t.status)}</TD>
                  <TD className="text-gray-600">{t.assignedTo?.name ?? "—"}</TD>
                  <TD className="text-gray-600">{formatDate(t.createdAt)}</TD>
                  <TD className="text-right">
                    <Link className="text-sm font-medium text-blue-700 hover:underline" href={`/support/${t.id}`}>
                      View →
                    </Link>
                  </TD>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr>
                  <TD colSpan={6} className="text-center text-gray-500">
                    No tickets yet.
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
