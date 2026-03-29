import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateProject, useUpdateProject, getListProjectsQueryKey, getGetProjectQueryKey } from "@workspace/api-client-react";
import type { Project, CreateProjectRequest, UpdateProjectRequest } from "@workspace/api-client-react";

const schema = z.object({
  name: z.string().min(1, "Project name is required"),
  description: z.string().nullable(),
  category: z.enum(["technology", "construction", "event", "film_media", "marketing", "research", "real_estate", "manufacturing", "education", "other"]),
  client: z.string().nullable(),
  location: z.string().nullable(),
  budget: z.string().nullable(),
  status: z.enum(["planning", "in_progress", "on_hold", "completed", "cancelled"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  startDate: z.string().nullable(),
  dueDate: z.string().nullable(),
});

type FormData = z.infer<typeof schema>;

interface ProjectFormProps {
  project?: Project;
  onSuccess: () => void;
}

export function ProjectForm({ project, onSuccess }: ProjectFormProps) {
  const queryClient = useQueryClient();
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();
  
  const isEditing = !!project;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: project?.name || "",
      description: project?.description || "",
      category: project?.category || "other",
      client: project?.client || "",
      location: project?.location || "",
      budget: project?.budget || "",
      status: project?.status || "planning",
      priority: project?.priority || "medium",
      startDate: project?.startDate ? project.startDate.split('T')[0] : "",
      dueDate: project?.dueDate ? project.dueDate.split('T')[0] : "",
    }
  });

  const onSubmit = async (data: FormData) => {
    try {
      // Ensure empty strings are treated as null for dates
      const payload = {
        ...data,
        startDate: data.startDate || null,
        dueDate: data.dueDate || null,
      };

      if (isEditing && project) {
        await updateMutation.mutateAsync({ 
          id: project.id, 
          data: payload as UpdateProjectRequest 
        });
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(project.id) });
      } else {
        await createMutation.mutateAsync({ 
          data: payload as CreateProjectRequest 
        });
      }
      
      // Invalidate list
      queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
      onSuccess();
    } catch (error) {
      console.error("Failed to save project", error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <label className="block text-sm font-semibold text-foreground mb-1.5">Project Name</label>
        <input
          {...register("name")}
          className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
          placeholder="e.g. Website Redesign"
        />
        {errors.name && <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1.5">Description</label>
        <textarea
          {...register("description")}
          rows={3}
          className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground resize-none"
          placeholder="Brief description of the project..."
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1.5">Category</label>
        <select
          {...register("category")}
          className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground appearance-none"
        >
          <option value="technology">Technology</option>
          <option value="construction">Construction</option>
          <option value="event">Event Management</option>
          <option value="film_media">Film & Media</option>
          <option value="marketing">Marketing</option>
          <option value="research">Research & Development</option>
          <option value="real_estate">Real Estate</option>
          <option value="manufacturing">Manufacturing</option>
          <option value="education">Education</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Client <span className="text-muted-foreground font-normal">(Optional)</span></label>
          <input
            {...register("client")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
            placeholder="e.g. PT Maju Bersama, John Doe"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Location <span className="text-muted-foreground font-normal">(Optional)</span></label>
          <input
            {...register("location")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
            placeholder="e.g. Jakarta, Surabaya, Bali"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1.5">Budget <span className="text-muted-foreground font-normal">(Optional)</span></label>
        <input
          {...register("budget")}
          className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
          placeholder="e.g. Rp 500.000.000 / $50,000"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1.5">Status</label>
          <select
            {...register("status")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground appearance-none"
          >
            <option value="planning">Planning</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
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
          <label className="block text-sm font-semibold text-foreground mb-1.5">Start Date</label>
          <input
            type="date"
            {...register("startDate")}
            className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-foreground"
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
          {isSubmitting ? "Saving..." : isEditing ? "Update Project" : "Create Project"}
        </button>
      </div>
    </form>
  );
}
