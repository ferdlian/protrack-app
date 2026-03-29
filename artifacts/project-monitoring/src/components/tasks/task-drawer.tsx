import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUpdateTask, useDeleteTask } from "@workspace/api-client-react";
import type { Task, ProjectWithTasks } from "@workspace/api-client-react";
import { 
  X, Calendar, User, AlignLeft, Target, Activity, Tag, Trash2, 
  Save, CheckCircle2, Circle
} from "lucide-react";
import { cn, getPriorityColor, formatStatusName } from "@/lib/utils";

interface TaskDrawerProps {
  task: Task | null;
  project: ProjectWithTasks;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function TaskDrawer({ task, project, isOpen, onClose, onUpdated }: TaskDrawerProps) {
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  
  const [formData, setFormData] = useState<Partial<Task>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title,
        description: task.description || "",
        status: task.status,
        stage: task.stage,
        priority: task.priority,
        assignee: task.assignee || "",
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : "",
      });
    }
  }, [task]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => { document.body.style.overflow = "unset"; };
  }, [isOpen]);

  if (!task) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        title: formData.title,
        description: formData.description || null,
        status: formData.status as any,
        stage: formData.stage,
        priority: formData.priority as any,
        assignee: formData.assignee || null,
        dueDate: formData.dueDate || null,
      };

      await updateTask.mutateAsync({
        projectId: project.id,
        taskId: task.id,
        data: payload
      });
      onUpdated();
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this task?")) return;
    try {
      await deleteTask.mutateAsync({ projectId: project.id, id: task.id });
      onUpdated();
      onClose();
    } catch (e) {
      console.error(e);
    }
  };

  const stages = project.workflowStages || [];
  const currentStage = stages.find(s => s.id === formData.stage);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ x: "100%", opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.5 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="relative w-full max-w-[540px] h-full bg-background shadow-2xl flex flex-col border-l border-border"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/50 backdrop-blur">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setFormData({...formData, status: formData.status === 'done' ? 'todo' : 'done'})}
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                    formData.status === 'done' 
                      ? "bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30" 
                      : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                  )}
                >
                  {formData.status === 'done' ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                </button>
                <span className="text-sm font-bold text-muted-foreground uppercase tracking-widest">TASK-{task.id}</span>
              </div>
              <button 
                onClick={onClose}
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
              
              {/* Title */}
              <div>
                <input
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full text-3xl font-extrabold font-display bg-transparent border-none focus:outline-none focus:ring-0 placeholder:text-muted-foreground/30 resize-none break-words"
                  placeholder="Task title"
                />
              </div>

              {/* Stage Pipeline */}
              <div className="space-y-3">
                <label className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                  <Activity className="w-4 h-4" /> Pipeline Stage
                </label>
                <div className="flex flex-wrap gap-2 p-1.5 bg-muted/50 rounded-2xl border border-border">
                  {stages.map((stage) => {
                    const isActive = formData.stage === stage.id;
                    return (
                      <button
                        key={stage.id}
                        onClick={() => setFormData({...formData, stage: stage.id})}
                        className={cn(
                          "px-4 py-2 text-sm font-semibold rounded-xl transition-all duration-300 flex-1 min-w-[100px]",
                          isActive ? "bg-card shadow-sm border border-border" : "hover:bg-background text-muted-foreground border border-transparent"
                        )}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: stage.color }} />
                          {stage.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {/* Priority */}
                <div className="space-y-3">
                  <label className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                    <Target className="w-4 h-4" /> Priority
                  </label>
                  <div className="flex flex-col gap-2">
                    {["low", "medium", "high", "critical"].map((p) => (
                      <button
                        key={p}
                        onClick={() => setFormData({...formData, priority: p as any})}
                        className={cn(
                          "px-3 py-2 text-sm font-bold rounded-xl text-left border-2 transition-all flex items-center justify-between",
                          formData.priority === p 
                            ? "border-primary bg-primary/5 text-foreground" 
                            : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
                        )}
                      >
                        <span className="capitalize">{p}</span>
                        {formData.priority === p && <CheckCircle2 className="w-4 h-4 text-primary" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Attributes */}
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                      <User className="w-4 h-4" /> Assignee
                    </label>
                    <input
                      value={formData.assignee || ""}
                      onChange={(e) => setFormData({...formData, assignee: e.target.value})}
                      placeholder="Unassigned"
                      className="w-full px-4 py-3 bg-muted/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background font-medium transition-all"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> Due Date
                    </label>
                    <input
                      type="date"
                      value={formData.dueDate || ""}
                      onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                      className="w-full px-4 py-3 bg-muted/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background font-medium transition-all"
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <label className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                      <Tag className="w-4 h-4" /> Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                      className="w-full px-4 py-3 bg-muted/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background font-medium transition-all appearance-none"
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-3">
                <label className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                  <AlignLeft className="w-4 h-4" /> Description
                </label>
                <textarea
                  value={formData.description || ""}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Add more details to this task..."
                  rows={6}
                  className="w-full px-4 py-3 bg-muted/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background font-medium transition-all resize-none"
                />
              </div>

            </div>

            {/* Footer */}
            <div className="p-6 bg-card border-t border-border flex items-center justify-between shrink-0">
              <button
                onClick={handleDelete}
                className="p-3 text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
                title="Delete Task"
              >
                <Trash2 className="w-5 h-5" />
              </button>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-6 py-3 font-bold text-foreground hover:bg-muted rounded-xl transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-8 py-3 font-bold bg-primary text-primary-foreground rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2 text-sm disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
