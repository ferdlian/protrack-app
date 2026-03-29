import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateTask, useUpdateTask, useDeleteTask, 
  getListTasksQueryKey, getGetProjectQueryKey 
} from "@workspace/api-client-react";
import type { ProjectWithTasks, Task } from "@workspace/api-client-react";
import { 
  Calendar, User, Plus, X, ArrowLeft, ArrowRight, Trash2, 
  Clock, CheckCircle2, ChevronRight, AlertCircle 
} from "lucide-react";
import { formatDate, getPriorityColor } from "@/lib/utils";
import { TaskDrawer } from "./task-drawer";

interface KanbanBoardProps {
  project: ProjectWithTasks;
  onTaskUpdated: () => void;
}

export function KanbanBoard({ project, onTaskUpdated }: KanbanBoardProps) {
  const queryClient = useQueryClient();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [activeQuickAdd, setActiveQuickAdd] = useState<string | null>(null);
  const [quickAddData, setQuickAddData] = useState({ title: "", assignee: "", priority: "medium" as any });
  
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskDrawerOpen, setIsTaskDrawerOpen] = useState(false);

  const stages = project.workflowStages || [];
  
  const tasksByStage = stages.reduce((acc, stage) => {
    acc[stage.id] = project.tasks.filter(t => t.stage === stage.id) || [];
    return acc;
  }, {} as Record<string, Task[]>);

  const handleMoveTask = async (task: Task, newStageId: string) => {
    try {
      await updateTask.mutateAsync({
        projectId: project.id,
        taskId: task.id,
        data: { stage: newStageId }
      });
      onTaskUpdated();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await deleteTask.mutateAsync({ projectId: project.id, id: taskId });
      onTaskUpdated();
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickAdd = async (stageId: string) => {
    if (!quickAddData.title.trim()) return;
    try {
      await createTask.mutateAsync({
        projectId: project.id,
        data: {
          title: quickAddData.title,
          stage: stageId,
          status: "todo",
          priority: quickAddData.priority,
          assignee: quickAddData.assignee || null,
        }
      });
      setActiveQuickAdd(null);
      setQuickAddData({ title: "", assignee: "", priority: "medium" });
      onTaskUpdated();
    } catch (e) {
      console.error(e);
    }
  };

  const openTask = (task: Task) => {
    setSelectedTask(task);
    setIsTaskDrawerOpen(true);
  };

  return (
    <>
      <div className="flex gap-6 overflow-x-auto pb-8 pt-4 snap-x snap-mandatory hide-scrollbar min-h-[600px]">
        {stages.map((stage, index) => {
          const columnTasks = tasksByStage[stage.id] || [];
          
          return (
            <div key={stage.id} className="flex flex-col w-[340px] shrink-0 snap-start bg-slate-50/50 dark:bg-slate-900/20 rounded-3xl p-4 border border-border/50">
              {/* Column Header */}
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: stage.color }} />
                  <h3 className="font-bold text-foreground font-display text-lg">{stage.name}</h3>
                  <span className="px-2.5 py-0.5 bg-background rounded-full text-xs font-bold text-muted-foreground border border-border">
                    {columnTasks.length}
                  </span>
                </div>
              </div>

              {/* Task List */}
              <div className="flex-1 overflow-y-auto space-y-3 min-h-[150px]">
                <AnimatePresence>
                  {columnTasks.map(task => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      onClick={() => openTask(task)}
                      className="group relative bg-card border border-border rounded-2xl p-4 shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col"
                    >
                      <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${getPriorityColor(task.priority)} opacity-80`} />
                      
                      <div className="pl-3">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="font-bold text-foreground text-[15px] leading-tight line-clamp-2">{task.title}</h4>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-muted-foreground hover:bg-destructive hover:text-white rounded-lg transition-all shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        
                        {task.description && (
                          <p className="text-muted-foreground text-xs line-clamp-1 mb-4">{task.description}</p>
                        )}
                        
                        <div className="mt-auto flex flex-col gap-3">
                          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
                            <div className="flex items-center gap-1.5 bg-muted/50 px-2 py-1 rounded-md">
                              {task.dueDate ? (
                                <>
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span className={new Date(task.dueDate) < new Date() ? 'text-destructive font-bold' : ''}>
                                    {formatDate(task.dueDate)}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3.5 h-3.5 opacity-50" />
                                  <span className="opacity-50">No date</span>
                                </>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-1.5" title={task.assignee || 'Unassigned'}>
                              {task.assignee ? (
                                <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-[10px] border border-primary/20">
                                  {task.assignee.substring(0,2).toUpperCase()}
                                </div>
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center border border-border">
                                  <User className="w-3 h-3 opacity-40" />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-border/50 pt-3 mt-1">
                            <button
                              disabled={index === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                if(index > 0) handleMoveTask(task, stages[index-1].id);
                              }}
                              className="p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-muted-foreground transition-colors"
                            >
                              <ArrowLeft className="w-4 h-4" />
                            </button>
                            
                            <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground/60">
                              Move
                            </span>

                            <button
                              disabled={index === stages.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                if(index < stages.length - 1) handleMoveTask(task, stages[index+1].id);
                              }}
                              className="p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-muted-foreground transition-colors"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Quick Add Footer */}
              <div className="mt-4 pt-2">
                {activeQuickAdd === stage.id ? (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="bg-card p-3 rounded-2xl border-2 border-primary shadow-lg"
                  >
                    <input
                      autoFocus
                      value={quickAddData.title}
                      onChange={e => setQuickAddData({...quickAddData, title: e.target.value})}
                      onKeyDown={e => {
                        if(e.key === 'Enter') handleQuickAdd(stage.id);
                        if(e.key === 'Escape') setActiveQuickAdd(null);
                      }}
                      placeholder="What needs to be done?"
                      className="w-full bg-background text-sm font-medium border border-border rounded-xl px-3 py-2 focus:outline-none mb-3"
                    />
                    <div className="flex gap-2 mb-3">
                      <input
                        value={quickAddData.assignee}
                        onChange={e => setQuickAddData({...quickAddData, assignee: e.target.value})}
                        placeholder="Assignee"
                        className="w-1/2 bg-background text-xs border border-border rounded-lg px-2 py-1.5 focus:outline-none"
                      />
                      <select
                        value={quickAddData.priority}
                        onChange={e => setQuickAddData({...quickAddData, priority: e.target.value as any})}
                        className="w-1/2 bg-background text-xs border border-border rounded-lg px-2 py-1.5 focus:outline-none appearance-none"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleQuickAdd(stage.id)}
                        className="flex-1 bg-primary text-primary-foreground text-xs font-bold py-2 rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Add Task
                      </button>
                      <button 
                        onClick={() => setActiveQuickAdd(null)}
                        className="p-2 text-muted-foreground hover:bg-muted rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <button
                    onClick={() => setActiveQuickAdd(stage.id)}
                    className="w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded-2xl transition-colors border border-transparent hover:border-border border-dashed"
                  >
                    <Plus className="w-4 h-4" /> Add Task
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <TaskDrawer 
        task={selectedTask}
        project={project}
        isOpen={isTaskDrawerOpen}
        onClose={() => {
          setIsTaskDrawerOpen(false);
          setSelectedTask(null);
        }}
        onUpdated={onTaskUpdated}
      />
    </>
  );
}
