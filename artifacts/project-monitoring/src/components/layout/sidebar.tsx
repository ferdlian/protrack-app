import { Link, useLocation } from "wouter";
import { LayoutDashboard, FolderKanban, Settings, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-card border-r border-border shadow-sm z-10">
      <div className="flex items-center h-16 px-6 border-b border-border">
        <div className="flex items-center gap-2.5 text-primary">
          <CheckCircle2 className="w-7 h-7" />
          <span className="text-xl font-bold font-display tracking-tight text-foreground">
            Nexus<span className="text-primary">Sync</span>
          </span>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col py-6 px-4 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all duration-200",
                isActive 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
              {item.name}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-border mt-auto">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-bold shadow-md">
            AD
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Admin User</p>
            <p className="text-xs text-muted-foreground">Product Manager</p>
          </div>
        </div>
      </div>
    </div>
  );
}
