import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr?: string | null) {
  if (!dateStr) return "N/A";
  try {
    return format(parseISO(dateStr), "MMM d, yyyy");
  } catch (e) {
    return dateStr;
  }
}

export function getStatusColor(status: string) {
  switch (status) {
    case "planning":
      return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50";
    case "in_progress":
      return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50";
    case "on_hold":
      return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
    case "completed":
    case "done":
      return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50";
    case "cancelled":
      return "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/50";
    case "todo":
    default:
      return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  }
}

export function getPriorityColor(priority: string) {
  switch (priority) {
    case "critical":
      return "bg-rose-500 text-white shadow-sm shadow-rose-500/20";
    case "high":
      return "bg-orange-500 text-white shadow-sm shadow-orange-500/20";
    case "medium":
      return "bg-blue-500 text-white shadow-sm shadow-blue-500/20";
    case "low":
    default:
      return "bg-slate-500 text-white shadow-sm shadow-slate-500/20";
  }
}

export function formatStatusName(status: string) {
  return status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export function getCategoryLabel(category: string) {
  const labels: Record<string, string> = {
    technology: "Technology",
    construction: "Construction",
    event: "Event Management",
    film_media: "Film & Media",
    marketing: "Marketing",
    research: "Research & Development",
    real_estate: "Real Estate",
    manufacturing: "Manufacturing",
    education: "Education",
    other: "Other",
  };
  return labels[category] || category;
}

export function getCategoryIcon(category: string) {
  const icons: Record<string, string> = {
    technology: "Monitor",
    construction: "HardHat",
    event: "PartyPopper",
    film_media: "Film",
    marketing: "Megaphone",
    research: "FlaskConical",
    real_estate: "Building2",
    manufacturing: "Factory",
    education: "GraduationCap",
    other: "Briefcase",
  };
  return icons[category] || "Briefcase";
}
