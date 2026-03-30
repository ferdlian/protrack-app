import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { z } from "zod";

const router: IRouter = Router();

const suggestSchema = z.object({
  name: z.string().min(1),
  category: z.string(),
  description: z.string().optional().default(""),
});

const generateTasksSchema = z.object({
  name: z.string().min(1),
  category: z.string(),
  description: z.string().optional().default(""),
  workflowStages: z.array(z.object({ id: z.string(), name: z.string(), color: z.string() })),
});

router.post("/ai/suggest", async (req, res) => {
  try {
    const parsed = suggestSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

    const { name, category, description } = parsed.data;

    const prompt = `You are a project management expert. A user is creating a project with these details:
- Name: "${name}"
- Industry/Category: ${category.replace("_", " ")}
- Description: "${description}"

Generate a tailored project workflow and task suggestions. Return ONLY valid JSON (no markdown, no explanation) in this exact format:
{
  "workflowStages": [
    {"id": "stage_id", "name": "Stage Name", "color": "#HEX"}
  ],
  "suggestedTasks": [
    {"title": "Task title", "stage": "stage_id", "priority": "medium"}
  ],
  "healthTips": ["tip1", "tip2", "tip3"]
}

Rules:
- workflowStages: 3-6 stages that make sense for this industry. Use specific industry terminology (e.g. for construction: Site Survey, Foundation, Structure, MEP, Finishing, Handover). Include id (lowercase_underscore), name, and a hex color.
- suggestedTasks: 6-10 realistic tasks spread across the stages. Priority: low/medium/high/critical.
- healthTips: 3 short, actionable project tips specific to this industry/project type.
- Colors: use varied, meaningful colors. Gray=#6B7280, Blue=#3B82F6, Green=#10B981, Yellow=#F59E0B, Red=#EF4444, Purple=#8B5CF6, Orange=#F97316`;

    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      result = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "AI suggest failed");
    res.status(500).json({ error: "AI suggestion failed" });
  }
});

router.post("/ai/generate-tasks", async (req, res) => {
  try {
    const parsed = generateTasksSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

    const { name, category, description, workflowStages } = parsed.data;
    const stageList = workflowStages.map(s => `- ${s.id}: ${s.name}`).join("\n");

    const prompt = `You are a project management expert. Generate realistic tasks for this project:
- Name: "${name}"
- Industry: ${category.replace("_", " ")}
- Description: "${description}"
- Workflow stages:\n${stageList}

Return ONLY valid JSON (no markdown):
{
  "tasks": [
    {"title": "Task title", "description": "Short description", "stage": "stage_id", "priority": "medium", "assignee": ""}
  ]
}

Generate 8-12 realistic, specific tasks spread across all stages. Priority: low/medium/high/critical. Leave assignee empty.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      result = jsonMatch ? JSON.parse(jsonMatch[0]) : { tasks: [] };
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "AI generate tasks failed");
    res.status(500).json({ error: "AI task generation failed" });
  }
});

router.post("/ai/health-score", async (req, res) => {
  try {
    const schema = z.object({
      projectName: z.string(),
      progress: z.number(),
      totalTasks: z.number(),
      completedTasks: z.number(),
      overdueTasks: z.number(),
      daysUntilDue: z.number().nullable(),
      status: z.string(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

    const d = parsed.data;
    let score = 100;

    if (d.daysUntilDue !== null) {
      if (d.daysUntilDue < 0) score -= 30;
      else if (d.daysUntilDue < 7) score -= 15;
      else if (d.daysUntilDue < 14) score -= 5;
    }

    if (d.totalTasks > 0) {
      const taskRatio = d.completedTasks / d.totalTasks;
      if (d.daysUntilDue !== null && d.daysUntilDue > 0) {
        const expectedRatio = 1 - (d.daysUntilDue / 90);
        if (taskRatio < expectedRatio - 0.2) score -= 20;
      }
    }

    if (d.overdueTasks > 0) score -= Math.min(d.overdueTasks * 5, 25);
    if (d.status === "on_hold") score -= 10;
    if (d.status === "cancelled") score = 0;
    if (d.totalTasks === 0) score -= 10;

    score = Math.max(0, Math.min(100, score));

    let label = "Excellent";
    let color = "#10B981";
    if (score < 40) { label = "At Risk"; color = "#EF4444"; }
    else if (score < 60) { label = "Needs Attention"; color = "#F97316"; }
    else if (score < 80) { label = "On Track"; color = "#F59E0B"; }

    res.json({ score, label, color });
  } catch (err) {
    req.log.error({ err }, "Health score failed");
    res.status(500).json({ error: "Health score calculation failed" });
  }
});

export default router;
