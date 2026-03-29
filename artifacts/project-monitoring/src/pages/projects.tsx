import { useState } from "react";
import { Link } from "wouter";
import { useListProjects } from "@workspace/api-client-react";
import { Plus, Search, Calendar, CheckSquare } from "lucide-react";
import { Badge } from "@/components/shared/badge";
import { Modal } from "@/components/shared/modal";
import { ProjectForm } from "@/components/projects/project-form";
import { formatDate, formatStatusName, getPriorityColor, getStatusColor, getCategoryLabel } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Projects() {
  const { data: projects = [], isLoading } = useListProjects();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">Projects</h1>
          <p className="text-muted-foreground mt-1">Manage and monitor all your active initiatives.</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all"
        >
          <Plus className="w-5 h-5" />
          New Project
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground min-w-[160px] appearance-none"
        >
          <option value="all">All Statuses</option>
          <option value="planning">Planning</option>
          <option value="in_progress">In Progress</option>
          <option value="on_hold">On Hold</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground min-w-[160px] appearance-none"
        >
          <option value="all">All Categories</option>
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

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-64 bg-card rounded-2xl animate-pulse border border-border" />
          ))}
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, i) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              key={project.id}
            >
              <Link 
                href={`/projects/${project.id}`}
                className="block bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 group h-full flex flex-col"
              >
                <div className="flex justify-between items-start mb-4">
                  <Badge className={getStatusColor(project.status)}>
                    {formatStatusName(project.status)}
                  </Badge>
                  <div className={`w-2.5 h-2.5 rounded-full ${getPriorityColor(project.priority)}`} title={`Priority: ${project.priority}`} />
                </div>
                
                <h3 className="text-xl font-bold font-display mb-1 group-hover:text-primary transition-colors line-clamp-1">{project.name}</h3>
                <div className="flex items-center gap-1.5 mb-3 text-xs font-medium text-muted-foreground/80">
                  <span className="text-[10px]">📁</span> {getCategoryLabel(project.category)}
                </div>
                <p className="text-muted-foreground text-sm line-clamp-2 mb-6 flex-1">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-auto space-y-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <CheckSquare className="w-4 h-4" />
                      <span>{project.completedTasks}/{project.totalTasks} Tasks</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(project.dueDate)}</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-foreground">Progress</span>
                      <span className="text-primary">{project.progress}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border">
          <FolderKanban className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-xl font-bold font-display text-foreground">No projects found</h3>
          <p className="text-muted-foreground mt-2">Try adjusting your filters or create a new project.</p>
        </div>
      )}

      <Modal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Project"
        description="Fill out the details to kick off a new initiative."
      >
        <ProjectForm onSuccess={() => setIsCreateModalOpen(false)} />
      </Modal>
    </div>
  );
}
