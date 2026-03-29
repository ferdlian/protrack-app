import { Sidebar } from "./sidebar";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background font-sans text-foreground">
      <Sidebar />
      <div className="flex-1 flex flex-col lg:pl-64">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center h-16 px-4 border-b border-border bg-card">
          <span className="text-lg font-bold font-display text-foreground">
            Nexus<span className="text-primary">Sync</span>
          </span>
        </div>
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
