import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, projectsTable, tasksTable } from "@workspace/db";
import { z } from "zod";

const router: IRouter = Router();

const CATEGORIES = ["technology", "construction", "event", "film_media", "marketing", "research", "real_estate", "manufacturing", "education", "other"] as const;

function calcProgress(total: number, completed: number): number {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}

async function enrichProject(project: typeof projectsTable.$inferSelect) {
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.projectId, project.id));

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const progress = calcProgress(totalTasks, completedTasks);

  return {
    ...project,
    totalTasks,
    completedTasks,
    progress,
    startDate: project.startDate ?? null,
    dueDate: project.dueDate ?? null,
    description: project.description ?? null,
    client: project.client ?? null,
    location: project.location ?? null,
    budget: project.budget ?? null,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

router.get("/projects", async (req, res) => {
  try {
    const projects = await db.select().from(projectsTable);
    const enriched = await Promise.all(projects.map(enrichProject));
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to list projects");
    res.status(500).json({ error: "Internal server error" });
  }
});

const createProjectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  status: z.enum(["planning", "in_progress", "on_hold", "completed", "cancelled"]).default("planning"),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  category: z.enum(CATEGORIES).default("other"),
  client: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  budget: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

router.post("/projects", async (req, res) => {
  try {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const [created] = await db
      .insert(projectsTable)
      .values({
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        status: parsed.data.status,
        priority: parsed.data.priority,
        category: parsed.data.category,
        client: parsed.data.client ?? null,
        location: parsed.data.location ?? null,
        budget: parsed.data.budget ?? null,
        startDate: parsed.data.startDate ?? null,
        dueDate: parsed.data.dueDate ?? null,
      })
      .returning();

    const enriched = await enrichProject(created);
    res.status(201).json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to create project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid project ID" });
      return;
    }

    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, id));

    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const tasks = await db
      .select()
      .from(tasksTable)
      .where(eq(tasksTable.projectId, id));

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "done").length;
    const progress = calcProgress(totalTasks, completedTasks);

    res.json({
      ...project,
      totalTasks,
      completedTasks,
      progress,
      startDate: project.startDate ?? null,
      dueDate: project.dueDate ?? null,
      description: project.description ?? null,
      client: project.client ?? null,
      location: project.location ?? null,
      budget: project.budget ?? null,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      tasks: tasks.map((t) => ({
        ...t,
        description: t.description ?? null,
        assignee: t.assignee ?? null,
        dueDate: t.dueDate ?? null,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get project");
    res.status(500).json({ error: "Internal server error" });
  }
});

const updateProjectSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(["planning", "in_progress", "on_hold", "completed", "cancelled"]).optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  category: z.enum(CATEGORIES).optional(),
  client: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  budget: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

router.put("/projects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid project ID" });
      return;
    }

    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const updateData: Partial<typeof projectsTable.$inferInsert> = {
      ...parsed.data,
      updatedAt: new Date(),
    };

    const [updated] = await db
      .update(projectsTable)
      .set(updateData)
      .where(eq(projectsTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const enriched = await enrichProject(updated);
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to update project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/projects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid project ID" });
      return;
    }

    const [deleted] = await db
      .delete(projectsTable)
      .where(eq(projectsTable.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete project");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
