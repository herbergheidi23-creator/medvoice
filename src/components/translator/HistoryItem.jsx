import React from "react";
import { LANGUAGES } from "./LanguageSelector";
import { CATEGORIES } from "./CategoryBadge";
import { ArrowRight, Clock } from "lucide-react";
import { format } from "date-fns";

export default function HistoryItem({ translation, onClick }) {
  const sourceLang = LANGUAGES.find((l) => l.code === translation.source_language);
  const targetLang = LANGUAGES.find((l) => l.code === translation.target_language);
  const cat = CATEGORIES.find((c) => c.value === translation.category);

  return (
    <button
      onClick={() => onClick(translation)}
      className="w-full text-left p-4 rounded-xl border border-border/60 bg-card hover:border-primary/30 hover:shadow-sm transition-all duration-200 group"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm">{sourceLang?.flag}</span>
        <ArrowRight className="w-3 h-3 text-muted-foreground" />
        <span className="text-sm">{targetLang?.flag}</span>
        {cat && (
          <span className="ml-auto text-[10px] font-medium uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {cat.label}
          </span>
        )}
      </div>
      <p className="text-sm font-medium text-foreground line-clamp-1 group-hover:text-primary transition-colors">
        {translation.source_text}
      </p>
      <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
        {translation.translated_text}
      </p>
      <div className="flex items-center gap-1 mt-2.5 text-[10px] text-muted-foreground/70">
        <Clock className="w-2.5 h-2.5" />
        {format(new Date(translation.created_date), "MMM d, h:mm a")}
      </div>
    </button>
  );
}