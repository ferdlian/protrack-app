import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateProject, useCreateTask, getListProjectsQueryKey } from "@workspace/api-client-react";
import type { CreateProjectRequest, WorkflowStage } from "@workspace/api-client-react";
import { 
  X, Check, Monitor, HardHat, PartyPopper, Film, Megaphone, 
  FlaskConical, Building2, Factory, GraduationCap, Briefcase, 
  ArrowRight, ArrowLeft, Plus, Trash2, ArrowUp, ArrowDown,
  LayoutDashboard, CheckCircle2, ChevronRight, Sparkles, Loader2
} from "lucide-react";
import { cn, getCategoryLabel } from "@/lib/utils";
import { useLocation } from "wouter";

interface ProjectWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface WizardData {
  name: string;
  category: "technology" | "construction" | "event" | "film_media" | "marketing" | "research" | "real_estate" | "manufacturing" | "education" | "other";
  description: string;
  client: string;
  location: string;
  budget: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "planning" | "in_progress" | "on_hold" | "completed" | "cancelled";
  startDate: string;
  dueDate: string;
  workflowStages: Array<{id: string; name: string; color: string}>;
}

const CATEGORIES = [
  { id: "technology", icon: Monitor, label: "Technology" },
  { id: "construction", icon: HardHat, label: "Construction" },
  { id: "event", icon: PartyPopper, label: "Event" },
  { id: "film_media", icon: Film, label: "Film & Media" },
  { id: "marketing", icon: Megaphone, label: "Marketing" },
  { id: "research", icon: FlaskConical, label: "Research" },
  { id: "real_estate", icon: Building2, label: "Real Estate" },
  { id: "manufacturing", icon: Factory, label: "Manufacturing" },
  { id: "education", icon: GraduationCap, label: "Education" },
  { id: "other", icon: Briefcase, label: "Other" },
];

const PRESET_COLORS = ["#6B7280","#3B82F6","#10B981","#F59E0B","#EF4444","#8B5CF6","#F97316","#06B6D4","#EC4899","#84CC16"];

const DEFAULT_STAGES = [
  {id:"todo",name:"To Do",color:"#6B7280"}, 
  {id:"in_progress",name:"In Progress",color:"#3B82F6"}, 
  {id:"review",name:"Review",color:"#F59E0B"}, 
  {id:"done",name:"Done",color:"#10B981"}
];

