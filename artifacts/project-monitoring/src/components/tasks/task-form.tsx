import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateTask, useUpdateTask, getListTasksQueryKey, getGetProjectQueryKey } from "@workspace/api-client-react";
import type { Task, CreateTaskRequest, UpdateTaskRequest } from "@workspace/api-client-react";

const schema = z.object({
  title: z.string().min(1, "Task title is required"),
  description: z.string().nullable(),
  status: z.enum(["todo", "in_progress", "done", "cancelled"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  assignee: z.string().nullable(),
  dueDate: z.string().nullable(),
});

type FormData = z.infer<typeof schema>;

interface TaskFormProps {
  projectId: number;
  task?: Task;
  onSuccess: () => void;
}

export function TaskForm({ projectId, task, onSuccess }: TaskFormProps) {
  const queryClient = useQueryClient();
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  
  const isEditing = !!task;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title || "",
      description: task?.description || "",
      status: task?.status || "todo",
      priority: task?.priority || "medium",
      assignee: task?.assignee || "",
      dueDate: task?.dueDate ? task.dueDate.split('T')[0] : "",
    }
  });

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        assignee: data.assignee || null,
        dueDate: data.dueDate || null,
      };

      if (isEditing && task) {
        await updateMutation.mutateAsync({ 
          projectId, 
          taskId: task.id, 
          data: payload as UpdateTaskRequest 
        });
      } else {
        await createMutation.mutateAsync({ 
          projectId, 
          data: payload as CreateTaskRequest 
        });
      }
      
      queryClient.invalidateQueries({ queryKey: getListTasksQueryKey(projectId) });
      queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) }); // Invalidate project to update progress stats
      onSuccess();
    } catch (error) {
      console.error("Failed to save task", error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <label className="block text-sm font-semibold text-foreground mb-1.5">Task Title</label>
        <input
          {...register("title")}
          className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
          placeholder="e.g. Design wireframes"
        />
        {errors.title && <p className="mt-1 text-sm text-destructive">{errors.title.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1.5">Description</label>
        <textarea
          {...register("description")}
          rows={3}
          className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground resize-none"
          placeholder="Task details..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Status</label>
          <select
            {...register("status")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground appearance-none"
          >
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Priority</label>
          <select
            {...register("priority")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground appearance-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Assignee</label>
          <input
            {...register("assignee")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
            placeholder="John Doe"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Due Date</label>
          <input
            type="date"
            {...register("dueDate")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
          />
        </div>
      </div>

      <div className="pt-4 flex justify-end gap-3">
        <button
          type="button"
          onClick={onSuccess}
          className="px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted rounded-xl transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Saving..." : isEditing ? "Update Task" : "Create Task"}
        </button>
      </div>
    </form>
  );
}
