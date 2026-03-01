import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { prisma } from "@/lib/prisma";
import { requireActiveSchool } from "@/lib/tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, THead, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function statusBadge(status: string) {
  if (status === "ACTIVE") return <Badge variant="success">Active</Badge>;
  if (status === "PENDING") return <Badge variant="warning">Pending</Badge>;
  return <Badge variant="danger">Disabled</Badge>;
}

export default async function StudentsPage() {
  const { schoolId } = await requireActiveSchool();

  const students = await prisma.student.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" }
  });

  return (
    <PageShell title="Students">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">{students.length} students</div>
        <div className="flex items-center gap-2">
          <Link href="/students/import">
            <Button>Import CSV</Button>
          </Link>
          <Link href="/students/new">
            <Button variant="primary">Add Student</Button>
          </Link>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Student roster</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <tr>
                <TH>Student</TH>
                <TH>Code</TH>
                <TH>Grade</TH>
                <TH>Status</TH>
                <TH>Coach</TH>
                <TH></TH>
              </tr>
            </THead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <TD className="font-medium text-gray-900">{s.name}</TD>
                  <TD className="text-gray-600">{s.studentCode ?? "—"}</TD>
                  <TD>{s.grade}</TD>
                  <TD>{statusBadge(s.status)}</TD>
                  <TD className="text-gray-600">{s.coachName ?? "—"}</TD>
                  <TD className="text-right">
                    <Link className="text-sm font-medium text-blue-700 hover:underline" href={`/students/${s.id}`}>
                      View →
                    </Link>
                  </TD>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <TD colSpan={6} className="text-center text-gray-500">
                    No students yet. Add your first student.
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
