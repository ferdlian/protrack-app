import { useListProjects } from "@workspace/api-client-react";
import { Link } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { FolderPlus, FolderKanban, Activity, CheckCircle2, TrendingUp } from "lucide-react";
import { Badge } from "@/components/shared/badge";
import { formatStatusName, getStatusColor, getCategoryLabel } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: projects = [], isLoading } = useListProjects();

  if (isLoading) {
    return (
      <div className="p-8 space-y-8 animate-pulse">
        <div className="h-10 bg-muted rounded-lg w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-muted rounded-2xl" />
          ))}
        </div>
        <div className="h-96 bg-muted rounded-2xl" />
      </div>
    );
  }

  const activeProjects = projects.filter(p => ["planning", "in_progress"].includes(p.status));
  const completedProjects = projects.filter(p => p.status === "completed");
  const overallProgress = projects.length 
    ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length) 
    : 0;

  const chartData = projects.slice(0, 8).map(p => ({
    name: p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name,
    progress: p.progress,
  }));

  const categoryCounts = projects.reduce((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categoryData = Object.entries(categoryCounts)
    .filter(([_, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="p-6 md:p-8 max-w-7xl mx-auto space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-1 text-lg">Track your team's performance and project health.</p>
        </div>
        <Link 
          href="/projects" 
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
        >
          <FolderPlus className="w-5 h-5" />
          Manage Projects
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div variants={itemVariants} className="bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Projects</p>
              <h3 className="text-4xl font-bold font-display mt-2">{projects.length}</h3>
            </div>
            <div className="p-3 bg-primary/10 text-primary rounded-xl">
              <FolderKanban className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Active Projects</p>
              <h3 className="text-4xl font-bold font-display mt-2">{activeProjects.length}</h3>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl">
              <Activity className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Completed</p>
              <h3 className="text-4xl font-bold font-display mt-2">{completedProjects.length}</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-gradient-to-br from-primary to-accent p-6 rounded-2xl shadow-md text-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-white/80">Overall Progress</p>
              <div className="flex items-end gap-1 mt-2">
                <h3 className="text-4xl font-bold font-display">{overallProgress}</h3>
                <span className="text-xl font-bold mb-1">%</span>
              </div>
            </div>
            <div className="p-3 bg-white/20 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 w-full bg-black/20 rounded-full h-2">
            <div className="bg-white rounded-full h-2 transition-all duration-1000" style={{ width: `${overallProgress}%` }} />
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div variants={itemVariants} className="lg:col-span-2 bg-card rounded-2xl border border-border shadow-sm p-6">
          <h3 className="text-lg font-bold font-display mb-6">Project Progress Distribution</h3>
          {projects.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <RechartsTooltip 
                    cursor={{ fill: "hsl(var(--muted)/0.5)" }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} 
                  />
                  <Bar dataKey="progress" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
              No project data to display
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="bg-card rounded-2xl border border-border shadow-sm p-0 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-border/50">
            <h3 className="text-lg font-bold font-display">Recent Projects</h3>
          </div>
          <div className="flex-1 overflow-auto p-2">
            {projects.length > 0 ? (
              projects.slice(0, 5).map(project => (
                <Link 
                  key={project.id} 
                  href={`/projects/${project.id}`}
                  className="flex items-center justify-between p-4 hover:bg-muted/50 rounded-xl transition-colors group"
                >
                  <div className="flex-1 min-w-0 pr-4">
                    <h4 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">{project.name}</h4>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {project.completedTasks} / {project.totalTasks} tasks completed
                    </p>
                  </div>
                  <Badge className={getStatusColor(project.status)}>
                    {formatStatusName(project.status)}
                  </Badge>
                </Link>
              ))
            ) : (
              <div className="p-6 text-center text-muted-foreground">
                No recent projects
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <motion.div variants={itemVariants} className="bg-card rounded-2xl border border-border shadow-sm p-6">
        <h3 className="text-lg font-bold font-display mb-6">Projects by Category</h3>
        {categoryData.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categoryData.map(([category, count]) => (
              <div key={category} className="bg-muted/50 p-4 rounded-xl border border-border/50 flex flex-col items-center justify-center text-center hover:bg-muted transition-colors">
                <span className="text-3xl font-bold font-display text-primary mb-1">{count}</span>
                <span className="text-sm font-medium text-muted-foreground">{getCategoryLabel(category)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
            No categories found
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
