/* eslint-disable no-console */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function ensureSchool({ name, city }) {
  const existing = await prisma.school.findFirst({ where: { name } });
  if (existing) return existing;
  return prisma.school.create({ data: { name, city, timezone: "Asia/Jakarta" } });
}

async function upsertTool(t) {
  return prisma.tool.upsert({
    where: { key: t.key },
    update: { name: t.name, description: t.description },
    create: t
  });
}

async function main() {
  // Schools
  const jakarta = await ensureSchool({ name: "Centum Jakarta", city: "Jakarta" });
  const bandung = await ensureSchool({ name: "Centum Bandung Partner", city: "Bandung" });

  // Tools
  const tools = [
    { key: "google_workspace", name: "Google Workspace", description: "Core apps for students and staff (Docs, Drive, Classroom)" },
    { key: "gemini_edu", name: "Gemini Education", description: "AI study assistant for students in a safe, school-governed environment" },
    { key: "ai_study_companion", name: "AI Study Companion", description: "AI tool assisting students with learning and practice" },
    { key: "ai_project_agent", name: "AI Project Agent", description: "AI agent for guiding and mentoring students in projects" }
  ];
  for (const t of tools) await upsertTool(t);

  const allTools = await prisma.tool.findMany();

  async function ensureSchoolTools(schoolId) {
    for (const t of allTools) {
      await prisma.schoolTool.upsert({
        where: { schoolId_toolId: { schoolId, toolId: t.id } },
        update: {},
        create: {
          schoolId,
          toolId: t.id,
          enabled: t.key !== "ai_project_agent",
          eligible: t.key === "ai_study_companion" ? "Grades 8–12" : "Grades 7–12"
        }
      });
    }
  }

  await ensureSchoolTools(jakarta.id);
  await ensureSchoolTools(bandung.id);

  // Training modules
  const modules = [
    { key: "ai_foundations", title: "AI Classroom Foundations", description: "Run AI-integrated learning blocks safely and consistently.", totalLessons: 5 },
    { key: "academic_integrity", title: "Academic Integrity in the AI Era", description: "Ethics, assessments, and AI policy enforcement.", totalLessons: 5 },
    { key: "project_coaching", title: "Project Coaching System", description: "Coach-led execution that builds accountability.", totalLessons: 4 }
  ];

  for (const m of modules) {
    await prisma.trainingModule.upsert({
      where: { key: m.key },
      update: { title: m.title, description: m.description, totalLessons: m.totalLessons },
      create: m
    });
  }

  // Bump integrity version to show "Update Required"
  const integrity = await prisma.trainingModule.findUnique({ where: { key: "academic_integrity" } });
  if (integrity && integrity.currentVersion < 2) {
    await prisma.trainingModule.update({ where: { id: integrity.id }, data: { currentVersion: 2 } });
  }
  const integrity2 = await prisma.trainingModule.findUnique({ where: { key: "academic_integrity" } });

  // Users (hashed password "password")
  const hash = await bcrypt.hash("password", 10);

  // SUPER_ADMIN (no schoolId)
  await prisma.user.upsert({
    where: { email: "hq@centum.id" },
    update: { name: "Centum HQ", role: "SUPER_ADMIN", active: true },
    create: { email: "hq@centum.id", name: "Centum HQ", role: "SUPER_ADMIN", active: true, password: hash }
  });

  // Jakarta users
  await prisma.user.upsert({
    where: { email: "admin@centum.id" },
    update: { name: "Admin", role: "ADMIN", active: true, schoolId: jakarta.id },
    create: { email: "admin@centum.id", name: "Admin", role: "ADMIN", active: true, schoolId: jakarta.id, password: hash }
  });

  await prisma.user.upsert({
    where: { email: "staff@centum.id" },
    update: { name: "Staff", role: "STAFF", active: true, schoolId: jakarta.id },
    create: { email: "staff@centum.id", name: "Staff", role: "STAFF", active: true, schoolId: jakarta.id, password: hash }
  });

  await prisma.user.upsert({
    where: { email: "it@centum.id" },
    update: { name: "IT Support", role: "IT", active: true, schoolId: jakarta.id },
    create: { email: "it@centum.id", name: "IT Support", role: "IT", active: true, schoolId: jakarta.id, password: hash }
  });

  // Bandung admin
  await prisma.user.upsert({
    where: { email: "bandung.admin@centum.id" },
    update: { name: "Bandung Admin", role: "ADMIN", active: true, schoolId: bandung.id },
    create: { email: "bandung.admin@centum.id", name: "Bandung Admin", role: "ADMIN", active: true, schoolId: bandung.id, password: hash }
  });

  const staff = await prisma.user.findUnique({ where: { email: "staff@centum.id" } });
  const it = await prisma.user.findUnique({ where: { email: "it@centum.id" } });

  // Seed a completion for staff on old integrity version 1
  if (staff && integrity2) {
    await prisma.trainingCompletion.upsert({
      where: { userId_moduleId_version: { userId: staff.id, moduleId: integrity2.id, version: 1 } },
      update: {},
      create: { userId: staff.id, moduleId: integrity2.id, version: 1 }
    });
  }

  // Students (Jakarta)
  const sCount = await prisma.student.count({ where: { schoolId: jakarta.id } });
  if (sCount === 0) {
    const students = [
      { studentCode: "JKT-0001", name: "Sophia Tan", grade: 8, status: "ACTIVE", coachName: "Dewi" },
      { studentCode: "JKT-0002", name: "Alif Jaya", grade: 9, status: "ACTIVE", coachName: "Budi" },
      { studentCode: "JKT-0003", name: "Nadine Putri", grade: 10, status: "PENDING", coachName: "Coach Dewi" },
      { studentCode: "JKT-0004", name: "Faisal Halim", grade: 11, status: "PENDING", coachName: "Coach Budi" },
      { studentCode: "JKT-0005", name: "Aditya Harsa", grade: 11, status: "DISABLED", coachName: null }
    ];
    for (const s of students) {
      await prisma.student.create({ data: { schoolId: jakarta.id, ...s } });
    }
  }

  // Requests (Jakarta)
  const reqCount = await prisma.request.count({ where: { schoolId: jakarta.id } });
  if (reqCount === 0) {
    const projectTool = await prisma.tool.findUnique({ where: { key: "ai_project_agent" } });
    const targetStudent = await prisma.student.findFirst({ where: { schoolId: jakarta.id, studentCode: "JKT-0003" } });

    const r1 = await prisma.request.create({
      data: {
        schoolId: jakarta.id,
        kind: "GENERAL",
        type: "New Student Provisioning",
        description: "Provision email accounts for newly enrolled students.",
        status: "SUBMITTED",
        submittedById: staff?.id
      }
    });
    await prisma.requestEvent.create({
      data: {
        requestId: r1.id,
        actorId: staff?.id,
        type: "request.created",
        message: "Request submitted."
      }
    });

    // Tool enablement request
    const r2 = await prisma.request.create({
      data: {
        schoolId: jakarta.id,
        kind: "TOOL_ENABLE",
        type: "Enable AI Project Agent",
        description: "Request enabling AI Project Agent for project-based learning.",
        status: "IN_PROGRESS",
        submittedById: staff?.id,
        assignedToId: it?.id,
        toolId: projectTool?.id ?? null,
        desiredSchoolToolEnabled: true
      }
    });
    await prisma.requestEvent.createMany({
      data: [
        { requestId: r2.id, actorId: staff?.id, type: "request.created", message: "Tool enablement request submitted." },
        { requestId: r2.id, actorId: it?.id, type: "request.assigned", message: "Assigned to IT Support." }
      ].filter(Boolean)
    });

    // Student tool access request
    const r3 = await prisma.request.create({
      data: {
        schoolId: jakarta.id,
        kind: "STUDENT_TOOL_ACCESS",
        type: "Enable AI Study Companion for Nadine Putri",
        description: "Enable access for student JKT-0003.",
        status: "SUBMITTED",
        submittedById: staff?.id,
        toolId: (await prisma.tool.findUnique({ where: { key: "ai_study_companion" } }))?.id ?? null,
        studentId: targetStudent?.id ?? null,
        desiredStudentToolEnabled: true
      }
    });
    await prisma.requestEvent.create({
      data: { requestId: r3.id, actorId: staff?.id, type: "request.created", message: "Student tool access request submitted." }
    });
  }

  // Tickets (Jakarta)
  const ticketCount = await prisma.ticket.count({ where: { schoolId: jakarta.id } });
  if (ticketCount === 0) {
    const t1 = await prisma.ticket.create({
      data: {
        schoolId: jakarta.id,
        category: "Tool Access",
        subject: "Request AI Study Companion",
        description: "Please enable the tool for Grade 8 cohort.",
        submittedById: staff?.id,
        assignedToId: it?.id,
        status: "OPEN"
      }
    });
    await prisma.ticketEvent.createMany({
      data: [
        { ticketId: t1.id, actorId: staff?.id, type: "ticket.created", message: "Ticket submitted." },
        { ticketId: t1.id, actorId: it?.id, type: "ticket.assigned", message: "Assigned to IT Support." }
      ].filter(Boolean)
    });

    const t2 = await prisma.ticket.create({
      data: {
        schoolId: jakarta.id,
        category: "Policy",
        subject: "Integrity clarification",
        description: "What changed in the updated policy for take-home work?",
        submittedById: staff?.id,
        status: "IN_PROGRESS"
      }
    });
    await prisma.ticketEvent.create({
      data: { ticketId: t2.id, actorId: staff?.id, type: "ticket.created", message: "Ticket submitted." }
    });
  }

  // Updates (Jakarta)
  const updCount = await prisma.updatePost.count({ where: { schoolId: jakarta.id } });
  if (updCount === 0) {
    await prisma.updatePost.createMany({
      data: [
        {
          schoolId: jakarta.id,
          month: "February 2026",
          title: "Policy Refresh: Academic Integrity",
          body: "Updated academic integrity rules. Staff must re-complete the integrity training module.",
          requiresTraining: true,
          trainingModuleId: integrity2?.id ?? null,
          newTrainingVersion: integrity2?.currentVersion ?? null
        },
        {
          schoolId: jakarta.id,
          month: "January 2026",
          title: "Gemini Integration Update",
          body: "Enhanced capabilities added for deeper AI support.",
          requiresTraining: false
        }
      ]
    });
  }

  console.log("✅ Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
