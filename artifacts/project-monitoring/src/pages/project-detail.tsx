import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetProject, useDeleteProject, getListProjectsQueryKey } from "@workspace/api-client-react";
import { Calendar, CheckSquare, Clock, ArrowLeft, Pencil, Trash2, Plus, User, CheckCircle2, Circle, Tag, Users, MapPin, DollarSign } from "lucide-react";
import { Badge } from "@/components/shared/badge";
import { Modal } from "@/components/shared/modal";
import { ProjectForm } from "@/components/projects/project-form";
import { TaskForm } from "@/components/tasks/task-form";
import { formatDate, formatStatusName, getPriorityColor, getStatusColor, getCategoryLabel } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useUpdateTask, getGetProjectQueryKey } from "@workspace/api-client-react";

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const [, setLocation] = useLocation();
  const projectId = params?.id ? parseInt(params.id, 10) : 0;
  
  const queryClient = useQueryClient();
  const { data: project, isLoading, isError } = useGetProject(projectId);
  const deleteProject = useDeleteProject();
  const updateTask = useUpdateTask();

  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [taskFilter, setTaskFilter] = useState("all");

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded w-24 mb-8" />
        <div className="h-64 bg-card rounded-2xl" />
        <div className="h-96 bg-card rounded-2xl" />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-2xl font-bold text-destructive">Project Not Found</h2>
        <button onClick={() => setLocation("/projects")} className="mt-4 text-primary hover:underline">
          Return to Projects
        </button>
      </div>
    );
  }

  const handleDeleteProject = async () => {
    if (confirm("Are you sure you want to delete this project? This cannot be undone.")) {
      await deleteProject.mutateAsync({ id: projectId });
      queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
      setLocation("/projects");
    }
  };

  const handleToggleTaskStatus = async (task: any) => {
    const newStatus = task.status === "done" ? "todo" : "done";
    await updateTask.mutateAsync({
      projectId,
      taskId: task.id,
      data: { status: newStatus }
    });
    queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
  };

  const filteredTasks = project.tasks.filter(t => taskFilter === "all" || t.status === taskFilter);

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <button 
        onClick={() => setLocation("/projects")}
        className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </button>

      {/* Header Card */}
      <div className="bg-card rounded-3xl p-8 border border-border shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary via-accent to-primary" />
        
        <div className="flex flex-col md:flex-row justify-between items-start gap-6 mb-8">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <Badge className={getStatusColor(project.status)}>
                {formatStatusName(project.status)}
              </Badge>
              <Badge className="bg-muted text-foreground border-transparent uppercase tracking-wider text-[10px]">
                {project.priority} Priority
              </Badge>
            </div>
            <h1 className="text-3xl font-bold font-display text-foreground">{project.name}</h1>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed max-w-3xl">
              {project.description || "No description provided."}
            </p>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={() => setIsEditProjectOpen(true)}
              className="p-2.5 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-xl transition-colors"
              title="Edit Project"
            >
              <Pencil className="w-5 h-5" />
            </button>
            <button 
              onClick={handleDeleteProject}
              className="p-2.5 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white rounded-xl transition-colors"
              title="Delete Project"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-border/50 mb-8">
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Tag className="w-4 h-4" /> Category
            </p>
            <p className="font-semibold text-foreground">{getCategoryLabel(project.category)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Users className="w-4 h-4" /> Client
            </p>
            <p className="font-semibold text-foreground">{project.client || "—"}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <MapPin className="w-4 h-4" /> Location
            </p>
            <p className="font-semibold text-foreground">{project.location || "—"}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4" /> Budget
            </p>
            <p className="font-semibold text-foreground">{project.budget || "—"}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4" /> Start Date
            </p>
            <p className="font-semibold text-foreground">{formatDate(project.startDate)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4" /> Due Date
            </p>
            <p className="font-semibold text-foreground">{formatDate(project.dueDate)}</p>
          </div>
          <div className="col-span-2">
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-2">
              <CheckSquare className="w-4 h-4" /> Overall Progress
            </p>
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-muted rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-primary h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
              <span className="font-bold text-foreground min-w-[3ch]">{project.progress}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tasks Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-2xl font-bold font-display text-foreground">Project Tasks</h2>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              className="px-4 py-2 text-sm bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground flex-1 sm:flex-none appearance-none"
            >
              <option value="all">All Tasks</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <button
              onClick={() => setIsCreateTaskOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-foreground text-background font-semibold rounded-xl hover:bg-foreground/90 transition-colors shrink-0 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          </div>
        </div>

        {filteredTasks.length > 0 ? (
          <div className="grid gap-3">
            {filteredTasks.map((task) => (
              <div 
                key={task.id} 
                className={`bg-card rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-all duration-300 ${
                  task.status === 'done' ? 'opacity-60 border-border/50' : 'border-border hover:shadow-md'
                }`}
              >
                <button 
                  onClick={() => handleToggleTaskStatus(task)}
                  className="shrink-0 text-muted-foreground hover:text-primary transition-colors focus:outline-none"
                >
                  {task.status === 'done' ? (
                    <CheckCircle2 className="w-7 h-7 text-emerald-500" />
                  ) : (
                    <Circle className="w-7 h-7" />
                  )}
                </button>
                
                <div className="flex-1 min-w-0">
                  <h4 className={`font-semibold text-foreground text-lg ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                    {task.title}
                  </h4>
                  {task.description && (
                    <p className="text-muted-foreground text-sm mt-1 line-clamp-1">{task.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0 text-sm">
                  {task.assignee && (
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-secondary rounded-lg text-secondary-foreground font-medium">
                      <User className="w-3.5 h-3.5" />
                      {task.assignee}
                    </div>
                  )}
                  {task.dueDate && (
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-muted rounded-lg text-muted-foreground font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(task.dueDate)}
                    </div>
                  )}
                  <Badge className={getStatusColor(task.status)}>
                    {formatStatusName(task.status)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-card rounded-2xl border border-dashed border-border">
            <CheckSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-bold font-display text-foreground">No tasks found</h3>
            <p className="text-muted-foreground mt-1">Get started by creating a new task.</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={isEditProjectOpen}
        onClose={() => setIsEditProjectOpen(false)}
        title="Edit Project"
      >
        <ProjectForm project={project} onSuccess={() => setIsEditProjectOpen(false)} />
      </Modal>

      <Modal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        title="Create New Task"
      >
        <TaskForm projectId={projectId} onSuccess={() => setIsCreateTaskOpen(false)} />
      </Modal>
    </div>
  );
}