const INDUSTRY_TEMPLATES = [
  { id: "software", name: "Software Sprint", category: "technology", desc: "Agile software development cycle", icon: "💻", stages: [{id:"backlog",name:"Backlog",color:"#6B7280"},{id:"todo",name:"To Do",color:"#3B82F6"},{id:"in_progress",name:"In Progress",color:"#F59E0B"},{id:"review",name:"Code Review",color:"#8B5CF6"},{id:"testing",name:"Testing",color:"#F97316"},{id:"done",name:"Done",color:"#10B981"}] },
  { id: "construction", name: "Construction Build", category: "construction", desc: "Full building project lifecycle", icon: "🏗️", stages: [{id:"planning",name:"Planning",color:"#6B7280"},{id:"permits",name:"Permits",color:"#3B82F6"},{id:"foundation",name:"Foundation",color:"#F59E0B"},{id:"structure",name:"Structure",color:"#F97316"},{id:"finishing",name:"Finishing",color:"#8B5CF6"},{id:"handover",name:"Handover",color:"#10B981"}] },
  { id: "event", name: "Event Planning", category: "event", desc: "End-to-end event management", icon: "🎉", stages: [{id:"concept",name:"Concept",color:"#6B7280"},{id:"booking",name:"Booking",color:"#3B82F6"},{id:"preparation",name:"Preparation",color:"#F59E0B"},{id:"rehearsal",name:"Rehearsal",color:"#8B5CF6"},{id:"live",name:"Live Event",color:"#EF4444"},{id:"wrap_up",name:"Wrap Up",color:"#10B981"}] },
  { id: "film", name: "Film Production", category: "film_media", desc: "Full production workflow", icon: "🎬", stages: [{id:"development",name:"Development",color:"#6B7280"},{id:"pre_prod",name:"Pre-Production",color:"#3B82F6"},{id:"production",name:"Production",color:"#EF4444"},{id:"post_prod",name:"Post-Production",color:"#8B5CF6"},{id:"delivery",name:"Delivery",color:"#10B981"}] },
  { id: "marketing", name: "Marketing Campaign", category: "marketing", desc: "Campaign launch process", icon: "📢", stages: [{id:"research",name:"Research",color:"#6B7280"},{id:"strategy",name:"Strategy",color:"#3B82F6"},{id:"content",name:"Content Creation",color:"#F59E0B"},{id:"review",name:"Review",color:"#8B5CF6"},{id:"launch",name:"Launch",color:"#EF4444"},{id:"analysis",name:"Analysis",color:"#10B981"}] },
  { id: "research", name: "Research Project", category: "research", desc: "Academic/corporate research", icon: "🔬", stages: [{id:"literature",name:"Literature Review",color:"#6B7280"},{id:"methodology",name:"Methodology",color:"#3B82F6"},{id:"data_collection",name:"Data Collection",color:"#F59E0B"},{id:"analysis",name:"Analysis",color:"#F97316"},{id:"writing",name:"Writing",color:"#8B5CF6"},{id:"published",name:"Published",color:"#10B981"}] },
  { id: "real_estate", name: "Real Estate Deal", category: "real_estate", desc: "Property transaction workflow", icon: "🏢", stages: [{id:"prospecting",name:"Prospecting",color:"#6B7280"},{id:"due_diligence",name:"Due Diligence",color:"#3B82F6"},{id:"negotiation",name:"Negotiation",color:"#F59E0B"},{id:"legal",name:"Legal Review",color:"#F97316"},{id:"closing",name:"Closing",color:"#10B981"}] },
  { id: "product", name: "Product Launch", category: "other", desc: "New product go-to-market", icon: "🚀", stages: [{id:"ideation",name:"Ideation",color:"#6B7280"},{id:"design",name:"Design",color:"#3B82F6"},{id:"development",name:"Development",color:"#F59E0B"},{id:"beta",name:"Beta Test",color:"#8B5CF6"},{id:"launch",name:"Launch",color:"#EF4444"},{id:"growth",name:"Growth",color:"#10B981"}] },
];

const STEPS = ["Template", "Basics", "Details", "Workflow", "Review"];

