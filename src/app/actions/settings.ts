"use server";

import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { requireActiveSchool } from "@/lib/tenant";
import { requireRole } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schoolSchema = z.object({
  name: z.string().min(1),
  city: z.string().min(1),
  timezone: z.string().min(1)
});

export async function updateSchool(formData: FormData) {
  const session = await requireRole(["ADMIN", "SUPER_ADMIN"]);
  const { schoolId } = await requireActiveSchool();

  const data = schoolSchema.parse({
    name: String(formData.get("name") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    timezone: String(formData.get("timezone") ?? "").trim()
  });

  const updated = await prisma.school.update({
    where: { id: schoolId },
    data
  });

  await auditLog({
    schoolId,
    actorId: session.user.id,
    action: "school.update",
    entityType: "School",
    entityId: updated.id,
    metadata: { name: updated.name, city: updated.city, timezone: updated.timezone }
  });

  revalidatePath("/settings");
  redirect("/settings?success=School updated");
}

export async function setUserActive(formData: FormData) {
  const session = await requireRole(["ADMIN", "SUPER_ADMIN"]);
  const { schoolId } = await requireActiveSchool();

  const userId = String(formData.get("userId") ?? "");
  const active = String(formData.get("active") ?? "true") === "true";

  if (!userId) redirect("/settings?error=Missing user");

  if (userId === session.user.id) redirect("/settings?error=You cannot deactivate your own account");

  const user = await prisma.user.findFirst({ where: { id: userId, schoolId } });
  if (!user) redirect("/settings?error=User not found");

  await prisma.user.update({ where: { id: user.id }, data: { active } });

  await auditLog({
    schoolId,
    actorId: session.user.id,
    action: active ? "user.activate" : "user.deactivate",
    entityType: "User",
    entityId: user.id,
    metadata: { email: user.email, role: user.role }
  });

  revalidatePath("/settings");
  redirect(`/settings?success=${encodeURIComponent(active ? "User activated" : "User deactivated")}`);
}

export async function setUserRole(formData: FormData) {
  const session = await requireRole(["ADMIN", "SUPER_ADMIN"]);
  const { schoolId } = await requireActiveSchool();

  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "STAFF") as any;

  if (!userId) redirect("/settings?error=Missing user");
  const user = await prisma.user.findFirst({ where: { id: userId, schoolId } });
  if (!user) redirect("/settings?error=User not found");

  await prisma.user.update({ where: { id: user.id }, data: { role } });

  await auditLog({
    schoolId,
    actorId: session.user.id,
    action: "user.set_role",
    entityType: "User",
    entityId: user.id,
    metadata: { email: user.email, role }
  });

  revalidatePath("/settings");
  redirect("/settings?success=Role updated");
}

export async function deleteUser(formData: FormData) {
  const session = await requireRole(["ADMIN", "SUPER_ADMIN"]);
  const { schoolId } = await requireActiveSchool();

  const userId = String(formData.get("userId") ?? "");
  if (!userId) redirect("/settings?error=Missing user");
  if (userId === session.user.id) redirect("/settings?error=You cannot delete your own account");

  const user = await prisma.user.findFirst({ where: { id: userId, schoolId } });
  if (!user) redirect("/settings?error=User not found");

  await prisma.user.delete({ where: { id: user.id } });

  await auditLog({
    schoolId,
    actorId: session.user.id,
    action: "user.delete",
    entityType: "User",
    entityId: user.id,
    metadata: { email: user.email, role: user.role }
  });

  revalidatePath("/settings");
  redirect("/settings?success=User deleted");
}
