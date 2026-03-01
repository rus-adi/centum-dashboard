"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { activeSchoolCookieName } from "@/lib/tenant";
import { auditLog } from "@/lib/audit";

export async function setActiveSchool(formData: FormData) {
  const session = await requireRole(["SUPER_ADMIN"]);
  const schoolId = String(formData.get("schoolId") ?? "");

  if (!schoolId) redirect("/settings?error=Missing school");

  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  if (!school) redirect("/settings?error=School not found");

  cookies().set(activeSchoolCookieName(), schoolId, { httpOnly: true, sameSite: "lax", path: "/" });

  await auditLog({
    schoolId,
    actorId: session.user.id,
    action: "school.switch_context",
    entityType: "School",
    entityId: schoolId
  });

  redirect("/dashboard?success=School context updated");
}

export async function createSchool(formData: FormData) {
  const session = await requireRole(["SUPER_ADMIN"]);
  const name = String(formData.get("name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "Asia/Jakarta").trim();

  if (!name || !city) redirect("/settings?error=Name and city are required");

  const school = await prisma.school.create({ data: { name, city, timezone } });

  await auditLog({
    schoolId: school.id,
    actorId: session.user.id,
    action: "school.create",
    entityType: "School",
    entityId: school.id,
    metadata: { name, city, timezone }
  });

  redirect("/settings?success=School created");
}
