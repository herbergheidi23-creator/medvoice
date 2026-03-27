import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ArrowLeftRight, Languages, Sparkles, History, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

import LanguageSelector, { LANGUAGES } from "../components/translator/LanguageSelector";
import CategoryBadge, { CATEGORIES } from "../components/translator/CategoryBadge";
import TranslationPanel from "../components/translator/TranslationPanel";
import HistoryItem from "../components/translator/HistoryItem";
import MedicalNotes from "../components/translator/MedicalNotes";

export default function Translator() {
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [category, setCategory] = useState("general");
  const [isTranslating, setIsTranslating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const queryClient = useQueryClient();

  const { data: history = [] } = useQuery({
    queryKey: ["translations"],
    queryFn: () => base44.entities.Translation.list("-created_date", 50),
  });

  const swapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const handleTranslate = async () => {
    if (!sourceText.trim()) {
      toast.error("Please enter text to translate");
      return;
    }

    setIsTranslating(true);
    setTranslatedText("");
    setMedicalNotes("");

    const sourceLangName = LANGUAGES.find((l) => l.code === sourceLang)?.name;
    const targetLangName = LANGUAGES.find((l) => l.code === targetLang)?.name;
    const categoryLabel = CATEGORIES.find((c) => c.value === category)?.label;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a professional medical translator. Translate the following medical text from ${sourceLangName} to ${targetLangName}.

Category: ${categoryLabel}

Source text:
"${sourceText}"

Provide:
1. An accurate medical translation
2. Any important medical context, terminology notes, or warnings about the translation (e.g., terms that may have different meanings in different medical contexts, cultural considerations, or important nuances)

Be precise with medical terminology. If there are medical terms, use the standard medical terms in the target language.`,
      response_json_schema: {
        type: "object",
        properties: {
          translated_text: {
            type: "string",
            description: "The translated medical text",
          },
          medical_notes: {
            type: "string",
            description: "Important medical context, terminology notes, or warnings about this translation",
          },
        },
      },
    });

    setTranslatedText(result.translated_text);
    setMedicalNotes(result.medical_notes);
    setIsTranslating(false);

    await base44.entities.Translation.create({
      source_language: sourceLang,
      target_language: targetLang,
      source_text: sourceText,
      translated_text: result.translated_text,
      medical_notes: result.medical_notes || "",
      category: category,
    });
    queryClient.invalidateQueries({ queryKey: ["translations"] });
  };

  const loadFromHistory = (translation) => {
    setSourceLang(translation.source_language);
    setTargetLang(translation.target_language);
    setSourceText(translation.source_text);
    setTranslatedText(translation.translated_text);
    setMedicalNotes(translation.medical_notes || "");
    setCategory(translation.category || "general");
    setShowHistory(false);
  };

  const clearHistory = async () => {
    for (const item of history) {
      await base44.entities.Translation.delete(item.id);
    }
    queryClient.invalidateQueries({ queryKey: ["translations"] });
    toast.success("History cleared");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/60 bg-card/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Languages className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">MedTranslate</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium -mt-0.5">
                Medical Translation
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
            className="relative"
          >
            <History className="w-4 h-4 mr-2" />
            History
            {history.length > 0 && (
              <span className="ml-1.5 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                {history.length}
              </span>
            )}
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Language Selection Row */}
        <div className="flex items-end gap-3 mb-6">
          <div className="flex-1">
            <LanguageSelector
              value={sourceLang}
              onChange={setSourceLang}
              label="From"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={swapLanguages}
            className="h-12 w-12 shrink-0 border-border/60 hover:bg-primary/5 hover:border-primary/30 transition-all"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </Button>
          <div className="flex-1">
            <LanguageSelector
              value={targetLang}
              onChange={setTargetLang}
              label="To"
            />
          </div>
        </div>

        {/* Category Selection */}
        <div className="mb-6">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 block">
            Category
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <CategoryBadge
                key={cat.value}
                category={cat.value}
                selected={category === cat.value}
                onClick={setCategory}
              />
            ))}
          </div>
        </div>

        {/* Translation Panels */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <TranslationPanel
            value={sourceText}
            onChange={setSourceText}
            placeholder="Enter medical text to translate..."
            label="Source Text"
          />
          <TranslationPanel
            value={translatedText}
            readOnly
            isLoading={isTranslating}
            placeholder="Translation will appear here..."
            label="Translation"
          />
        </div>

        {/* Medical Notes */}
        <div className="mb-6">
          <MedicalNotes notes={medicalNotes} />
        </div>

        {/* Translate Button */}
        <motion.div whileTap={{ scale: 0.98 }}>
          <Button
            onClick={handleTranslate}
            disabled={isTranslating || !sourceText.trim()}
            className="w-full h-13 text-base font-medium bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
            size="lg"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            {isTranslating ? "Translating..." : "Translate"}
          </Button>
        </motion.div>

        {/* History Panel */}
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Translation History</h2>
              {history.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearHistory}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                  Clear All
                </Button>
              )}
            </div>
            {history.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <History className="w-8 h-8 mx-auto mb-3 opacity-40" />
                <p className="text-sm">No translations yet</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {history.map((t) => (
                  <HistoryItem key={t.id} translation={t} onClick={loadFromHistory} />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Footer Disclaimer */}
        <div className="mt-12 text-center">
          <p className="text-[11px] text-muted-foreground/60 max-w-md mx-auto leading-relaxed">
            This tool uses AI for medical translations. Always verify critical medical translations with a certified medical interpreter. Not intended for emergency medical decisions.
          </p>
        </div>
      </div>
    </div>
  );
}