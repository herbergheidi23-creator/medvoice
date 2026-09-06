import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FolderOpen, Upload, Loader2, Sparkles, FileText, Trash2, Check } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

const CATEGORIES = [
  { value: "lab_result", label: "Lab Result" },
  { value: "prescription", label: "Prescription" },
  { value: "imaging", label: "Imaging" },
  { value: "report", label: "Report" },
  { value: "insurance", label: "Insurance" },
  { value: "other", label: "Other" },
];

export default function Documents() {
  const [isUploading, setIsUploading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const queryClient = useQueryClient();

  const { data: documents = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: () => base44.entities.Document.list("-created_date", 50),
  });

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      let extractedText = "";
      try {
        const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
          file_url,
          json_schema: {
            type: "object",
            properties: {
              text: { type: "string", description: "All text content from the document" },
            },
          },
        });
        extractedText = result?.output?.text || "";
      } catch {
        // Some file types may not support extraction
      }

      await base44.entities.Document.create({
        title: file.name.replace(/\.[^/.]+$/, ""),
        file_url,
        file_type: file.type || file.name.split(".").pop(),
        category: "other",
        content: extractedText,
        simplified_text: "",
        notes: "",
      });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document uploaded!");
    } catch {
      toast.error("Upload failed. Try a PDF or image file.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleSimplify = async (doc) => {
    if (!doc.content?.trim()) {
      toast.error("No text content found in this document to simplify.");
      return;
    }
    setIsSimplifying(true);
    try {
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
${doc.content}
"""`,
        response_json_schema: {
          type: "object",
          properties: {
            simplified_text: { type: "string" },
          },
        },
      });
      await base44.entities.Document.update(doc.id, { simplified_text: result.simplified_text });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      setSelectedDoc({ ...doc, simplified_text: result.simplified_text });
      toast.success("Simplified!");
    } catch {
      toast.error("Could not simplify this document.");
    } finally {
      setIsSimplifying(false);
    }
  };

  const handleDelete = async (doc) => {
    await base44.entities.Document.delete(doc.id);
    queryClient.invalidateQueries({ queryKey: ["documents"] });
    setSelectedDoc(null);
    toast.success("Document deleted");
  };

  const handleCategoryChange = async (doc, category) => {
    await base44.entities.Document.update(doc.id, { category });
    queryClient.invalidateQueries({ queryKey: ["documents"] });
    setSelectedDoc({ ...doc, category });
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Documents</h1>
          <p className="text-sm text-muted-foreground">Store and simplify your medical files</p>
        </div>
        <label>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="hidden" onChange={handleUpload} disabled={isUploading} />
          <Button disabled={isUploading} className="gap-2">
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Upload
          </Button>
        </label>
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No documents yet. Upload a medical file to get started.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {documents.map((doc) => {
            const cat = CATEGORIES.find((c) => c.value === doc.category);
            return (
              <button
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                className="text-left p-4 rounded-xl border border-border/60 bg-card hover:border-primary/30 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-3 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground truncate">{doc.title}</p>
                    <p className="text-[10px] text-muted-foreground">{format(new Date(doc.created_date), "MMM d, yyyy")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {cat?.label || "Other"}
                  </span>
                  {doc.simplified_text && (
                    <span className="text-[10px] font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-2.5 h-2.5" /> Simplified
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Document Detail Dialog */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedDoc && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg">{selectedDoc.title}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* Category selector */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 block">Category</label>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.value}
                        onClick={() => handleCategoryChange(selectedDoc, cat.value)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${
                          selectedDoc.category === cat.value
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-muted-foreground border-border/60 hover:border-primary/40"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Simplified text */}
                {selectedDoc.simplified_text ? (
                  <div className="rounded-xl border border-primary/20 bg-accent/30 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-accent-foreground">Plain English</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSimplify(selectedDoc)}
                        disabled={isSimplifying}
                        className="h-7 text-xs"
                      >
                        {isSimplifying ? <Loader2 className="w-3 h-3 animate-spin" /> : "Re-simplify"}
                      </Button>
                    </div>
                    <div className="prose prose-sm max-w-none text-sm text-foreground/85">
                      <ReactMarkdown>{selectedDoc.simplified_text}</ReactMarkdown>
                    </div>
                  </div>
                ) : (
                  <Button
                    onClick={() => handleSimplify(selectedDoc)}
                    disabled={isSimplifying || !selectedDoc.content?.trim()}
                    className="w-full gap-2"
                  >
                    {isSimplifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {isSimplifying ? "Simplifying..." : "Explain in Simple Words"}
                  </Button>
                )}

                {/* Original content */}
                {selectedDoc.content && (
                  <div>
                    <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 block">Original Text</label>
                    <div className="rounded-xl border border-border/60 bg-muted/30 p-4 max-h-48 overflow-y-auto">
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">{selectedDoc.content}</p>
                    </div>
                  </div>
                )}

                {/* File link */}
                <a
                  href={selectedDoc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" /> View original file
                </a>

                {/* Delete */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(selectedDoc)}
                  className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Document
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}