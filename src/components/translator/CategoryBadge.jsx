import React from "react";
import { Badge } from "@/components/ui/badge";
import { Heart, Stethoscope, Pill, ClipboardList, MessageSquare, AlertTriangle } from "lucide-react";

const CATEGORIES = [
  { value: "general", label: "General", icon: MessageSquare },
  { value: "symptoms", label: "Symptoms", icon: Heart },
  { value: "diagnosis", label: "Diagnosis", icon: Stethoscope },
  { value: "prescription", label: "Prescription", icon: Pill },
  { value: "instructions", label: "Instructions", icon: ClipboardList },
  { value: "emergency", label: "Emergency", icon: AlertTriangle },
];

export { CATEGORIES };

export default function CategoryBadge({ category, selected, onClick }) {
  const cat = CATEGORIES.find((c) => c.value === category);
  if (!cat) return null;
  const Icon = cat.icon;

  return (
    <button
      onClick={() => onClick(cat.value)}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${
        selected
          ? "bg-primary text-primary-foreground border-primary shadow-sm"
          : "bg-card text-muted-foreground border-border/60 hover:border-primary/40 hover:text-foreground"
      }`}
    >
      <Icon className="w-3 h-3" />
      {cat.label}
    </button>
  );
}