export function ProjectWizard({ isOpen, onClose, onSuccess }: ProjectWizardProps) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createProject = useCreateProject();
  const createTask = useCreateTask();
  
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>({
    name: "",
    category: "technology",
    description: "",
    client: "",
    location: "",
    budget: "",
    priority: "medium",
    status: "planning",
    startDate: "",
    dueDate: "",
    workflowStages: [...DEFAULT_STAGES],
  });

  const [activeColorPicker, setActiveColorPicker] = useState<number | null>(null);
  
  // AI states
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<number | null>(null);
  const [isGeneratingTasks, setIsGeneratingTasks] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState<{title: string}[]>([]);
  const [tasksCreated, setTasksCreated] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      setStep(0);
      setCreatedProjectId(null);
      setGeneratedTasks([]);
      setTasksCreated(false);
      setData({
        name: "",
        category: "technology",
        description: "",
        client: "",
        location: "",
        budget: "",
        priority: "medium",
        status: "planning",
        startDate: "",
        dueDate: "",
        workflowStages: [...DEFAULT_STAGES],
      });
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const handleNext = () => setStep(s => Math.min(STEPS.length - 1, s + 1));
  const handleBack = () => setStep(s => Math.max(0, s - 1));

  const updateData = (updates: Partial<WizardData>) => {
    setData(d => ({ ...d, ...updates }));
  };

  const handleCreate = async () => {
    try {
      const payload: CreateProjectRequest = {
        name: data.name,
        category: data.category,
        description: data.description || null,
        client: data.client || null,
        location: data.location || null,
        budget: data.budget || null,
        priority: data.priority,
        status: data.status,
        startDate: data.startDate || null,
        dueDate: data.dueDate || null,
        workflowStages: data.workflowStages,
      };
      
      const response = await createProject.mutateAsync({ data: payload });
      queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
      if (onSuccess) onSuccess();
      
      if (response && response.id) {
        setCreatedProjectId(response.id);
      } else {
        onClose();
      }
    } catch (error) {
      console.error("Failed to create project", error);
    }
  };

  const handleAddStage = () => {
    const newStage = {
      id: `stage_${Date.now()}`,
      name: "New Stage",
      color: PRESET_COLORS[0]
    };
    updateData({ workflowStages: [...data.workflowStages, newStage] });
  };

  const handleMoveStage = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index > 0) {
      const newStages = [...data.workflowStages];
      const temp = newStages[index];
      newStages[index] = newStages[index - 1];
      newStages[index - 1] = temp;
      updateData({ workflowStages: newStages });
    } else if (direction === 'down' && index < data.workflowStages.length - 1) {
      const newStages = [...data.workflowStages];
      const temp = newStages[index];
      newStages[index] = newStages[index + 1];
      newStages[index + 1] = temp;
      updateData({ workflowStages: newStages });
    }
  };

  const handleRemoveStage = (index: number) => {
    if (data.workflowStages.length <= 2) return;
    const newStages = [...data.workflowStages];
    newStages.splice(index, 1);
    updateData({ workflowStages: newStages });
  };

  const applyTemplate = (type: string) => {
    if (type === "simple") {
      updateData({ workflowStages: [
        {id:"todo",name:"To Do",color:"#6B7280"}, 
        {id:"done",name:"Done",color:"#10B981"}
      ] });
    } else if (type === "standard") {
      updateData({ workflowStages: [...DEFAULT_STAGES] });
    } else if (type === "agile") {
      updateData({ workflowStages: [
        {id:"backlog",name:"Backlog",color:"#6B7280"}, 
        {id:"todo",name:"To Do",color:"#3B82F6"}, 
        {id:"in_progress",name:"In Progress",color:"#F59E0B"}, 
        {id:"review",name:"Review",color:"#8B5CF6"}, 
        {id:"done",name:"Done",color:"#10B981"}
      ] });
    }
  };

  const handleSelectIndustryTemplate = (template: typeof INDUSTRY_TEMPLATES[0]) => {
    updateData({
      category: template.category as WizardData['category'],
      workflowStages: template.stages
    });
    setStep(1); // Auto advance to Basics
  };

  const handleGenerateWorkflowWithAI = async () => {
    setIsAiLoading(true);
    try {
      const response = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          category: data.category,
          description: data.description
        })
      });
      if (response.ok) {
        const result = await response.json();
        if (result.workflowStages && Array.isArray(result.workflowStages)) {
          updateData({ workflowStages: result.workflowStages });
        }
      }
    } catch (e) {
      console.error(e);
    }
    setIsAiLoading(false);
  };

  const handleGenerateTasks = async () => {
    if (!createdProjectId) return;
    setIsGeneratingTasks(true);
    try {
      const response = await fetch('/api/ai/generate-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          category: data.category,
          description: data.description,
          workflowStages: data.workflowStages
        })
      });
      if (response.ok) {
        const result = await response.json();
        const tasks = result.tasks || [];
        setGeneratedTasks(tasks);
        
        for (const task of tasks) {
          await createTask.mutateAsync({
            projectId: createdProjectId,
            data: task
          });
        }
        
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        setTasksCreated(true);
      }
    } catch (e) {
      console.error(e);
    }
    setIsGeneratingTasks(false);
  };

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
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="relative w-full max-w-[800px] h-full bg-background flex flex-col md:flex-row shadow-2xl overflow-hidden"
          >
            {createdProjectId ? (
              // Success / AI Task Generation Screen
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-card text-center overflow-y-auto">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6"
                >
                  <Check className="w-12 h-12" strokeWidth={3} />
                </motion.div>
                <h2 className="text-3xl font-bold font-display text-foreground mb-4">Project Created! 🎉</h2>
                
                {!tasksCreated ? (
                  <>
                    <p className="text-muted-foreground text-lg mb-8 max-w-md">
                      Your project is ready to go. Would you like our AI to analyze your project and automatically generate the initial set of tasks?
                    </p>
                    
                    {isGeneratingTasks ? (
                      <div className="space-y-4 w-full max-w-md">
                        <div className="flex items-center justify-center gap-3 text-primary mb-6">
                          <Loader2 className="w-6 h-6 animate-spin" />
                          <span className="font-semibold text-lg">✨ Generating your tasks...</span>
                        </div>
                        {generatedTasks.length > 0 && (
                          <div className="bg-muted/50 rounded-xl p-4 text-left border border-border">
                            <ul className="space-y-2 max-h-[300px] overflow-y-auto">
                              {generatedTasks.map((t, i) => (
                                <motion.li 
                                  initial={{ opacity: 0, y: 5 }} 
                                  animate={{ opacity: 1, y: 0 }} 
                                  transition={{ delay: i * 0.1 }}
                                  key={i} 
                                  className="flex items-start gap-2 text-sm text-foreground"
                                >
                                  <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                  {t.title}
                                </motion.li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-4">
                        <button
                          onClick={handleGenerateTasks}
                          className="px-8 py-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                        >
                          <Sparkles className="w-5 h-5" /> Generate Tasks (AI)
                        </button>
                        <button
                          onClick={() => {
                            onClose();
                            setLocation(`/projects/${createdProjectId}`);
                          }}
                          className="px-8 py-4 bg-muted text-foreground font-bold rounded-xl hover:bg-muted/80 transition-all"
                        >
                          Skip for Now
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-muted-foreground text-lg mb-8 max-w-md">
                      Successfully generated {generatedTasks.length} tasks! They've been added to your project board.
                    </p>
                    <div className="bg-muted/30 rounded-xl p-4 text-left border border-border w-full max-w-md mb-8">
                      <ul className="space-y-3 max-h-[300px] overflow-y-auto">
                        {generatedTasks.map((t, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground bg-background p-2.5 rounded-lg border border-border/50">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                            {t.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      onClick={() => {
                        onClose();
                        setLocation(`/projects/${createdProjectId}`);
                      }}
                      className="px-8 py-4 bg-primary text-primary-foreground font-bold rounded-xl shadow-lg hover:-translate-y-0.5 transition-all w-full max-w-md"
                    >
                      Go to Project
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                {/* Sidebar */}
                <div className="w-full md:w-64 bg-slate-900 text-slate-100 p-6 flex flex-col shrink-0">
                  <div className="flex items-center gap-3 mb-12">
                    <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                      <LayoutDashboard className="w-6 h-6" />
                    </div>
                    <span className="text-xl font-bold font-display tracking-tight text-white">Create Project</span>
                  </div>

                  <div className="flex-1 hidden md:block space-y-6">
                    {STEPS.map((stepName, i) => {
                      const isCompleted = i < step;
                      const isActive = i === step;
                      return (
                        <div key={i} className="flex items-center gap-4 relative group">
                          {i !== STEPS.length - 1 && (
                            <div className={`absolute left-4 top-10 bottom-[-16px] w-[2px] ${isCompleted ? 'bg-primary' : 'bg-slate-800'}`} />
                          )}
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm z-10 transition-colors ${
                            isActive ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30' : 
                            isCompleted ? 'bg-primary text-primary-foreground' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {isCompleted ? <Check className="w-4 h-4" /> : (i + 1)}
                          </div>
                          <span className={`font-medium text-sm transition-colors ${
                            isActive ? 'text-white' : 
                            isCompleted ? 'text-slate-300' : 'text-slate-500'
                          }`}>{stepName}</span>
                        </div>
                      );
                    })}
                  </div>

                  <button 
                    onClick={onClose}
                    className="mt-auto hidden md:flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
                  >
                    <X className="w-4 h-4" /> Cancel Creation
                  </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 flex flex-col h-full bg-card overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-6 md:p-10 pb-32">
                    
                    {/* Step 0: Templates */}
                    {step === 0 && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div>
                          <h2 className="text-2xl font-bold font-display mb-2">Choose a Template</h2>
                          <p className="text-muted-foreground">Start with an industry-standard workflow or create from scratch.</p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {INDUSTRY_TEMPLATES.map((template) => (
                            <button
                              key={template.id}
                              onClick={() => handleSelectIndustryTemplate(template)}
                              className="text-left group bg-background p-5 rounded-2xl border-2 border-border hover:border-primary hover:shadow-md transition-all flex flex-col h-full"
                            >
                              <div className="text-4xl mb-3">{template.icon}</div>
                              <h3 className="font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{template.name}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-2">{template.desc}</p>
                              <div className="mt-auto pt-4 font-semibold text-sm text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                Use Template <ArrowRight className="w-4 h-4" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {/* Step 1: Basics */}
                    {step === 1 && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                        <div>
                          <h2 className="text-2xl font-bold font-display mb-2">Project Basics</h2>
                          <p className="text-muted-foreground">Let's start with a clear name and focus for this initiative.</p>
                        </div>

                        <div className="space-y-3">
                          <label className="text-sm font-semibold">Project Name</label>
                          <input
                            autoFocus
                            value={data.name}
                            onChange={e => updateData({ name: e.target.value })}
                            placeholder="e.g. Q3 Marketing Campaign"
                            className="w-full text-xl px-4 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all font-medium placeholder:text-muted-foreground/50"
                          />
                        </div>

                        <div className="space-y-3">
                          <label className="text-sm font-semibold">Category</label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {CATEGORIES.map(cat => {
                              const isSelected = data.category === cat.id;
                              const Icon = cat.icon;
                              return (
                                <button
                                  key={cat.id}
                                  onClick={() => updateData({ category: cat.id as any })}
                                  className={cn(
                                    "flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200",
                                    isSelected 
                                      ? "border-primary bg-primary/5 text-primary shadow-sm" 
                                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:bg-muted/50"
                                  )}
                                >
                                  <Icon className="w-6 h-6" />
                                  <span className="text-sm font-medium">{cat.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <label className="text-sm font-semibold">Description (Optional)</label>
                          <textarea
                            value={data.description}
                            onChange={e => updateData({ description: e.target.value })}
                            placeholder="What is the goal of this project?"
                            rows={3}
                            className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                          />
                        </div>
                      </motion.div>
                    )}

                    {/* Step 2: Details */}
                    {step === 2 && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                        <div>
                          <h2 className="text-2xl font-bold font-display mb-2">Project Details</h2>
                          <p className="text-muted-foreground">Add specific parameters and timelines.</p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <label className="text-sm font-semibold">Client</label>
                            <input
                              value={data.client}
                              onChange={e => updateData({ client: e.target.value })}
                              placeholder="e.g. Acme Corp"
                              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-sm font-semibold">Location</label>
                            <input
                              value={data.location}
                              onChange={e => updateData({ location: e.target.value })}
                              placeholder="e.g. San Francisco, CA"
                              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-sm font-semibold">Budget</label>
                            <input
                              value={data.budget}
                              onChange={e => updateData({ budget: e.target.value })}
                              placeholder="e.g. $50,000"
                              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-sm font-semibold">Status</label>
                            <select
                              value={data.status}
                              onChange={e => updateData({ status: e.target.value as any })}
                              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all appearance-none"
                            >
                              <option value="planning">Planning</option>
                              <option value="in_progress">In Progress</option>
                              <option value="on_hold">On Hold</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <label className="text-sm font-semibold">Priority</label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {[
                              { id: "low", label: "Low", color: "bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-400", active: "bg-slate-500 text-white border-slate-600 shadow-lg shadow-slate-500/20" },
                              { id: "medium", label: "Medium", color: "bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400", active: "bg-blue-500 text-white border-blue-600 shadow-lg shadow-blue-500/20" },
                              { id: "high", label: "High", color: "bg-orange-50 text-orange-700 border-orange-200 hover:border-orange-400", active: "bg-orange-500 text-white border-orange-600 shadow-lg shadow-orange-500/20" },
                              { id: "critical", label: "Critical", color: "bg-red-50 text-red-700 border-red-200 hover:border-red-400", active: "bg-red-500 text-white border-red-600 shadow-lg shadow-red-500/20" },
                            ].map(p => {
                              const isSelected = data.priority === p.id;
                              return (
                                <button
                                  key={p.id}
                                  onClick={() => updateData({ priority: p.id as any })}
                                  className={cn(
                                    "px-4 py-3 rounded-xl border-2 font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2",
                                    isSelected ? p.active : p.color
                                  )}
                                >
                                  {p.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <label className="text-sm font-semibold">Start Date</label>
                            <input
                              type="date"
                              value={data.startDate}
                              onChange={e => updateData({ startDate: e.target.value })}
                              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-sm font-semibold">Due Date</label>
                            <input
                              type="date"
                              value={data.dueDate}
                              onChange={e => updateData({ dueDate: e.target.value })}
                              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Step 3: Workflow Builder */}
                    {step === 3 && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div>
                          <h2 className="text-2xl font-bold font-display mb-2">Define Your Project Workflow</h2>
                          <p className="text-muted-foreground">Add stages that tasks will move through. Drag to reorder.</p>
                        </div>

                        {/* AI Generate Button & Presets */}
                        <div className="flex flex-col gap-4 mb-6">
                          <div>
                            <button 
                              onClick={handleGenerateWorkflowWithAI}
                              disabled={!data.name || isAiLoading}
                              className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isAiLoading ? (
                                <><Loader2 className="w-5 h-5 animate-spin" /> Generating...</>
                              ) : (
                                <><Sparkles className="w-5 h-5" /> Generate with AI</>
                              )}
                            </button>
                            <p className="text-xs text-muted-foreground mt-2">
                              AI will customize stages based on your project name and category
                            </p>
                          </div>
                          
                          <div className="flex flex-wrap gap-2 items-center">
                            <span className="text-sm text-muted-foreground mr-2">Presets:</span>
                            <button onClick={() => applyTemplate("simple")} className="px-3 py-1.5 text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors border border-border">Simple (2)</button>
                            <button onClick={() => applyTemplate("standard")} className="px-3 py-1.5 text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors border border-border">Standard (4)</button>
                            <button onClick={() => applyTemplate("agile")} className="px-3 py-1.5 text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors border border-border">Agile (5)</button>
                          </div>
                        </div>

                        <div className="space-y-3 bg-background p-6 rounded-2xl border-2 border-border shadow-inner">
                          {data.workflowStages.map((stage, i) => (
                            <div key={i} className="flex items-center gap-3 bg-card p-3 rounded-xl border border-border shadow-sm group">
                              
                              <div className="w-1.5 h-10 rounded-full shrink-0" style={{ backgroundColor: stage.color }} />
                              
                              <div className="flex flex-col gap-1 shrink-0">
                                <button 
                                  onClick={() => handleMoveStage(i, 'up')}
                                  disabled={i === 0}
                                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 p-0.5"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button 
                                  onClick={() => handleMoveStage(i, 'down')}
                                  disabled={i === data.workflowStages.length - 1}
                                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 p-0.5"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <input 
                                value={stage.name}
                                onChange={(e) => {
                                  const newStages = [...data.workflowStages];
                                  newStages[i].name = e.target.value;
                                  updateData({ workflowStages: newStages });
                                }}
                                className="flex-1 bg-transparent border-none focus:outline-none font-semibold text-foreground px-2"
                                placeholder="Stage Name"
                              />

                              <div className="relative shrink-0">
                                <button
                                  onClick={() => setActiveColorPicker(activeColorPicker === i ? null : i)}
                                  className="w-8 h-8 rounded-full border-2 border-border flex items-center justify-center hover:scale-110 transition-transform"
                                  style={{ backgroundColor: stage.color }}
                                />
                                {activeColorPicker === i && (
                                  <div className="absolute right-0 top-10 bg-card border border-border p-2 rounded-xl shadow-xl z-20 grid grid-cols-5 gap-2 w-48">
                                    {PRESET_COLORS.map(c => (
                                      <button
                                        key={c}
                                        onClick={() => {
                                          const newStages = [...data.workflowStages];
                                          newStages[i].color = c;
                                          updateData({ workflowStages: newStages });
                                          setActiveColorPicker(null);
                                        }}
                                        className="w-7 h-7 rounded-full transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-card"
                                        style={{ backgroundColor: c }}
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>

                              <button 
                                onClick={() => handleRemoveStage(i)}
                                disabled={data.workflowStages.length <= 2}
                                className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}

                          <button 
                            onClick={handleAddStage}
                            className="w-full py-3.5 border-2 border-dashed border-border text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-primary/5 rounded-xl flex items-center justify-center gap-2 font-medium transition-colors"
                          >
                            <Plus className="w-5 h-5" /> Add Stage
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {/* Step 4: Review */}
                    {step === 4 && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                        <div>
                          <h2 className="text-3xl font-bold font-display mb-2 text-foreground">Review & Create</h2>
                          <p className="text-muted-foreground text-lg">Looking good! Let's confirm your project setup.</p>
                        </div>

                        <div className="bg-gradient-to-br from-primary/5 via-background to-background border-2 border-primary/20 rounded-3xl p-8 relative overflow-hidden shadow-sm">
                          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                          
                          <div className="flex items-center gap-3 mb-4">
                            <div className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                              {(() => {
                                const CatIcon = CATEGORIES.find(c => c.id === data.category)?.icon || Briefcase;
                                return <CatIcon className="w-3.5 h-3.5" />;
                              })()}
                              {CATEGORIES.find(c => c.id === data.category)?.label || data.category}
                            </div>
                            <div className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-xs font-bold uppercase tracking-wider">
                              {data.status.replace('_', ' ')}
                            </div>
                          </div>
                          
                          <h3 className="text-4xl font-extrabold font-display text-foreground mb-6 break-words">{data.name || "Untitled Project"}</h3>
                          
                          <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8 text-sm border-t border-border/50 pt-6">
                            {data.client && (
                              <div><span className="text-muted-foreground">Client:</span> <span className="font-semibold text-foreground">{data.client}</span></div>
                            )}
                            {data.budget && (
                              <div><span className="text-muted-foreground">Budget:</span> <span className="font-semibold text-foreground">{data.budget}</span></div>
                            )}
                            {data.location && (
                              <div><span className="text-muted-foreground">Location:</span> <span className="font-semibold text-foreground">{data.location}</span></div>
                            )}
                            <div><span className="text-muted-foreground">Priority:</span> <span className="font-semibold text-foreground capitalize">{data.priority}</span></div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h4 className="font-bold text-foreground text-lg">Workflow Pipeline</h4>
                          <div className="flex flex-wrap items-center gap-2">
                            {data.workflowStages.map((stage, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <div className="px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm text-white" style={{ backgroundColor: stage.color }}>
                                  <div className="w-2 h-2 rounded-full bg-white/50" />
                                  {stage.name}
                                </div>
                                {i < data.workflowStages.length - 1 && (
                                  <ChevronRight className="w-5 h-5 text-muted-foreground/50" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                      </motion.div>
                    )}
                  </div>

                  {/* Footer Actions */}
                  <div className="absolute bottom-0 left-0 right-0 p-6 bg-card border-t border-border flex items-center justify-between z-10 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
                    {step > 0 ? (
                      <button
                        onClick={handleBack}
                        className="px-6 py-3 text-sm font-bold text-muted-foreground hover:text-foreground flex items-center gap-2 rounded-xl hover:bg-muted transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4" /> Back
                      </button>
                    ) : (
                      <button
                        onClick={onClose}
                        className="px-6 py-3 text-sm font-bold text-muted-foreground hover:text-foreground flex items-center gap-2 rounded-xl hover:bg-muted transition-colors md:hidden"
                      >
                        Cancel
                      </button>
                    )}

                    {step === 0 && (
                      <button
                        onClick={() => setStep(1)}
                        className="px-6 py-3 text-sm font-bold text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80 flex items-center gap-2 rounded-xl transition-colors md:ml-4"
                      >
                        Start from Scratch
                      </button>
                    )}

                    <div className="flex-1" />

                    {step < STEPS.length - 1 && step > 0 && (
                      <button
                        onClick={handleNext}
                        disabled={step === 1 && !data.name.trim()}
                        className="px-8 py-3 text-sm font-bold bg-foreground text-background flex items-center gap-2 rounded-xl hover:bg-foreground/90 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
                      >
                        Next Step <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                    
                    {step === STEPS.length - 1 && (
                      <button
                        onClick={handleCreate}
                        disabled={createProject.isPending}
                        className="px-8 py-3 text-sm font-bold bg-primary text-primary-foreground flex items-center gap-2 rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
                      >
                        {createProject.isPending ? "Creating..." : "Create Project"} <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}