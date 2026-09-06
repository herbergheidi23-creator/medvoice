import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BookOpen, Upload, Sparkles, History, Trash2, FileText, Copy, Check, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { format } from "date-fns";

export default function Translator() {
  const [inputText, setInputText] = useState("");
  const [simplifiedText, setSimplifiedText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState("");

  const queryClient = useQueryClient();

  const { data: history = [] } = useQuery({
    queryKey: ["translations"],
    queryFn: () => base44.entities.Translation.list("-created_date", 50),
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setFileName(file.name);

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: {
          type: "object",
          properties: {
            text: { type: "string", description: "All text content from the document" },
          },
        },
      });

      const extracted = result?.output?.text || "";
      if (!extracted.trim()) {
        toast.error("Couldn't read text from this file. Try a PDF or image.");
      } else {
        setInputText(extracted);
        toast.success("File uploaded — ready to simplify!");
      }
    } catch (err) {
      toast.error("Unsupported file type. Please upload a PDF, image (PNG/JPG), or text file.");
      setFileName("");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleSimplify = async () => {
    if (!inputText.trim()) {
      toast.error("Please enter or upload medical text first");
      return;
    }

    setIsProcessing(true);
    setSimplifiedText("");

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a friendly medical translator who explains complex medical language in simple, everyday words that anyone — including someone with no medical background — can understand.

Take the following medical text and rewrite it in plain, easy-to-read language. Use short sentences. Avoid all medical jargon. If a medical term is unavoidable, explain it in parentheses right after using simple words.

Structure your response clearly:
- Start with a **Summary** (2-3 sentences of what this document/text is about in simple terms)
- Then a **What This Means For You** section explaining the key points
- If there are any **Next Steps** or actions mentioned, list them simply
- End with a short **Key Terms Explained** section defining any medical words used, in plain language

Be warm, reassuring, and clear. Write as if you're explaining to a friend.

Medical text to simplify:
"""
${inputText}
"""`,
      response_json_schema: {
        type: "object",
        properties: {
          simplified_text: {
            type: "string",
            description: "The fully simplified plain-language explanation, formatted with markdown headings and bullets",
          },
        },
      },
    });

    setSimplifiedText(result.simplified_text);
    setIsProcessing(false);

    await base44.entities.Translation.create({
      source_language: "medical",
      target_language: "plain",
      source_text: inputText.slice(0, 2000),
      translated_text: result.simplified_text,
      medical_notes: "",
      category: "general",
    });
    queryClient.invalidateQueries({ queryKey: ["translations"] });
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(simplifiedText);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const loadHistory = (item) => {
    setInputText(item.source_text);
    setSimplifiedText(item.translated_text);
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
      <header className="border-b border-border/60 bg-card sticky top-0 z-20 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center shadow-md shadow-primary/30">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold text-foreground leading-tight">Plain Medical</h1>
              <p className="text-[10px] text-muted-foreground font-medium">
                Medical words → Simple English
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">History</span>
            {history.length > 0 && (
              <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-semibold">
                {history.length}
              </span>
            )}
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Hero Banner */}
        <div className="rounded-2xl bg-gradient-to-br from-primary/10 via-accent/40 to-background border border-primary/10 p-6">
          <h2 className="text-2xl font-bold text-foreground mb-1">Understand Your Medical Documents</h2>
          <p className="text-muted-foreground text-sm leading-relaxed max-w-xl">
            Paste confusing medical text or upload a file — we'll turn it into simple, plain words anyone can understand. No medical degree required.
          </p>
        </div>

        {/* Input Section */}
        <div className="bg-card rounded-2xl border border-border/60 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <label className="text-sm font-semibold text-foreground">
              Your Medical Text
            </label>
            {/* Upload Button */}
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                className="hidden"
                onChange={handleFileUpload}
                disabled={isUploading}
              />
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                isUploading
                  ? "border-primary/30 bg-primary/5 text-primary"
                  : "border-border hover:border-primary/40 hover:bg-primary/5 text-muted-foreground hover:text-primary cursor-pointer"
              }`}>
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {isUploading ? "Uploading..." : "Upload File"}
              </div>
            </label>
          </div>

          {fileName && (
            <div className="mx-5 mb-2 flex items-center gap-2 text-xs text-primary bg-primary/5 border border-primary/15 rounded-lg px-3 py-2">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-medium">{fileName}</span>
            </div>
          )}

          <Textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste your medical report, prescription, diagnosis, doctor's notes, lab results, or any confusing medical text here..."
            className="min-h-[180px] resize-none border-0 rounded-none focus-visible:ring-0 px-5 py-3 text-sm leading-relaxed bg-card placeholder:text-muted-foreground/50"
          />
          <div className="px-5 py-4 border-t border-border/40 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {inputText.trim() ? `${inputText.split(/\s+/).filter(Boolean).length} words` : "Supports PDF, images, text files"}
            </span>
            {inputText && (
              <button
                onClick={() => { setInputText(""); setFileName(""); setSimplifiedText(""); }}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Simplify Button */}
        <motion.div whileTap={{ scale: 0.98 }}>
          <Button
            onClick={handleSimplify}
            disabled={isProcessing || !inputText.trim()}
            size="lg"
            className="w-full h-14 text-base font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 rounded-xl"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Simplifying your text...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 mr-2" />
                Explain This In Simple Words
              </>
            )}
          </Button>
        </motion.div>

        {/* Output Section */}
        <AnimatePresence>
          {(simplifiedText || isProcessing) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-card rounded-2xl border border-primary/20 shadow-sm overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-border/40 bg-accent/30">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-sm font-semibold text-foreground">Plain English Explanation</span>
                </div>
                {simplifiedText && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopy}
                    className="h-8 px-3 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                )}
              </div>

              {isProcessing && !simplifiedText ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="w-7 h-7 text-primary animate-spin" />
                  <p className="text-sm text-muted-foreground">Reading your medical text...</p>
                </div>
              ) : (
                <div className="px-5 py-5">
                  <div className="prose prose-sm max-w-none text-foreground
                    prose-headings:text-foreground prose-headings:font-bold prose-headings:text-base
                    prose-p:text-sm prose-p:leading-relaxed prose-p:text-foreground/85
                    prose-li:text-sm prose-li:text-foreground/85
                    prose-strong:text-foreground prose-strong:font-semibold
                    prose-h2:mt-5 prose-h2:mb-2 prose-h3:mt-4 prose-h3:mb-1.5
                    prose-ul:mt-1 prose-li:mt-0.5">
                    <ReactMarkdown>{simplifiedText}</ReactMarkdown>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* History Panel */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-card rounded-2xl border border-border/60 shadow-sm overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
                <h3 className="font-semibold text-foreground">Recent Translations</h3>
                {history.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearHistory}
                    className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 h-8 gap-1.5"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All
                  </Button>
                )}
              </div>
              {history.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground text-sm">No history yet</div>
              ) : (
                <div className="divide-y divide-border/40">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => loadHistory(item)}
                      className="w-full text-left px-5 py-4 hover:bg-muted/40 transition-colors group"
                    >
                      <p className="text-sm font-medium text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {item.source_text}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {item.translated_text?.replace(/[#*]/g, "").slice(0, 100)}...
                      </p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1.5">
                        {format(new Date(item.created_date), "MMM d, yyyy · h:mm a")}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Disclaimer */}
        <p className="text-center text-[11px] text-muted-foreground/50 leading-relaxed max-w-md mx-auto pb-4">
          This tool simplifies medical language for understanding only. Always talk to your doctor or healthcare provider before making any medical decisions.
        </p>
      </div>
    </div>
  );
}