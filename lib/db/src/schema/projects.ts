import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const projectStatusEnum = pgEnum("project_status", [
  "planning",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
]);

export const priorityEnum = pgEnum("priority", [
  "low",
  "medium",
  "high",
  "critical",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "todo",
  "in_progress",
  "done",
  "cancelled",
]);

export const projectCategoryEnum = pgEnum("project_category", [
  "technology",
  "construction",
  "event",
  "film_media",
  "marketing",
  "research",
  "real_estate",
  "manufacturing",
  "education",
  "other",
]);

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  status: projectStatusEnum("status").notNull().default("planning"),
  priority: priorityEnum("priority").notNull().default("medium"),
  category: projectCategoryEnum("category").notNull().default("other"),
  client: text("client"),
  location: text("location"),
  budget: text("budget"),
  startDate: text("start_date"),
  dueDate: text("due_date"),
  // JSON array of workflow stages: [{id, name, color}]
  workflowStages: text("workflow_stages").notNull().default(
    JSON.stringify([
      { id: "todo", name: "To Do", color: "#6B7280" },
      { id: "in_progress", name: "In Progress", color: "#3B82F6" },
      { id: "review", name: "Review", color: "#F59E0B" },
      { id: "done", name: "Done", color: "#10B981" },
    ])
  ),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const tasksTable = pgTable("tasks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projectsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  status: taskStatusEnum("status").notNull().default("todo"),
  // Custom stage matching one of the project's workflowStages ids
  stage: text("stage").notNull().default("todo"),
  priority: priorityEnum("priority").notNull().default("medium"),
  assignee: text("assignee"),
  dueDate: text("due_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasksTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Project = typeof projectsTable.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Task = typeof tasksTable.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
