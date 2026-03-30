import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetProject, useDeleteProject, getListProjectsQueryKey, getGetProjectQueryKey } from "@workspace/api-client-react";
import type { ProjectWithTasks } from "@workspace/api-client-react";
import { Calendar, CheckSquare, Clock, ArrowLeft, Pencil, Trash2, Tag, Users, MapPin, DollarSign, ChevronRight, Activity } from "lucide-react";
import { Badge } from "@/components/shared/badge";
import { Modal } from "@/components/shared/modal";
import { ProjectForm } from "@/components/projects/project-form";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import { formatDate, formatStatusName, getStatusColor, getCategoryLabel } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

function calcHealthScore(project: ProjectWithTasks): { score: number; label: string; color: string } {
  let score = 100;
  const now = new Date();
  
  // Check deadline
  if (project.dueDate) {
    const due = new Date(project.dueDate);
    const daysLeft = Math.floor((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) score -= 30;
    else if (daysLeft < 7) score -= 15;
    else if (daysLeft < 14) score -= 5;
    
    // Check progress vs time elapsed
    if (project.startDate) {
      const start = new Date(project.startDate);
      const totalDays = Math.floor((due.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      const elapsedDays = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      if (totalDays > 0) {
        const expectedProgress = Math.min(100, (elapsedDays / totalDays) * 100);
        if (project.progress < expectedProgress - 20) score -= 15;
      }
    }
  }
  
  // Check overdue tasks
  const overdueTasks = (project.tasks || []).filter(t => {
    const lastStageId = project.workflowStages[project.workflowStages.length - 1]?.id;
    return t.dueDate && new Date(t.dueDate) < now && t.stage !== lastStageId;
  }).length;
  score -= Math.min(overdueTasks * 5, 25);
  
  if (project.status === 'on_hold') score -= 10;
  if (project.totalTasks === 0) score -= 10;
  
  score = Math.max(0, Math.min(100, score));
  
  if (score >= 80) return { score, label: 'Excellent', color: '#10B981' };
  if (score >= 60) return { score, label: 'On Track', color: '#F59E0B' };
  if (score >= 40) return { score, label: 'Needs Attention', color: '#F97316' };
  return { score, label: 'At Risk', color: '#EF4444' };
}

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const [, setLocation] = useLocation();
  const projectId = params?.id ? parseInt(params.id, 10) : 0;
  
  const queryClient = useQueryClient();
  const { data: project, isLoading, isError } = useGetProject(projectId);
  const deleteProject = useDeleteProject();

  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-6 animate-pulse">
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

  const stages = project.workflowStages || [];
  const health = calcHealthScore(project);

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-8">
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
        
        <div className="flex flex-col xl:flex-row justify-between items-start gap-6 mb-8">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <Badge className={getStatusColor(project.status)}>
                {formatStatusName(project.status)}
              </Badge>
              <Badge className="bg-muted text-foreground border-transparent uppercase tracking-wider text-[10px]">
                {project.priority} Priority
              </Badge>
            </div>
            <h1 className="text-4xl font-bold font-display text-foreground tracking-tight">{project.name}</h1>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed max-w-4xl">
              {project.description || "No description provided."}
            </p>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={() => setIsEditProjectOpen(true)}
              className="p-3 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-xl transition-colors shadow-sm"
              title="Edit Project"
            >
              <Pencil className="w-5 h-5" />
            </button>
            <button 
              onClick={handleDeleteProject}
              className="p-3 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white rounded-xl transition-colors shadow-sm"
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
            <p className="font-semibold text-foreground text-lg">{getCategoryLabel(project.category)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Users className="w-4 h-4" /> Client
            </p>
            <p className="font-semibold text-foreground text-lg">{project.client || "—"}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <MapPin className="w-4 h-4" /> Location
            </p>
            <p className="font-semibold text-foreground text-lg">{project.location || "—"}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4" /> Budget
            </p>
            <p className="font-semibold text-foreground text-lg">{project.budget || "—"}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4" /> Start Date
            </p>
            <p className="font-semibold text-foreground text-lg">{formatDate(project.startDate)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4" /> Due Date
            </p>
            <p className="font-semibold text-foreground text-lg">{formatDate(project.dueDate)}</p>
          </div>
          <div className="col-span-2 flex flex-col md:flex-row gap-6">
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-2">
                <CheckSquare className="w-4 h-4" /> Overall Progress
              </p>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-muted rounded-full h-3 overflow-hidden shadow-inner">
                  <div 
                    className="bg-primary h-full rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
                <span className="font-bold text-foreground min-w-[3ch]">{project.progress}%</span>
              </div>
            </div>
            
            <div className="flex-1 border border-border/50 rounded-xl p-3 bg-muted/20 flex items-center gap-4">
              <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-muted/50"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke={health.color}
                    strokeWidth="3"
                    strokeDasharray={`${health.score}, 100`}
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center font-bold text-xs">
                  {health.score}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" /> Health Score
                </p>
                <p className="font-bold text-lg" style={{ color: health.color }}>
                  {health.label}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Workflow Stages Flow */}
        <div className="pt-2">
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Pipeline Workflow</p>
          <div className="flex flex-wrap items-center gap-2">
            {stages.map((stage, i) => (
              <div key={stage.id} className="flex items-center gap-2">
                <div className="px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 bg-muted/50 border border-border text-foreground">
                  <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: stage.color }} />
                  {stage.name}
                </div>
                {i < stages.length - 1 && (
                  <ChevronRight className="w-5 h-5 text-muted-foreground/40" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Kanban Board Section */}
      <div className="pt-4">
        <KanbanBoard 
          project={project} 
          onTaskUpdated={() => queryClient.invalidateQueries({queryKey: getGetProjectQueryKey(projectId)})} 
        />
      </div>

      <Modal
        isOpen={isEditProjectOpen}
        onClose={() => setIsEditProjectOpen(false)}
        title="Edit Project"
      >
        <ProjectForm project={project} onSuccess={() => setIsEditProjectOpen(false)} />
      </Modal>
    </div>
  );
}
