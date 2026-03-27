import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Info } from "lucide-react";
import ReactMarkdown from "react-markdown";

export default function MedicalNotes({ notes }) {
  return (
    <AnimatePresence>
      {notes && (
        <motion.div
          initial={{ opacity: 0, y: 10, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -10, height: 0 }}
          className="overflow-hidden"
        >
          <div className="rounded-xl border border-accent bg-accent/30 p-4">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-accent-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent-foreground mb-1.5">
                  Medical Context
                </p>
                <div className="text-sm text-foreground/80 leading-relaxed prose prose-sm max-w-none">
                  <ReactMarkdown>{notes}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}