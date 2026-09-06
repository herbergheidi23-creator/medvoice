import React from "react";
import { Outlet, NavLink } from "react-router-dom";
import { BookOpen, FolderOpen, UserCog, Pill, CalendarClock } from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Simplify", icon: BookOpen, end: true, fullLabel: "Simplify" },
  { to: "/documents", label: "Documents", icon: FolderOpen, end: false, fullLabel: "Documents" },
  { to: "/profile", label: "Profile", icon: UserCog, end: false, fullLabel: "Health Profile" },
  { to: "/medications", label: "Meds", icon: Pill, end: false, fullLabel: "Medications" },
  { to: "/appointments", label: "Visits", icon: CalendarClock, end: false, fullLabel: "Appointments" },
];

export default function Layout() {
  return (
    <div className="min-h-screen bg-background md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border/60 bg-card sticky top-0 h-screen">
        <div className="h-16 flex items-center gap-3 px-5 border-b border-border/60">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm shadow-primary/30">
            <BookOpen className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground leading-tight">Plain Medical</h1>
            <p className="text-[10px] text-muted-foreground">Health Manager</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.fullLabel}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-border/60">
          <p className="text-[10px] text-muted-foreground/60 leading-relaxed">
            Always consult your doctor before making medical decisions.
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border/60 flex items-center justify-around px-1 py-2 z-30 safe-area-inset-bottom">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}